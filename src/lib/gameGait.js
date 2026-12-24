import { AnimationClip, Quaternion, QuaternionKeyframeTrack } from 'three';
import gaits from '../../generated/side-steps.json' with { type: 'json' };

const left = /^(Jog_Left_Loop|(?:Axe_[12]|Blade_1|Hammer_1)H_RunLeft)$/;
const right = /^(Jog_Right_Loop|(?:Axe_[12]|Blade_1|Hammer_1)H_RunRight)$/;
export function sideClip(name) {
  if (left.test(name)) return 'Jog_Left_Loop';
  if (right.test(name)) return 'Jog_Right_Loop';
}

export function runGait(name) {
  if (name === 'Staff_Run') return 'staff';
  if (sideClip(name)) return 'side';
  if (/^(Jog_Bwd_Loop|(?:Axe_[12]|Blade_1|Hammer_1)H_RunBack)$/.test(name)) return 'backward';
  if (/^(Jog_Fwd(_Lean[LR])?_Loop|(?:Axe_[12]|Blade_1|Hammer_1)H_Run(Lean[LR])?)$/.test(name)) return 'forward';
}

export function gameRunRate(body, name) {
  const gait = runGait(name);
  if (!gait || !gaits.rigs[body]) return 1;
  return gaits.rates[body.endsWith('Male') ? 'male' : 'female'][body.startsWith('Teen') ? 'teen' : 'adult'][gait];
}

/** 游戏效果只换腿部旋转。原版片段仍供原始素材预览共用。 */
export function gameSideStep(clip, body) {
  const steps = gaits.rigs[body]?.[sideClip(clip.name)];
  if (!steps) return clip;
  const times = Float32Array.from({ length: gaits.frames + 1 }, (_, i) => i / gaits.fps);
  const q = new Quaternion();
  const tracks = clip.tracks.map(track => {
    if (!track.name.endsWith('.quaternion')) return track;
    const data = steps[track.name.split('.')[0]];
    if (!data) return track;
    const values = new Float32Array(data.length);
    for (let i = 0; i < data.length; i += 4) q.fromArray(data, i).normalize().toArray(values, i);
    return new QuaternionKeyframeTrack(track.name, times, values);
  });
  return new AnimationClip(clip.name, clip.duration, tracks);
}
