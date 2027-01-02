export const PACK_LABELS = {
  'Universal Base Characters[Source]': '基础人物',
  'Modular Character Outfits - Fantasy[Source]': '奇幻服装',
  'Medieval Weapons Pack by Quaternius': '中世纪武器',
  'Ultimate RPG Items Pack': 'RPG 物品',
  'Ultimate Gun Pack': '枪械装备',
  'Universal Animation Library[Pro]': '通用动画',
  'Ultimate Animated Animal Pack[Standard]': '动物角色',
  'Ultimate Monsters': '怪物角色',
  'Fantasy Props MegaKit[Pro]': '奇幻道具',
  'Medieval Village MegaKit[Source]': '中世纪村庄',
  'Stylized Nature MegaKit[Pro]': '风格化自然',
  'Kenney Particle Pack': '粒子贴图',
};

export const KIND_LABELS = {
  model: '3D 模型', image: '图片贴图', source: '源文件',
  dependency: '模型依赖', document: '文档', archive: '压缩包', other: '其他',
};

export const SLOT_LABELS = {
  Body: '上身', Arms: '手臂', Legs: '下装', Feet: '鞋靴', Head: '头部', Acc: '配饰',
};

export const STYLE_LABELS = {
  Knight: '骑士', Ranger: '游侠', Wizard: '法师', Noble: '贵族', Peasant: '平民',
};

export function assetUrl(assetPath) {
  if (!assetPath) return '';
  return '/asset/' + assetPath.split('/').map(segment => segment ? encodeURIComponent(segment) : '').join('/');
}

export function modelUrl(assetPath, lite = false) {
  const url = assetUrl(assetPath);
  if (lite && !assetPath.startsWith('@') && /\.glb$/i.test(assetPath)) return url + '?preview=lite';
  return /^(人物\/|服装\/|Universal Base Characters|Modular Character Outfits).*\.glb$/i.test(assetPath)
    ? url + '?preview=shared' : url;
}

export function formatSize(bytes) {
  if (!Number.isFinite(bytes)) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const unit = bytes < 1048576 ? 'KB' : bytes < 1073741824 ? 'MB' : 'GB';
  const divisor = unit === 'KB' ? 1024 : unit === 'MB' ? 1048576 : 1073741824;
  return `${(bytes / divisor).toFixed(bytes / divisor >= 10 ? 0 : 1)} ${unit}`;
}

export function displayName(name) {
  return name.replace(/\.[^.]+$/, '').replaceAll('_', ' ');
}

export function createPreset(config, gender, style, variant = '') {
  const related = config.parts.filter(part => part.gender === gender && part.style === style);
  const slots = {};
  for (const slot of ['Body', 'Arms', 'Legs', 'Feet', 'Head']) {
    const choices = related.filter(part => part.slot === slot);
    if (!choices.length) continue;
    const preference = {
      Body: style === 'Knight' ? (variant === 'Cloth' ? 'Body_Cloth' : 'Body_Armor') : 'Body',
      Arms: 'Arms', Legs: style === 'Knight' ? 'Legs_Armor' : 'Legs',
      Feet: style === 'Knight' ? 'Feet_Armor' : 'Feet',
      Head: style === 'Knight' ? (variant === 'Cloth' ? 'Head_Horns' : 'Head_Armet') : style === 'Ranger' ? 'Head_Hood' : style === 'Noble' ? 'Head_Crown' : 'Head',
    }[slot];
    slots[slot] = (choices.find(item => item.variant === preference) || choices[0]).path;
  }
  const accessories = [];
  if (style === 'Knight') {
    const preferredParts = variant === 'Cloth'
      ? ['Acc_Pauldron_Spike', 'Acc_Pauldrons_Spike']
      : ['Acc_Pauldron_Round', 'Acc_Pauldrons_Round', 'Acc_Scarf'];
    for (const preferred of preferredParts) {
      const item = related.find(part => part.variant === preferred);
      if (item) accessories.push(item.path);
    }
  }
  return { style, slots, accessories, hair: '', rightHand: '', leftHand: '' };
}

export function assetRole(file, config) {
  if (!file || !config) return null;
  const character = config.characters.find(item => item.full === file.path || item.head === file.path);
  if (character) return { type: 'character', value: character };
  const part = config.parts.find(item => item.path === file.path);
  if (part) return { type: 'part', value: part };
  const hair = config.hair.find(item => item.path === file.path);
  if (hair) return { type: 'hair', value: hair };
  const handItem = config.handItems.find(item => item.path === file.path);
  if (handItem) return { type: handItem.shield ? 'shield' : 'hand', value: handItem };
  const outfit = config.outfits.find(item => item.path === file.path);
  if (outfit) return { type: 'outfit', value: outfit };
  return null;
}
