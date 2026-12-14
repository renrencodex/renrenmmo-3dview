import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { characterIds } from '../server/characters.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bake, encode } from './animation.mjs';
import { getMaterialRoot, modelPath, readModelJSON } from '../server/material-paths.js';
import { createRig, gripSpacing } from './axe/rig.mjs';
import { measureProp, props } from './axe/props.mjs';
import { fps, gripArc, motions, samplePose } from './axe/poses.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const material = getMaterialRoot();
const output = path.join(project, 'generated/animations/TwoHandAxe');
const input = path.resolve(project, material, 'Universal Base Characters[Source]/Base Characters/Exports/Godot - UE');
const ual = await new NodeIO().read(path.join(material, '动作/UAL1.glb'));
const sources = new Map(ual.getRoot().listAnimations().map(clip => [clip.getName(), clip]));
const variants = await Promise.all(props
  .map(([label, file, ...args]) => [label, modelPath(file, rel => fs.existsSync(path.join(material, rel))), ...args])
  .filter(([, file]) => fs.existsSync(path.join(material, file)))
  .map(prop => measureProp(material, prop, gripSpacing)));
const manifest = {
  fps, dominantHand: 'right', variants, rigs: {},
  clips: motions.map(({ keys, step, feet, loop = false, ...info }) => ({
    ...info, duration: keys.at(-1)[0] / fps, loop, sampleRate: info.impactFrames ? fps * 2 : fps,
  })),
};

fs.mkdirSync(output, { recursive: true });
for (const id of characterIds) {
  const src = readModelJSON(path.join(input, id + '_FullBody.glb'));
  const rig = createRig(src, sources);
  const file = id + '.glb';
  const doc = bake(rig, 'TwoHandAxe', motions, manifest, samplePose);
  doc.getRoot().listNodes().find(node => node.getName() === 'AxeSocket').setExtras({ gripArc });
  const bytes = await encode(doc, file);
  fs.writeFileSync(path.join(output, file), bytes);
  const { scale, spacing, palms } = rig;
  manifest.rigs[id] = { file, scale, spacing, palms };
  console.log(file, bytes.length, 'bytes,', motions.length, 'clips');
}
fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
