import fs from 'node:fs';
import { characterIds } from '../server/characters.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getMaterialRoot, readModelJSON } from '../server/material-paths.js';
import { bake, encode, sampleCurve } from './animation.mjs';
import { createStaffRig } from './staff/rig.mjs';
import { motions, actions, fps, runningStep } from './staff/poses.mjs';
import { staffs, makeStaff } from './staff/models.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const material = getMaterialRoot();
const output = path.join(project, 'generated/animations/Staff');
const input = path.resolve(project, material, 'Universal Base Characters[Source]/Base Characters/Exports/Godot - UE');
const clips = motions.map(({ keys, loop = false, events = [], ...clip }) => ({
  ...clip, loop, frames: keys.at(-1)[0], duration: keys.at(-1)[0] / fps, sampleRate: 60,
  events: events.map(([name,frame]) => ({ name,frame })),
}));
const manifest = {
  fps, dominantHand: 'right', variants: staffs, rigs: {}, clips,
  actions: actions.map(action => ({
    ...action, duration: action.sequence.reduce((n,name) => n + clips.find(c => c.name === name).frames, 0) / fps,
  })),
};

// All casting phases share their exact endpoints, including the fingers. Ease the
// torso into the next key just before the hands for a less mechanical cast.
function samplePose(motion, frame, step) {
  if (motion.name === 'Staff_Run') {
    const period = motion.keys.at(-1)[0];
    return [...sampleCurve(motion,frame), {
      l: sampleCurve(step,frame),
      r: sampleCurve(step,(frame + period/2) % period),
    }];
  }
  const edge = Math.min(1, frame/2, (motion.keys.at(-1)[0]-frame)/2);
  const pose = sampleCurve(motion,frame);
  const lead = sampleCurve(motion,frame+0.68*edge);
  const lag = sampleCurve(motion,frame-0.45*edge);
  return pose.map((v,i) => i >= 12 && i < 19 ? 0.36*v + 0.64*lead[i] : 0.8*v + 0.2*lag[i]);
}

const files = new Map();
for (const staff of staffs) files.set(staff.file, await encode(makeStaff(staff), staff.file));
for (const id of characterIds) {
  const rig = createStaffRig(readModelJSON(path.join(input, id + '_FullBody.glb')));
  const step = runningStep(rig.scale);
  const file = id + '.glb';
  const doc = bake(rig, 'Staff', motions, manifest, (motion, frame) => samplePose(motion,frame,step));
  files.set(file, await encode(doc, file));
  manifest.rigs[id] = { file, scale:rig.scale, sockets:rig.sockets };
}
fs.mkdirSync(output, { recursive:true });
for (const [file,bytes] of files) {
  fs.writeFileSync(path.join(output,file),bytes);
  console.log(file,bytes.length,'bytes');
}
fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
