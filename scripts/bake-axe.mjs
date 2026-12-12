import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import { validateBytes } from 'gltf-validator';
import { loadEnv } from 'vite';
import { createRig, gripSpacing } from './axe/rig.mjs';
import { measureProp, props } from './axe/props.mjs';
import { fps, motions, samplePose } from './axe/poses.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const material = loadEnv('production', project, 'MATERIAL_ROOT').MATERIAL_ROOT || '/root/workspace/material';
const output = path.join(project, 'generated/animations/TwoHandAxe');
const input = path.resolve(project, material, 'Universal Base Characters[Source]/Base Characters/Exports/Godot - UE');
const variants = await Promise.all(props.filter(([, file]) => fs.existsSync(path.join(material, file)))
  .map(prop => measureProp(material, prop, gripSpacing)));
const manifest = {
  fps, dominantHand: 'right', variants, rigs: {},
  clips: motions.map(({ keys, step, feet, loop = false, ...info }) => ({
    ...info, duration: keys.at(-1)[0] / fps, loop, sampleRate: info.impactFrames ? fps * 2 : fps,
  })),
};

// Copy only the named transform hierarchy. All motion is baked here; no source
// meshes, textures, IK targets or pre-existing animation tracks are exported.
function bake({ group, pose }) {
  const doc = new Document();
  const scene = doc.createScene('TwoHandAxe');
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
    if (object !== group && !object.name.includes('leaf')) {
      channels.push({ node, path: 'rotation', property: object.quaternion });
    }
    for (const child of object.children) add(child, node);
  }
  add(group, scene);
  skin.setInverseBindMatrices(accessor('MAT4', inverseBinds));
  for (const motion of motions) {
    // Keep the event timeline at 30 fps, with extra samples on fast clips to
    // keep both palms attached between frames when played in slow motion.
    const { sampleRate } = manifest.clips.find(clip => clip.name === motion.name);
    const clip = doc.createAnimation(motion.name).setExtras({
      loop: !!motion.loop, fps, sampleRate, dominantHand: manifest.dominantHand,
      impactFrames: motion.impactFrames || [],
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
fs.mkdirSync(output, { recursive: true });
for (const id of ['Regular_Male', 'Regular_Female', 'Teen_Male', 'Teen_Female']) {
  const src = JSON.parse(fs.readFileSync(path.join(input, id + '_FullBody.gltf'), 'utf8'));
  const rig = createRig(src);
  const file = id + '.glb';
  const bytes = await io.writeBinary(bake(rig));
  const { issues } = await validateBytes(bytes, { uri: file });
  if (issues.numErrors || issues.numWarnings) throw new Error(JSON.stringify(issues.messages.slice(0, 5)));
  fs.writeFileSync(path.join(output, file), bytes);
  const { scale, spacing, palms } = rig;
  manifest.rigs[id] = { file, scale, spacing, palms };
  console.log(file, bytes.length, 'bytes,', motions.length, 'clips');
}
fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
