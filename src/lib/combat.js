import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// A single local-space burst, sampled from clip time just like the ribbon.
function impactSparks() {
  const points = [];
  for (let i = 0; i < 16; i++) {
    const angle = i * 2.4;
    const direction = new THREE.Vector3(Math.sin(i * 4.2), Math.sin(angle), Math.cos(angle)).normalize();
    const side = new THREE.Vector3(0, Math.cos(angle), -Math.sin(angle)).multiplyScalar(0.01);
    const centre = direction.clone().multiplyScalar(0.18 + 0.24 * ((i * 7) % 16) / 16);
    const a = centre.clone().multiplyScalar(0.58);
    const b = centre.clone().add(side);
    const c = centre.clone().multiplyScalar(1.16);
    const d = centre.clone().sub(side);
    for (const v of [a, b, c, a, c, d]) points.push(v.x, v.y, v.z);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: 0xffc568, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    side: THREE.DoubleSide, toneMapped: false, forceSinglePass: true,
  }));
}

// The opponent is an illusion made from the existing horned armour. Only load
// its geometry and skin, so the preview needs no second set of 4K textures.
export async function loadOpponent(path, animations, resources, signal) {
  const loader = new GLTFLoader().register(parser => ({
    name: 'OpponentGeometry',
    beforeRoot() {
      const data = parser.json;
      delete data.textures;
      delete data.images;
      delete data.materials;
      for (const mesh of data.meshes) for (const primitive of mesh.primitives) delete primitive.material;
    },
  }));
  const { scene } = await resources.gltf(path,signal,{loader});
  scene.name = 'SparringPartner';
  scene.rotation.y = Math.PI;
  const materials = new Set();
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.castShadow = mesh.receiveShadow = true;
    const mat = mesh.material;
    mat.color.setHex(0x264256);
    mat.roughness = 0.48;
    mat.metalness = 0.36;
    mat.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.7);
        outgoingLight += vec3(0.05, 0.48, 0.67) * rim;
        #include <opaque_fragment>
      `);
    };
    materials.add(mat);
  });
  const sparks = impactSparks();
  scene.add(sparks);

  const mixer = new THREE.AnimationMixer(scene);
  function pausedAction(name) {
    const action = mixer.clipAction(THREE.AnimationClip.findByName(animations, name));
    action.paused = true;
    return action.play();
  }
  const idle = pausedAction('Idle_Loop');
  const reaction = pausedAction('Hit_Chest');
  const duration = reaction.getClip().duration;
  return {
    object: scene,
    update(time, elapsed, effects, clipDuration) {
      // Sample both actions from the player's clock. Replay, slow motion and
      // looping cannot leave an independent reaction running in the background.
      const age = Math.max(0, elapsed - 0.05);
      const weight = elapsed < 0 ? 0 : THREE.MathUtils.smoothstep(elapsed, -0.01, 0.05)
        * (1 - THREE.MathUtils.smoothstep(age, duration * 0.62, duration));
      idle.time = time / clipDuration * idle.getClip().duration;
      reaction.time = Math.min(duration, age);
      idle.setEffectiveWeight(1 - weight);
      reaction.setEffectiveWeight(weight);
      mixer.update(0);
      const flash = effects && elapsed >= 0 ? Math.max(0, 1 - elapsed / 0.13) ** 2 : 0;
      for (const mat of materials) mat.emissive.setRGB(flash * 0.14, flash * 0.065, flash * 0.02);
      sparks.visible = !!effects && elapsed >= 0 && elapsed < 0.21;
      if (sparks.visible) {
        const t = elapsed / 0.21;
        sparks.position.set(0, 1.26 - 0.2 * t * t, 0.15);
        sparks.scale.setScalar(0.35 + 1.2 * t * (2 - t));
        sparks.material.opacity = 1 - t * t;
      }
    },
  };
}

// Reconstruct the ribbon from the baked socket curve at the current time,
// independent of frame rate. A transient mesh, never part of the exported rig.
export function createSwingTrail() {
  const segments = 24;
  const bands = [
    [0, 0xff7923, 0], [0.69, 0xffa335, 0.22],
    [0.90, 0xffdc82, 0.64], [0.96, 0xfff9d1, 0.94], [1, 0xffbe53, 0],
  ];
  const count = (segments + 1) * bands.length;
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const colors = new THREE.BufferAttribute(new Float32Array(count * 4), 4);
  const indices = [];
  for (let i = 0; i <= segments; i++) {
    for (const [j, [, hex, alpha]] of bands.entries()) {
      const n = i * bands.length + j;
      const c = new THREE.Color(hex);
      colors.setXYZW(n, c.r, c.g, c.b, alpha * (1 - i / segments) ** 1.5);
      if (i < segments && j < bands.length - 1) {
        const next = n + bands.length;
        indices.push(n, next, n + 1, next, next + 1, n + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry().setIndex(indices);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', colors);
  const object = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, toneMapped: false, forceSinglePass: true,
  }));
  object.name = 'SwingTrail';
  object.visible = object.frustumCulled = false;
  const origin = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  let translation, orientation, length;
  return {
    object,
    bind(clip, variant, scale) {
      translation = clip.tracks.find(t => t.name === 'AxeSocket.position').createInterpolant();
      orientation = clip.tracks.find(t => t.name === 'AxeSocket.quaternion').createInterpolant();
      length = variant.length * (1 - variant.origin[1]) * scale;
    },
    update(time, offset, enabled) {
      object.visible = enabled && offset > -0.22 && offset < 0.3;
      if (!object.visible) return;
      object.material.opacity = THREE.MathUtils.smoothstep(offset, -0.22, -0.06)
        * (1 - THREE.MathUtils.smoothstep(offset, 0.10, 0.30));
      for (let i = 0; i <= segments; i++) {
        const age = i / segments;
        const t = time - age * 0.2;
        origin.fromArray(translation.evaluate(t));
        rotation.fromArray(orientation.evaluate(t));
        axis.set(0, 1, 0).applyQuaternion(rotation);
        for (let j = 0; j < bands.length; j++) {
          const distance = length * (1 - (1 - bands[j][0]) * 0.45 * (1 - age));
          positions.setXYZ(i * bands.length + j, origin.x + axis.x * distance,
            origin.y + axis.y * distance, origin.z + axis.z * distance);
        }
      }
      positions.needsUpdate = true;
    },
  };
}
