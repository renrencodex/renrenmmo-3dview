import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bake, encode } from './animation.mjs';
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

fs.mkdirSync(output, { recursive: true });
for (const id of ['Regular_Male', 'Regular_Female', 'Teen_Male', 'Teen_Female']) {
  const src = JSON.parse(fs.readFileSync(path.join(input, id + '_FullBody.gltf'), 'utf8'));
  const rig = createRig(src);
  const file = id + '.glb';
  const bytes = await encode(bake(rig, 'TwoHandAxe', motions, manifest, samplePose), file);
  fs.writeFileSync(path.join(output, file), bytes);
  const { scale, spacing, palms } = rig;
  manifest.rigs[id] = { file, scale, spacing, palms };
  console.log(file, bytes.length, 'bytes,', motions.length, 'clips');
}
fs.writeFileSync(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
