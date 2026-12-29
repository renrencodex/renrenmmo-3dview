import { outfitInverse } from './armorMotion.ts';
import { militaryFabric } from './militaryFabric.ts';
import { MILITARY_STYLES } from './militaryStyles.ts';
import { Color, Group, Quaternion, Skeleton, SkinnedMesh } from 'three';

// GLTFLoader 为同包的重复骨架追加编号。后缀来自 root，保留原名 spine_01 等。
export function bindClothing(base, mesh) {
  const original = mesh.skeleton;
  const suffix = /^root(_\d+)$/.exec(original.bones[0].name)?.[1];
  const bones = original.bones.map(({ name }) =>
    base.getObjectByName(suffix && name.endsWith(suffix) ? name.slice(0,-suffix.length) : name));
  if (bones.some(bone => !bone?.isBone)) throw Error('缺少服装骨骼 ' + mesh.name);
  mesh.bind(new Skeleton(bones, original.boneInverses.map((m, i) => outfitInverse(bones[i], m))), mesh.bindMatrix.clone());
  mesh.frustumCulled = false;
}

function tinted(material, item) {
  const copy = material.clone();
  // 手绘图已包含职业配色，套装光效仍由独立层处理。
  if (copy.name === 'RRA_Armor') {
    if (item.style) copy.userData.militaryTier = item.tier;
    return copy;
  }
  if (/^MI_Regular_(Male|Female)$/.test(copy.name)) {
    copy.color.setHex(0xeccfb8);
    copy.roughness = Math.max(.5,copy.roughness);
    copy.metalness = 0;
  } else if (item.style) {
    militaryFabric(copy, MILITARY_STYLES[item.tier - 1], item.tier, item.slot);
  } else if (copy.color) copy.color.multiply(new Color(...item.tint));
  return copy;
}
const tintMaterials = (value, item) => Array.isArray(value) ? value.map(m => tinted(m,item)) : tinted(value,item);

// 只复制选中部件的材质和蒙皮，几何与贴图由源模型缓存统一释放。
export function makeArmor(base, source, item, sex) {
  const group = new Group();
  group.name = item.id;
  source.updateMatrixWorld(true);
  for (const name of item.worn[sex].parts) {
    const before = group.children.length;
    source.getObjectByName(name)?.traverse(node => {
      if (!node.isSkinnedMesh) return;
      const mesh = new SkinnedMesh(node.geometry,tintMaterials(node.material,item));
      mesh.name = node.name;
      node.matrixWorld.decompose(mesh.position,mesh.quaternion,mesh.scale);
      mesh.bindMode = node.bindMode;
      mesh.bind(node.skeleton,node.bindMatrix.clone());
      bindClothing(base, mesh);
      group.add(mesh);
    });
    if (group.children.length === before) throw Error('缺少服装部件 ' + name);
  }
  return group;
}

function transform(node, data, scale = 1) {
  node.position.fromArray(data.position).multiplyScalar(scale);
  node.quaternion.fromArray(data.rotation).normalize();
  node.scale.setScalar((data.scale ?? 1) * scale);
  return node;
}

export function gameSocket(base, body, name) {
  const socket = base.getObjectByName(name);
  if (socket) return socket;
  const data = body.sockets[name];
  const node = transform(new Group(),data);
  node.name = name;
  base.getObjectByName(data.parent).add(node);
  return node;
}

export function handModel(source, item, body, motionScale, cloneMaterials = true) {
  const mount = new Group(), alignment = new Group();
  mount.name = item.id;
  source.traverse(mesh => {
    if (!mesh.isMesh) return;
    if (cloneMaterials) mesh.material = tintMaterials(mesh.material,item);
    else for (const material of [mesh.material].flat()) {
      if (!material.userData.atlasTint) material.color?.multiply(new Color(...item.tint));
      material.userData.atlasTint = true;
    }
  });
  if (item.kind === 'shield') {
    const grip = source.userData.shieldGrip;
    alignment.quaternion.fromArray(grip.rotation).invert();
    alignment.position.fromArray(grip.position).negate().applyQuaternion(alignment.quaternion);
    mount.scale.setScalar(body.scale);
  } else {
    alignment.position.y = -item.held.grip * item.held.scale;
    alignment.scale.setScalar(item.held.scale);
    if (motionScale && item.motion) transform(mount,item.motion,motionScale);
    else mount.scale.setScalar(item.scales[body.index]);
  }
  alignment.add(source);
  mount.add(alignment);
  return mount;
}

export function mountQuiver(base, source, body) {
  const spine = base.getObjectByName('spine_02');
  const rest = spine.getWorldQuaternion(new Quaternion()).invert();
  transform(source,body.quiver);
  source.position.applyQuaternion(rest);
  source.quaternion.premultiply(rest);
  spine.add(source);
}

export function shieldFingers(base, fingers) {
  const joints = Object.entries(fingers).map(([name, rotation]) =>
    [base.getObjectByName(name), new Quaternion().fromArray(rotation).normalize()]);
  return () => { for (const [node,q] of joints) node.quaternion.copy(q); };
}
