// 校准 UAL 横移的支撑脚。原版是短垫步，按游戏的移速直接加快整段会让上身抖得太快。
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { MathUtils, Quaternion } from 'three';
import { characterIds } from '../server/characters.js';
import { getMaterialRoot, readModelJSON } from '../server/material-paths.js';
import rates from '../src/lib/runGaits.json' with { type: 'json' };
import { retarget } from './axe/rig.mjs';
import { V, position, rotation, rotateTo, skeleton, solve } from './rig.mjs';

const material = getMaterialRoot();
const source = await new NodeIO().read(path.join(material, '动作/UAL1.glb'));
const fps = 30, frames = 28, speed = 6;
const output = { fps, frames, speed, rates, rigs: {} };

function bake(id, direction) {
  const clip = source.getRoot().listAnimations().find(a => a.getName() === direction);
  const { rig } = skeleton(readModelJSON(path.join(material, '人物/体型', id + '_FullBody.glb')));
  const rest = Object.fromEntries(Object.entries(rig).map(([name, bone]) =>
    [name, { rotation: rotation(bone), length: bone.position.length() }]));
  const sample = retarget(clip, rig, rest);
  const sign = direction === 'Jog_Left_Loop' ? 1 : -1;
  const rate = rates[id.endsWith('Male') ? 'male' : 'female'][id.startsWith('Teen') ? 'teen' : 'adult'].side;
  const scale = position(rig.upperarm_l).y / 1.455;
  const tracks = {};
  for (let i = 0; i <= frames; i++) {
    sample(i % frames);
    for (const side of ['l', 'r']) {
      const leg = ['thigh', 'calf', 'foot'].map(key => rig[key + '_' + side]);
      const [hip, knee, ankle] = leg;
      const toe = position(rig['ball_' + side]);
      const foot = side === 'l' ? 1 : -1;
      // 两脚在第 3、17 帧承重。支撑期让脚掌相对身体等速反移，随后平滑抬脚回到原摆动。
      const delta = MathUtils.euclideanModulo(i - (foot === 1 ? 3 : 17) + frames / 2, frames) - frames / 2;
      const t = Math.abs(delta);
      const weight = 1 - MathUtils.smootherstep(t, 3.5, 8);
      const stride = Math.min(t, 3.5) + .45 * Math.tanh(Math.max(0, t - 3.5) / .45);
      const x = foot * .10 * scale - sign * Math.sign(delta) * stride * speed / (rate * fps);
      const height = scale * (.035 + .105 * MathUtils.smootherstep(t, 2.65, 5));
      const lift = 1 - MathUtils.smootherstep(t, 6.5, 10);
      const target = position(ankle).add(V((x - toe.x) * weight, (height - toe.y) * lift,
        ((foot === sign ? .14 : -.19) * scale - toe.z) * weight));
      if (lift > 0) {
        // 只借用双骨求解的位置，保留原有大腿、小腿和脚背的扭转，避免膝甲转向。
        const upper = position(knee).sub(position(hip)), lower = position(ankle).sub(position(knee));
        const [a, b, c] = leg.map(rotation);
        // 从原动作取膝盖相对髋踝连线的弯曲方向。直接用大腿方向会在脚跨过身下时翻膝。
        const axis = upper.clone().add(lower).normalize();
        const pole = upper.clone().addScaledVector(axis, -upper.dot(axis));
        pole.z += .02 * scale;
        solve(leg, target, pole, c);
        const u = position(knee).sub(position(hip)), v = position(ankle).sub(position(knee));
        rotateTo(hip, a.premultiply(new Quaternion().setFromUnitVectors(upper.normalize(), u.normalize())));
        rotateTo(knee, b.premultiply(new Quaternion().setFromUnitVectors(lower.normalize(), v.normalize())));
        rotateTo(ankle, c);
      }
      for (const joint of leg) {
        const values = tracks[joint.name] ??= [];
        const q = joint.quaternion.toArray();
        const flip = i && q.reduce((sum, v, j) => sum + v * values.at(j - 4), 0) < 0;
        values.push(...q.map(v => Math.round(v * (flip ? -32767 : 32767))));
      }
    }
  }
  return tracks;
}

for (const id of characterIds) {
  output.rigs[id] = Object.fromEntries(['Jog_Left_Loop', 'Jog_Right_Loop'].map(name => [name, bake(id, name)]));
}
const file = new URL('../generated/side-steps.json', import.meta.url);
const bytes = JSON.stringify(output, null, 2).replace(/\[\s+([-0-9,\s]+)\]/g,
  (_, v) => '[' + v.trim().replace(/,\s+/g, ',') + ']') + '\n';
if (process.argv.includes('--check')) {
  if (fs.readFileSync(file, 'utf8') !== bytes) throw Error('横移轨道与源数据不一致，请重新生成');
} else fs.writeFileSync(file, bytes);
console.log('已核对', characterIds.length, '种体型的左右横移');
