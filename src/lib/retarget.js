import { AnimationClip, Quaternion } from 'three';

// 必须在第一次播放前记录。暂停换衣或换动作时当前骨架已经不在绑定姿势。
export function bindPose(root) {
  const bones = new Map();
  root.updateMatrixWorld(true);
  root.traverse(node => {
    if (!node.isBone) return;
    bones.set(node.name, {
      length:node.position.length(),
      parent:node.parent.getWorldQuaternion(new Quaternion()).normalize(),
      world:node.getWorldQuaternion(new Quaternion()).normalize(),
    });
  });
  return bones;
}

// 与游戏离线导出相同，保留关节相对绑定姿势的旋转，只有根骨和骨盆接收位移。
export function retargetClip(clip, source, target) {
  const tracks = [];
  const q = new Quaternion();
  for (const track of clip.tracks) {
    const [name, property] = track.name.split('.');
    const from = source.get(name), to = target.get(name);
    if (!from || !to) continue;
    if (property === 'quaternion') {
      const left = to.parent.clone().invert().multiply(from.parent);
      const right = from.world.clone().invert().multiply(to.world);
      const copy = track.clone();
      for (let i = 0; i < copy.values.length; i += 4) {
        q.fromArray(track.values,i).premultiply(left).multiply(right).normalize().toArray(copy.values,i);
      }
      tracks.push(copy);
    } else if (property === 'position' && (name === 'root' || name === 'pelvis')) {
      const copy = track.clone();
      const ratio = from.length > 1e-6 ? to.length / from.length : 1;
      for (let i = 0; i < copy.values.length; i++) copy.values[i] *= ratio;
      tracks.push(copy);
    }
  }
  return new AnimationClip(clip.name, clip.duration, tracks);
}
