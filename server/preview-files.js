import { characterIds } from './characters.js';

// 只对外提供游戏发布后的角色材质，不接受清单或请求指定的任意路径。
export const styles = ['Knight', 'Ranger', 'Wizard', 'Peasant'];
export const channels = ['BaseColor', 'Normal', 'ORM'];
export const previewFiles = [
  ...characterIds.flatMap(id => channels.map(channel => 'skin_' + id.toLowerCase() + '_' + channel + '.webp')),
  ...styles.flatMap(style => channels.flatMap(channel => ['T_', 'low_T_'].map(p => p + style + '_' + channel + '.webp'))),
];
