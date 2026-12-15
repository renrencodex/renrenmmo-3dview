import { costumeSync } from './costume.js';
import * as THREE from 'three';
import { createSwingTrail } from './combat.js';
import { createStump } from './stump.js';
import { gameSideStep, sideClip } from './gameGait.js';

// Model pivots, units and handedness differ between packs. Work in the socket's
// coordinate system without changing the source geometry or its baked transforms.
export function fitAxe(object, variant, scale) {
  const box = new THREE.Box3().setFromObject(object);
  const center = box.getCenter(new THREE.Vector3());
  const height = box.max.y - box.min.y;
  const offset = new THREE.Group();
  offset.position.fromArray(variant.origin).multiplyScalar(-height);
  offset.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
  offset.add(object);
  const prop = new THREE.Group();
  prop.scale.setScalar(variant.length * scale / height);
  prop.rotation.y = -Math.PI / 2;
  if (variant.axis) {
    const direction = new THREE.Vector3(...variant.axis);
    prop.quaternion.multiply(new THREE.Quaternion().setFromUnitVectors(direction, new THREE.Vector3(0, 1, 0)));
  }
  prop.add(offset);
  return prop;
}

// Adjust finger tracks once per model. Never add rotations to the last rendered
// frame: pausing, looping or replaying must not accumulate finger offsets.
export function fitGrip(clip, variant) {
  if (!variant.radii) return clip;
  const q = new THREE.Quaternion();
  const tracks = clip.tracks.map(track => {
    const match = /^(index|middle|ring|pinky|thumb)_0([123])_([rl])\.quaternion$/.exec(track.name);
    if (!match) return track;
    const [, finger, joint, side] = match;
    if (side === 'l' && clip.name.startsWith('Axe_1H_')) return track;
    const size = THREE.MathUtils.clamp((variant.radii[side] - 0.023) / 0.008, -1, 1);
    const flex = finger === 'thumb' ? [0, -4, -3] : [-9, -5, -3];
    const angle = THREE.MathUtils.degToRad(size * flex[joint - 1]);
    if (!angle) return track;
    const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), angle);
    const adjusted = track.clone();
    for (let i = 0; i < adjusted.values.length; i += 4) {
      q.fromArray(track.values, i).multiply(rotation).toArray(adjusted.values, i);
    }
    return adjusted;
  });
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

// Sample the actual mesh at the marked frame. A box corner would leave a gap
// between the prop and the stump, particularly on the rounded silhouettes.
export function contactPoint(prop, clip, time) {
  const transform = new THREE.Object3D();
  for (const track of clip.tracks) {
    if (!track.name.startsWith('AxeSocket.')) continue;
    transform[track.name.split('.')[1]].fromArray(track.createInterpolant().evaluate(time));
  }
  transform.updateMatrix();
  const point = new THREE.Vector3(0, Infinity, 0);
  const vertex = new THREE.Vector3();
  prop.updateWorldMatrix(true, true);
  const toLocal = transform.matrix.clone().multiply(prop.parent.matrixWorld.clone().invert());
  prop.traverse(child => {
    if (!child.isMesh) return;
    const matrix = toLocal.clone().multiply(child.matrixWorld);
    const positions = child.geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      vertex.fromBufferAttribute(positions, i).applyMatrix4(matrix);
      if (vertex.y < point.y) point.copy(vertex);
    }
  });
  return point;
}

export function createAxePlayer(base, parts, props, clips, onFinished) {
  const socket = new THREE.Group();
  socket.name = 'AxeSocket';
  base.getObjectByName('root').parent.add(socket);
  const hand = base.getObjectByName('hand_r');
  const grip = new THREE.Matrix4();
  for (const prop of props.values()) socket.add(prop);
  const stump = createStump();
  const trail = createSwingTrail();
  base.add(stump, trail.object);
  const sync = costumeSync(base, parts);
  const mixer = new THREE.AnimationMixer(base);
  const byName = new Map(clips.map(clip => [clip.name, clip]));
  const fitted = new Map();
  let gameBody;
  function fittedClip(name, variant) {
    const key = variant.path + '/' + name + (gameBody && sideClip(name) ? '/game' : '');
    if (!fitted.has(key)) fitted.set(key, gameSideStep(fitGrip(byName.get(name), variant), gameBody));
    return fitted.get(key);
  }
  let ended = false;
  let current;
  let groundY = 0;
  let opponent;
  let impacts = [];
  let options;
  mixer.addEventListener('finished', () => { ended = true; });
  function refreshPreview() {
    const { stump: wood, opponent: showOpponent, effects, clip, variant, rig } = options;
    stump.visible = !!clip.contact && !!wood;
    let time = current.time;
    let offset = Infinity;
    for (const event of impacts) {
      // Summed render deltas can fall a few ulps before the event boundary.
      if (Math.abs(time - event) < 1e-7) time = event;
      if (Math.abs(time - event) < Math.abs(offset)) offset = time - event;
    }
    trail.update(time, offset, !!effects);
    if (!opponent) return;
    opponent.object.visible = !!showOpponent && !!clip.impactFrames;
    if (opponent.object.visible) {
      const z = variant.length * (1 - variant.origin[1]) + (clip.takeoffFrame ? 0.72 : 0.47);
      opponent.object.position.set(-0.065 * rig.scale, groundY, z * rig.scale);
      opponent.object.scale.setScalar(rig.scale);
      opponent.update(time, offset, effects, current.getClip().duration);
    }
  }
  function update(delta) {
    mixer.update(delta);
    if (ended) {
      ended = false;
      const name = options.clip.next ?? (options.clip.name === 'Axe_1H_Rest' ? 'Axe_1H_Rest' :
        options.clip.name.startsWith('Axe_1H_') ? 'Axe_1H_Idle' : 'Axe_2H_Idle');
      const idle = mixer.clipAction(fittedClip(name, options.variant));
      if (current === idle) idle.reset().setLoop(THREE.LoopRepeat, Infinity).play();
      else idle.reset().setLoop(THREE.LoopRepeat, Infinity).play().crossFadeFrom(current, 0.16);
      current = idle;
      impacts = [];
      onFinished(name);
    }
    sync();
    refreshPreview();
  }
  return {
    update, stump, trail: trail.object,
    get time() { return current.time; },
    seek(seconds) {
      this.play(options);
      update(Math.max(0, Math.min(seconds, current.getClip().duration - 1e-5)));
    },
    // 游戏导入时把挂点移到右手下。查看器仍使用根节点轨道，在斜跑抬臂前记下握点。
    applyStride(poses, angle) {
      const carry = current?.getClip().name.startsWith('Axe_1H_Run');
      if (carry) {
        hand.updateWorldMatrix(true, false);
        socket.updateWorldMatrix(true, false);
        grip.copy(hand.matrixWorld).invert().multiply(socket.matrixWorld);
      }
      for (const pose of poses) pose.apply(angle, carry ? 1 : 0);
      if (carry) {
        hand.updateWorldMatrix(true, false);
        socket.matrixAutoUpdate = false;
        socket.matrix.copy(socket.parent.matrixWorld).invert().multiply(hand.matrixWorld).multiply(grip);
        socket.matrixWorldNeedsUpdate = true;
      }
    },
    restoreStride() {
      socket.matrixAutoUpdate = true;
      socket.updateMatrix();
    },
    setGameBody(body) {
      if (body === gameBody) return;
      gameBody = body;
      if (current && sideClip(current.getClip().name)) this.play(options, current);
    },
    hasProp(path) { return props.has(path); },
    mount(path, prop) {
      props.set(path, prop);
      socket.add(prop);
    },
    setVariant(variant) {
      if (options.variant.path === variant.path) return;
      // A finished one-shot still owns its preview scene while idle is playing.
      this.play({ ...options, variant }, current);
    },
    setOpponent(partner) {
      opponent = partner;
      base.add(partner.object);
      refreshPreview();
    },
    setPreview(settings) {
      const { stump, opponent, effects } = settings;
      options = { ...options, stump, opponent, effects };
      refreshPreview();
    },
    sampleGround() {
      if (options.clip.groundFrame == null) return;
      const frame = gameBody && sideClip(options.clip.name) ? 3 : options.clip.groundFrame;
      current.time = frame / options.library.fps;
      mixer.update(0);
      sync();
    },
    ground(y) {
      stump.scale.y += groundY - y;
      stump.position.y = groundY = y;
      if (options.clip.groundFrame != null) {
        current.time = 0;
        mixer.update(0);
        sync();
      }
      refreshPreview();
    },
    play(settings, resume) {
      // A requested model may still be loading. Keep the previous prop and
      // its matching finger tracks together until the new geometry is ready.
      options = props.has(settings.variant.path) ? settings : { ...settings, variant: options.variant };
      const { clip, variant, rig, library } = options;
      const time = resume?.time ?? 0;
      const loop = resume ? resume.loop !== THREE.LoopOnce : options.loop;
      const animation = fittedClip(resume?.getClip().name ?? clip.name, variant);
      for (const [path, prop] of props) prop.visible = path === variant.path;
      if (clip.contact) {
        const point = contactPoint(props.get(variant.path), byName.get(clip.name), clip.contact / library.fps);
        stump.position.set(point.x, groundY, point.z);
        stump.scale.set(rig.scale, point.y - groundY, rig.scale);
      }
      impacts = animation.name === clip.name ? (clip.impactFrames || []).map(frame => frame / library.fps) : [];
      if (impacts.length) trail.bind(animation, variant, rig.scale);
      mixer.stopAllAction();
      current = mixer.clipAction(animation);
      current.reset().setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
      current.time = time;
      current.clampWhenFinished = true;
      current.play();
      update(0);
    },
  };
}
