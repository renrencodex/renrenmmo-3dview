import { BufferGeometry } from 'three';
import { PlayerLod } from './playerLod.ts';

// 职业装配已补齐被遮盖分区边缘的原面。按身体源顺序合并可见索引，与游戏的活动皮肤批次一致。
export function professionLod(root, clothing) {
  const layers = [];
  root.traverse(mesh => {
    if (mesh.isSkinnedMesh && mesh.material.visible &&
        /^(Skin|Shirt|UpperSleeves|LowerSleeves|Hands|Pants|Boots)$/.test(mesh.material.name)) layers.push(mesh);
  });
  const skin = layers.find(mesh => mesh.material.name === 'Skin');
  const other = layers.filter(mesh => mesh !== skin);
  const original = skin.geometry;
  const merged = new BufferGeometry();
  merged.attributes = { ...original.attributes };
  merged.setIndex(layers.flatMap(mesh => Array.from(mesh.geometry.index.array)));
  const meshes = [skin,...clothing.flatMap(group => group.children).filter(m => !Array.isArray(m.material))];
  const count = () => meshes.reduce((n,mesh) => n + mesh.geometry.index.count/3,0);
  skin.geometry = merged;
  const full = count();
  const level = new PlayerLod(meshes);
  skin.geometry = original;
  let active = false, note = '';
  function setReduced(reduced) {
    if (reduced && !level.ready) return '正在准备远景';
    if (reduced !== active) {
      if (reduced) skin.geometry = merged;
      level.setReduced(reduced);
      if (!level.applied) skin.geometry = original;
      for (const part of other) part.visible = !level.applied;
      active = reduced;
      note = !active ? '' : level.applied ? '身体与护甲 ' + full + ' → ' + count() + ' 面' : '保留原网格';
    }
    return note;
  }
  return {
    setReduced,
    dispose() {
      setReduced(false);
      merged.attributes = {};
      merged.dispose();
    },
  };
}
