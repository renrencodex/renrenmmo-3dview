import { Color, NoColorSpace, RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three';
import { assetUrl } from './assets.js';

// 游戏基础阶的板甲、皮甲和布甲，农夫服保留本色。未收录的贵族服保留原材质。
const tints = {
  MI_Knight: [0.95, 1.05, 1.15], MI_Ranger: [1.05, 0.72, 0.40],
  MI_Wizard: [0.70, 0.82, 1.15], MI_Peasant: [1, 1, 1],
};

// 只收集主角和服装，不遍历后加的陪练、手持道具和魔法特效。
export function gameMaterials(body, parts, id) {
  const entries = [];
  function collect(root, isBody) {
    root.traverse(mesh => {
      const material = mesh.material;
      if (!mesh.isMesh || !material?.isMeshStandardMaterial || !mesh.geometry.hasAttribute('uv')) return;
      if (isBody && material.name === 'MI_' + id) {
        entries.push({ mesh, material, skin: true, key: 'skin_' + id.toLowerCase() });
      } else if (!isBody && Object.hasOwn(tints, material.name)) {
        entries.push({ mesh, material, key: 'T_' + material.name.slice(3) });
      } else if (!isBody && /^MI_Regular_(Male|Female)$/.test(material.name)) {
        entries.push({ mesh, material, exposed: true });
      }
    });
  }
  collect(body, true);
  for (const part of parts) collect(part, false);
  return entries;
}

// 原材质仍由查看器的共享贴图计数器管理。新贴图属于本次预览，换档或卸装时统一释放。
export function showGameMaterials(entries, high, anisotropy, loader = new TextureLoader(), defer = false) {
  const textures = new Map();
  const copies = new Map();
  let active = true;
  function texture(key, channel) {
    const name = key + '_' + channel;
    if (!textures.has(name)) {
      textures.set(name, loader.loadAsync(assetUrl('@preview/' + name + '.webp')).then(map => {
        map.name = name;
        map.flipY = false;
        map.wrapS = map.wrapT = RepeatWrapping;
        map.colorSpace = channel === 'BaseColor' ? SRGBColorSpace : NoColorSpace;
        map.anisotropy = Math.min(high ? 8 : 2, anisotropy);
        return map;
      }));
    }
    return textures.get(name);
  }

  function dispose() {
    if (!active) return;
    active = false;
    for (const { mesh, material } of entries) {
      if (mesh.material === copies.get(material)) mesh.material = material;
    }
    for (const copy of copies.values()) copy.dispose();
    for (const pending of textures.values()) pending.then(map => map.dispose(), () => {});
  }

  function apply() {
    if (active) for (const { mesh,material } of entries) mesh.material = copies.get(material);
  }
  const ready = Promise.all(entries.map(async ({ material, key, exposed, skin }) => {
    if (copies.has(material)) return;
    const copy = material.clone();
    copies.set(material, copy);
    if (skin || exposed) {
      copy.color.setHex(0xeccfb8);
      copy.metalness = 0;
    }
    if (exposed) {
      copy.roughness = Math.max(0.5, copy.roughness);
      return;
    }
    const prefix = high || skin ? key : 'low_' + key;
    const detail = high || !skin;
    const [color, normal, orm] = await Promise.all([
      texture(prefix, 'BaseColor'), detail ? texture(prefix, 'Normal') : null, detail ? texture(prefix, 'ORM') : null,
    ]);
    if (!active) return;
    copy.map = color;
    copy.normalMap = normal;
    copy.roughnessMap = copy.aoMap = orm;
    copy.metalnessMap = skin ? null : orm;
    copy.aoMapIntensity = skin ? 0.55 : 0.75;
    if (skin) {
      copy.roughness = high ? 0.92 : 0.50;
      copy.normalScale.set(0.72, -0.72);
    } else {
      copy.color.multiply(new Color().setRGB(...tints[material.name]));
    }
  })).then(() => {
    if (!active) return false;
    if (!defer) apply();
    return true;
  }).catch(error => {
    if (!active) return false;
    dispose();
    throw error;
  });
  return { ready, dispose, apply };
}
