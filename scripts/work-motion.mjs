import { AnimationMixer, Euler, MathUtils, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// 每段按 24 fps 标出触碰、蓄力最高两帧。只提取动作曲线，手腕和工具仍由现场落点反解。
export const workPhases = { Mining:[14,5], Chop_Tree:[5,0], Chop_Wood:[10,38] };

export async function workCurves(bytes) {
  const {scene,animations} = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
  const mixer = new AnimationMixer(scene);
  const curves = {};
  const position = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
  for (const [id,[contact,high]] of Object.entries(workPhases)) {
    const clip = animations.find(c => c.name === 'Human_'+id);
    mixer.clipAction(clip).play();
    const sideways = id === 'Chop_Tree';
    const samples = [];
    // 每半段各 16 个区间，跨过原片尾时继续取样。双手高举取腕心，横砍使用主手。
    const cycle = clip.duration*24, peak = high < contact ? high+cycle : high;
    for (let i=0;i<=32;i++) {
      const frame = i<=16 ? MathUtils.lerp(contact,peak,i/16) : MathUtils.lerp(peak,cycle+contact,(i-16)/16);
      mixer.setTime((frame%cycle)/24);
      const wrist = position('hand_r');
      if (!sideways) wrist.lerp(position('hand_l'),.5);
      const spine = scene.getObjectByName('spine_03').getWorldQuaternion(new Quaternion());
      const angles = new Euler().setFromQuaternion(spine,'YXZ');
      samples.push([wrist.y,position('pelvis').y,sideways ? angles.y : angles.x]);
    }
    function channel(index) {
      const low = samples[0][index], span = samples[16][index]-low;
      if (Math.abs(span)<.01) throw Error(id+' 采集动作幅度不足');
      return samples.map(values => +MathUtils.clamp((values[index]-low)/span,0,1).toFixed(4));
    }
    curves[id] = { lift:channel(0), rise:channel(1), turn:channel(2) };
    mixer.stopAllAction();
  }
  return curves;
}
