import path from 'node:path';
import { createHash } from 'node:crypto';
import { extendRoot } from './material-paths.js';

export const thumbnailDir = path.join(extendRoot, 'thumbnails');

// 原库清单中的相对路径使用 /，复制、解压和切换 MATERIAL_ROOT 都不会改变键。
export function thumbnailName({ output, sha256 }) {
  return createHash('sha256').update(JSON.stringify([2, output, sha256])).digest('hex') + '.webp';
}

export function thumbnailModels(entries) {
  const models = new Map();
  for (const entry of entries) {
    const { output, size, sha256, duplicate } = entry;
    if (duplicate || !output.endsWith('.glb') || output.startsWith('动作/') || size > 64 * 1024 * 1024) continue;
    if (!/^[a-f0-9]{64}$/.test(sha256) || models.has(output)) throw Error('原库模型清单无效 ' + output);
    models.set(output, entry);
  }
  return models;
}

export function indexThumbnails(files, images) {
  const thumbnails = new Map();
  for (const file of files) {
    const image = images.get(file.path);
    if (!image || image.modelSize !== file.size) continue;
    file.thumbnail = '@thumb/' + image.path;
    thumbnails.set(file.thumbnail, image);
  }
  return thumbnails;
}
