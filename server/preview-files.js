import { characterIds } from './characters.js';

// 只对外提供游戏发布后的材质，不接受清单或请求指定的任意路径。
export const styles = ['Knight', 'Ranger', 'Wizard', 'Peasant'];
export const channels = ['BaseColor', 'Normal', 'ORM'];
export const previewFiles = [
  ...characterIds.flatMap(id => channels.map(channel => 'skin_' + id.toLowerCase() + '_' + channel + '.webp')),
  ...styles.flatMap(style => channels.flatMap(channel => ['T_', 'low_T_'].map(p => p + style + '_' + channel + '.webp'))),
];
// 地表包独立校验，旧角色预览包仍可使用。
export const groundFiles = ['grass.webp', 'dirt.webp', 'stone.webp', 'field.webp', 'slabs.webp', 'soles.webp'];

// 职业预览只开放已发布、已核对的十个衍生模型和三个固定的挂载参照。
export const professionModels = [
  ...Array.from({ length: 7 }, (_, i) => 'item_bow_' + (i + 1) + '.glb'),
  'quiver.glb', 'outfits-v2/male_mail.glb', 'outfits-v2/female_mail.glb',
];
export const professionReferences = ['characters-v2/human_male.glb', 'characters-v2/human_female.glb', 'item_shield_1.glb'];
export const professionFiles = [...professionModels, ...professionReferences].map(file => file.split('/').at(-1));
