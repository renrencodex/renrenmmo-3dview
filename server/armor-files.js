// 文件集合固定在服务端，避免把装配清单中的路径当作授权。
export const armorRoles = { W:'adventurer', K:'knight', M:'mage', R:'archer' };
export const armorSlots = ['head','chest','shoulders','hands','belt','legs','feet'];
export const armorCodes = ['C','M'].flatMap(series => Object.keys(armorRoles).flatMap(role =>
  Array.from({ length:series === 'C' ? 6 : 7 }, (_,i) => series + role + (i+1))));
export const armorVariants = { M:'male', F:'female' };
export const fittingBodies = ['human_female_regular_fit.glb', 'human_female_fit.glb'];
export const armorModel = (code,sex) => sex + '_' + code + '.glb';
export const armorIcon = (code,slot) => 'armor-' + code + '-' + slot + '.webp';
export const armorModels = [...fittingBodies,...armorCodes.flatMap(code =>
  Object.values(armorVariants).map(sex => armorModel(code,sex)))].map(name => 'armor-v1/' + name);
export const armorIcons = armorCodes.flatMap(code => armorSlots.map(slot => armorIcon(code,slot)));
