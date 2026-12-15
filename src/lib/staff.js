import { AnimationMixer, Group, LoopOnce, Vector3 } from 'three';
import { costumeSync } from './costume.js';

function mountSockets(base, rig) {
  for (const [name, marker] of Object.entries(rig.sockets)) {
    if (base.getObjectByName(name)) continue;
    const node = new Group();
    node.name = name;
    node.position.fromArray(marker.position);
    node.quaternion.fromArray(marker.rotation);
    base.getObjectByName(marker.parent).add(node);
  }
}

// One playhead drives the entire sequence. Cross segment boundaries with any
// unconsumed delta, including at 2x or when a render frame was dropped.
export function createStaffPlayer(base, parts, props, clips, rig, magic, onFinished, onPhase) {
  mountSockets(base, rig);
  const socket = base.getObjectByName('StaffSocket');
  const palm = base.getObjectByName('MagicHand_L');
  const sync = costumeSync(base, parts);
  const mixer = new AnimationMixer(base);
  const animations = new Map(clips.map(clip => [clip.name, clip]));
  const target = new Vector3(0, 1.21, 2.53);
  const tip = new Vector3(), hand = new Vector3(), launch = new Vector3();
  let tipNode, gem, opponent, settings, current, phase, events;
  let ground = 0, index = 0, frame = 0, elapsed = 0;
  let done = false, finishing = false;
  magic.object.scale.setScalar(rig.scale);
  base.add(magic.object);
  function mount(path, object) {
    props.set(path, object);
    object.scale.setScalar(rig.scale);
    object.visible = false;
    socket.add(object);
  }
  for (const [path, object] of props) mount(path,object);
  function equip(variant) {
    for (const [path, object] of props) object.visible = path === variant.path;
    const prop = props.get(variant.path);
    tipNode = prop.getObjectByName('StaffTip');
    prop.traverse(node => {
      if (node.material?.name === 'Core') gem = node.material;
    });
  }
  function sample(time) {
    current.time = time;
    mixer.update(0);
  }
  function setPhase(name) {
    const { library } = settings;
    phase = library.clips.find(clip => clip.name === name);
    events = Object.fromEntries(phase.events.map(e => [e.name,e.frame]));
    current?.stop();
    current = mixer.clipAction(animations.get(name)).reset().setLoop(LoopOnce,1).play();
    current.paused = true;
    if (events.fireballRelease !== undefined) {
      // Bake the exact emission point into the preview even when the frame
      // falls between renders. Subsequent wrist movement cannot drag the shot.
      sample(events.fireballRelease/library.fps);
      magic.object.worldToLocal(tipNode.getWorldPosition(launch));
    }
    onPhase?.(phase.label);
  }
  function refresh() {
    const { effects, opponent:show, clip, variant, library } = settings;
    const { fps } = library;
    sample(frame/fps);
    sync();
    magic.object.worldToLocal(tipNode.getWorldPosition(tip));
    magic.object.worldToLocal(palm.getWorldPosition(hand));
    if (gem) gem.emissiveIntensity = effects ? 1.25 + 0.55*Math.sin(elapsed*4) : 0.55;
    magic.object.visible = effects;
    if (effects) magic.update({
      action:done ? 'Staff_Idle' : clip.name, phase:phase.name, events, frame, fps,
      time:elapsed, tip, hand, launch, target, ground, color:variant.color,
    });
    if (!opponent) return;
    opponent.object.visible = !!(show && clip.target);
    if (!opponent.object.visible) return;
    opponent.object.position.set(target.x,ground,target.z+0.12).multiplyScalar(rig.scale);
    opponent.object.scale.setScalar(rig.scale);
    const hit = events.fireballImpact ?? events.areaImpact ??
      phase.events.findLast(e => e.name === 'channelPulse' && e.frame <= frame)?.frame;
    const age = hit === undefined ? Infinity : (frame-hit)/fps;
    opponent.update(elapsed%3,age,false,3);
  }
  function update(delta) {
    const { clip, library, loop } = settings;
    elapsed += delta;
    frame += delta * library.fps;
    while (frame + 1e-7 >= phase.frames) {
      frame = Math.max(0,frame-phase.frames);
      if (done || (loop && !finishing && (phase.name === clip.hold || clip.loop))) continue;
      if (finishing && (phase.name === clip.hold || clip.sequence[index+1] === clip.hold)) {
        index = clip.sequence.length-1;
      } else index++;
      if (index >= clip.sequence.length) {
        if (loop && !finishing) {
          index = 0;
          elapsed = frame/library.fps;
        } else {
          done = true;
          setPhase('Staff_Idle');
          onFinished();
          continue;
        }
      }
      setPhase(clip.sequence[index]);
    }
    refresh();
  }
  return {
    update, mount,
    get time() {
      if (done) return settings.clip.duration;
      const { clip, library } = settings;
      return (frame + clip.sequence.slice(0,index).reduce((sum,name) =>
        sum + library.clips.find(c => c.name === name).frames, 0)) / library.fps;
    },
    seek(seconds) {
      // 定位使用完整的顺序片段，持续施法的循环只在恢复播放后生效。
      const options = settings;
      this.play({ ...options, loop:false });
      update(Math.max(0, Math.min(seconds, options.clip.duration - 1e-5)));
      settings = options;
    },
    hasProp: path => props.has(path),
    play(options) {
      const variant = props.has(options.variant.path) ? options.variant : settings.variant;
      settings = { ...options,variant };
      frame = elapsed = index = 0;
      done = finishing = false;
      equip(variant);
      setPhase(options.clip.sequence[0]);
      refresh();
    },
    finish() {
      if (!done && settings.clip.hold) finishing = true;
    },
    setPreview({ effects, opponent:show }) {
      settings = { ...settings,effects,opponent:show };
      refresh();
    },
    setVariant(variant) {
      if (settings.variant.path === variant.path) return;
      settings = { ...settings,variant };
      equip(variant);
      if (events.fireballRelease !== undefined && frame < events.fireballRelease) setPhase(phase.name);
      refresh();
    },
    setOpponent(partner) {
      opponent = partner;
      base.add(partner.object);
      refresh();
    },
    // The run starts in the air. Measure the shoe soles at touchdown,
    // then ground() restores the actual playhead before the first render.
    sampleGround() {
      if (events.leftFoot === undefined) return;
      sample(events.leftFoot/settings.library.fps);
      sync();
    },
    ground(y) {
      ground = y/rig.scale;
      target.y = ground+1.21;
      refresh();
    },
  };
}
