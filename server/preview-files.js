import { mining } from '../scripts/mining.mjs';
import { characterIds } from './characters.js';
import { armorIcons, armorModels } from './armor-files.js';

// 只对外提供游戏发布后的材质，不接受清单或请求指定的任意路径。
export const styles = ['Knight', 'Ranger', 'Wizard', 'Peasant'];
export const channels = ['BaseColor', 'Normal', 'ORM'];
export const previewFiles = [
  ...characterIds.flatMap(id => channels.map(channel => 'skin_' + id.toLowerCase() + '_' + channel + '.webp')),
  ...styles.flatMap(style => channels.flatMap(channel => ['T_', 'low_T_'].map(p => p + style + '_' + channel + '.webp'))),
];
// 地表包独立校验，旧角色预览包仍可使用。
export const isleModels = ['nature/rocks.glb', 'nature/plants.glb', 'props/camp.glb', 'nature/trees.glb', 'props/core.glb',
  'village/exteriors.glb', 'props/smith.glb', 'props/market.glb'];
// 游戏 tools/models/build-effects.mjs 处理后的 Kenney CC0 粒子。固定文件名和摘要。
export const campParticles = {
  'flame_01.png':'9ee8fec6d79ed3cda4184cddfa774d9358cb68b474f5a92305b7cf999ef1c374',
  'spark_04.png':'f7d2402411eeff697938f2395bb2a710abcd55f5c6752f2466157fa29b957d3a',
};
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
  ...armorModels,
  ...professionModels,
  'outfits-v2/wolf_guard.glb',
  ...characterIds.map(id => {
    const [type, sex] = id.toLowerCase().split('_');
    return 'characters-v2/human_' + sex + (type === 'superhero' ? '' : '_' + type) + '.glb';
  }),
  ...['male','female'].flatMap(sex => ['knight','ranger','wizard'].map(style => 'outfits-v2/' + sex + '_' + style + '.glb')),
  ...tiers(['item_blade','item_axe','item_hammer','item_pistol','item_mage_staff'], '.glb'),
  ...tiers(['item_shield'], '.glb', 5), 'item_sword.glb', 'item_refined_iron.glb',
];
export const equipmentIcons = [
  ...armorIcons,
  ...tiers(['mail','plate','cloth','leather'].flatMap(m => [m + '_shoulders',m + '_belt']), '.webp', 2),
  ...['head','chest','hands','legs','feet','shoulders','belt'].map(slot => 'wolf_guard_' + slot + '.webp'),
  ...tiers(['pistol','mage_staff','bow'], '.webp'),
  ...tiers(['mail_head','mail_chest','mail_hands','mail_legs','mail_feet'], '.webp', 2),
  'quaternius-outfits-v2.webp', 'quaternius-weapons.webp', 'sword.webp', 'advanced-items.webp',
];
export const equipmentFiles = [...equipmentModels.map(file => file.split('/').at(-1)), ...equipmentIcons];

// 只接受游戏已使用的静态发型与烛台。扩展清单和游戏目录均不能扩大这份名单。
const hairFamilies = [
  'balding','beard','bob','buns','buzzed','buzzed-female','dreads','long','long-dreads','mohawk',
  'moustache','mutton-chops','ponytail','ponytail-2','simple-parted','slick-back',
];
export const referenceModels = [
  ...hairFamilies.flatMap(id => ['hair/' + id + '.glb', 'hair/' + id + '-teen.glb']),
  'item_candle.glb', ...mining.map(x => x.output),
];
export const referenceName = file => file.replace('/', '_');
export function gameReference(source) {
  if (source === '道具/照明与炉火/CandleStick.glb') return 'item_candle.glb';
  const variant = mining.find(x => x.source === source);
  if (variant) return variant.output;
  const name = source.match(/^人物\/发型\/[男女]\/Hair_(\w+)\.glb$/)?.[1];
  if (!name) return;
  const file = 'hair/' + name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replaceAll('_','-').toLowerCase() + '.glb';
  if (referenceModels.includes(file)) return referenceName(file);
}
