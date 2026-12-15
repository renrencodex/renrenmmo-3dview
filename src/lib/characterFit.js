import { Box3, Group, Quaternion, Vector3 } from 'three';
import grips from '../../generated/shield-grips.json' with { type: 'json' };
import { seamIndices } from './skinSeams.ts';
import { costumeSync } from './costume.js';

export function mountShield(base, shield, path, id, parts) {
  const match = /^(?:装备\/中世纪装备|Medieval Weapons Pack by Quaternius\/FBX)\/(Shield_\w+)\.(?:glb|fbx)$/i.exec(path);
  const handle = match && grips.shields[match[1]];
  const pose = grips.characters[id];
  const hand = base.getObjectByName('hand_l');
  if (!hand || !pose || !handle) return null;
  const fingers = Object.entries(pose.fingers).map(([name, q]) =>
    [base.getObjectByName(name), new Quaternion().fromArray(q).normalize()]);
  if (fingers.some(([bone]) => !bone)) return null;
  const box = new Box3().setFromObject(shield, true);
  const size = box.getSize(new Vector3());
  const longest = Math.max(size.x, size.y, size.z);
  if (!(longest > 0)) return null;
  const socket = new Group();
  socket.name = 'Shield_L';
  socket.position.fromArray(pose.position);
  socket.quaternion.fromArray(pose.rotation).normalize();
  const alignment = new Group();
  // 游戏导出时把包围盒移到原点、最长边缩至 0.78 米，查看器保留素材原节点。
  const scale = 0.78 / longest;
  alignment.position.copy(box.getCenter(new Vector3())).negate().addScaledVector(new Vector3(...handle), -1 / scale);
  alignment.add(shield);
  // 与游戏 avatarCatalog.ts 的 AVATAR_BODY_SCALES 保持一致。
  const bodyScale = id === 'Teen_Male' ? 0.86587 : id === 'Teen_Female' ? 0.85844
    : id === 'Regular_Female' ? 0.99987 : 1;
  socket.scale.setScalar(scale * bodyScale);
  socket.add(alignment);
  hand.add(socket);
  // 只覆盖指关节的局部旋转，手腕仍由当前动作控制。重新装配会换掉整套骨架。
  const sync = costumeSync(base, parts);
  return () => {
    for (const [bone, q] of fingers) bone.quaternion.copy(q);
    sync();
  };
}

// 健壮体型没有独立头部。局部换装也用全身，只在实例上剔除成功穿戴的区域。
// 和游戏共用原始 UV 及蒙皮权重，手臂模块覆盖完整衣袖和手掌。
export function coverBody(root, id, slots) {
  if (!slots.size) return 0;
  let overlap = 0;
  const at = name => root.getObjectByName(name).getWorldPosition(new Vector3());
  const ankle = at('foot_l').y;
  const knee = at('calf_l').y;
  const boot = ankle + (knee - ankle) * 0.4;
  const waist = at('pelvis').y + 0.07;
  const neck = at('neck_01');
  const wrist = Math.abs(at('hand_l').x) - 0.02;
  root.traverse(mesh => {
    if (!mesh.isSkinnedMesh || mesh.material.name !== 'MI_' + id) return;
    const { index, attributes: { position, skinIndex, skinWeight } } = mesh.geometry;
    const arm = mesh.skeleton.bones.map(b => /^(upperarm|lowerarm)/.test(b.name));
    const headIndices = [], exposed = [], covered = [];
    const center = new Vector3(), point = new Vector3();
    for (let i = 0; i < index.count; i += 3) {
      center.set(0, 0, 0);
      let weight = 0;
      for (let j = 0; j < 3; j++) {
        const vertex = index.getX(i + j);
        center.add(point.fromBufferAttribute(position, vertex));
        for (let k = 0; k < 4; k++) {
          if (arm[skinIndex.getComponent(vertex, k)]) weight += skinWeight.getComponent(vertex, k);
        }
      }
      const { x, y, z } = center.divideScalar(3);
      const head = y > neck.y + 0.05 || (y > neck.y - 0.03 && Math.hypot(x, z - neck.z) < 0.085);
      const slot = y < boot ? 'Feet' : y < waist ? 'Legs' : Math.abs(x) > wrist ? 'Arms'
        : head ? null : weight >= 1.5 ? 'Arms' : 'Body';
      const region = !slot ? headIndices : slots.has(slot) ? covered : exposed;
      region.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
    }
    const seam = seamIndices(exposed,covered, slots.has('Legs') && !slots.has('Feet') ? { position,knee } : undefined);
    overlap += seam.length;
    mesh.geometry.setIndex([...headIndices,...exposed,...seam]);
  });
  return overlap;
}
