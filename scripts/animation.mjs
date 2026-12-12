import { Document, NodeIO } from '@gltf-transform/core';
import { validateBytes } from 'gltf-validator';

// Copy only the named transform hierarchy. All motion is baked here; no source
// meshes, textures, IK targets or pre-existing animation tracks are exported.
export function bake({ group, pose }, name, motions, manifest, samplePose) {
  const { fps } = manifest;
  const doc = new Document();
  const scene = doc.createScene(name);
  doc.getRoot().setDefaultScene(scene);
  const buffer = doc.createBuffer();
  const accessor = (type, data) => doc.createAccessor().setType(type)
    .setArray(new Float32Array(data)).setBuffer(buffer);
  const channels = [];
  const skin = doc.createSkin('Universal Base Characters');
  const inverseBinds = [];
  group.updateMatrixWorld(true);
  function add(object, parent) {
    const node = doc.createNode(object.name).setTranslation(object.position.toArray())
      .setRotation(object.quaternion.toArray());
    parent.addChild(node);
    if (object.isBone) {
      skin.addJoint(node);
      inverseBinds.push(...object.matrixWorld.clone().invert().toArray());
      if (object.name === 'root') skin.setSkeleton(node);
    }
    if (object.name === 'pelvis' || object.name === 'AxeSocket') {
      channels.push({ node, path: 'translation', property: object.position });
    }
    if ((object.isBone || object.name === 'AxeSocket') && !object.name.includes('leaf')) {
      channels.push({ node, path: 'rotation', property: object.quaternion });
    }
    for (const child of object.children) add(child, node);
  }
  add(group, scene);
  skin.setInverseBindMatrices(accessor('MAT4', inverseBinds));
  for (const motion of motions) {
    // Keep the event timeline at 30 fps, with extra samples on fast clips to
    // keep both palms attached between frames when played in slow motion.
    const { sampleRate, events } = manifest.clips.find(clip => clip.name === motion.name);
    const clip = doc.createAnimation(motion.name).setExtras({
      loop: !!motion.loop, fps, sampleRate, dominantHand: manifest.dominantHand,
      ...(events ? { events } : { impactFrames: motion.impactFrames || [] }),
      takeoffFrame: motion.takeoffFrame, landingFrame: motion.landingFrame,
    });
    const times = [];
    const data = channels.map(() => []);
    for (let frame = 0; frame <= motion.keys.at(-1)[0]; frame += fps / sampleRate) {
      pose(samplePose(motion, frame));
      times.push(frame / fps);
      channels.forEach(({ property }, index) => {
        const values = data[index];
        const v = property.toArray();
        // Continuous quaternion signs also work in importers without short-arc slerp.
        if (v.length === 4 && frame && v.reduce((sum, x, i) => sum + x * values.at(i - 4), 0) < 0) {
          v.forEach((x, i) => { v[i] = -x; });
        }
        values.push(...v);
      });
    }
    const time = accessor('SCALAR', times);
    channels.forEach(({ node, path }, index) => {
      const out = accessor(path === 'rotation' ? 'VEC4' : 'VEC3', data[index]);
      const sampler = doc.createAnimationSampler().setInput(time).setOutput(out).setInterpolation('LINEAR');
      clip.addSampler(sampler).addChannel(doc.createAnimationChannel()
        .setTargetNode(node).setTargetPath(path).setSampler(sampler));
    });
  }
  return doc;
}

const io = new NodeIO();

export async function encode(doc, file) {
  const bytes = await io.writeBinary(doc);
  const { issues } = await validateBytes(bytes, { uri: file });
  if (issues.numErrors || issues.numWarnings) throw new Error(JSON.stringify(issues.messages.slice(0, 5)));
  return bytes;
}

// Monotone cubic curves keep the pose at each extremum and blend loop tangents.
export function sampleCurve({ keys, loop, takeoffFrame, landingFrame }, frame, gravity = 0) {
  const last = keys.length - 1;
  const i = keys.findIndex(([time]) => frame <= time);
  if (keys[i][0] === frame) return keys[i][1].slice();
  const dt = keys[i][0] - keys[i - 1][0];
  const t = (frame - keys[i - 1][0]) / dt;
  return keys[i][1].map((b, axis) => {
    const a = keys[i - 1][1][axis];
    function slope(k) {
      const [time, value] = keys[k];
      return (keys[k + 1][1][axis] - value[axis]) / (keys[k + 1][0] - time);
    }
    function tangent(k) {
      if (!loop && (k === 0 || k === last)) return 0;
      // Match the vertical velocity on the grounded side of each transition.
      // Pelvis drop is positive down, opposite to the ballistic displacement.
      if (axis === 10 && takeoffFrame !== undefined) {
        const speed = 0.5 * gravity * (landingFrame - takeoffFrame);
        if (keys[k][0] === takeoffFrame && frame < takeoffFrame) return -speed;
        if (keys[k][0] === landingFrame && frame > landingFrame) return speed;
      }
      const left = slope(k === 0 ? last - 1 : k - 1);
      const right = slope(k === last ? 0 : k);
      return left * right > 0 ? 2 * left * right / (left + right) : 0;
    }
    return a + (b - a) * t * t * (3 - 2 * t)
      + dt * t * (1 - t) * ((1 - t) * tangent(i - 1) - t * tangent(i));
  });
}
