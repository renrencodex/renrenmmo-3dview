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
