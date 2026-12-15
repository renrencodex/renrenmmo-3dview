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

// 旧版职业包的十个衍生模型和三个固定挂载参照仍保留独立白名单。
export const professionModels = [
  ...Array.from({ length: 7 }, (_, i) => 'item_bow_' + (i + 1) + '.glb'),
  'quiver.glb', 'outfits-v2/male_mail.glb', 'outfits-v2/female_mail.glb',
];
export const professionReferences = ['characters-v2/human_male.glb', 'characters-v2/human_female.glb', 'item_shield_1.glb'];
export const professionFiles = [...professionModels, ...professionReferences].map(file => file.split('/').at(-1));

// 文件名由图鉴固定。游戏清单只能提供这些文件的摘要和装配关系。
const tiers = (prefixes, ext, count = 7) => prefixes.flatMap(prefix =>
  Array.from({ length:count }, (_, i) => prefix + '_' + (i + 1) + ext));
export const equipmentModels = [
  ...professionModels,
  ...characterIds.map(id => {
    const [type, sex] = id.toLowerCase().split('_');
    return 'characters-v2/human_' + sex + (type === 'superhero' ? '' : '_' + type) + '.glb';
  }),
  ...['male','female'].flatMap(sex => ['knight','ranger','wizard'].map(style => 'outfits-v2/' + sex + '_' + style + '.glb')),
  ...tiers(['item_blade','item_axe','item_hammer','item_pistol','item_mage_staff'], '.glb'),
  ...tiers(['item_shield'], '.glb', 5), 'item_sword.glb',
];
export const equipmentIcons = [
  ...tiers(['pistol','mage_staff','bow'], '.webp'),
  ...tiers(['mail_head','mail_chest','mail_hands','mail_legs','mail_feet'], '.webp', 2),
  'quaternius-outfits-v2.webp', 'quaternius-weapons.webp', 'sword.webp',
];
export const equipmentFiles = [...equipmentModels.map(file => file.split('/').at(-1)), ...equipmentIcons];
