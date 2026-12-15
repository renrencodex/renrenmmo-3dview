import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const thumbnailDir = fileURLToPath(new URL('../.material-work/thumbnails', import.meta.url));

export function thumbnailName(root, file) {
  const stat = fs.statSync(path.join(root, file.path));
  return createHash('sha256').update(JSON.stringify([1, root, file.path, stat.size, stat.mtimeMs])).digest('hex') + '.webp';
}

export function indexThumbnails(root, files) {
  const thumbnails = new Map();
  if (!fs.existsSync(thumbnailDir) || fs.realpathSync(thumbnailDir) !== thumbnailDir) return thumbnails;
  for (const file of files) {
    if (file.extension !== '.glb') continue;
    const name = thumbnailName(root, file);
    const stat = fs.lstatSync(path.join(thumbnailDir, name), { throwIfNoEntry: false });
    if (!stat?.isFile() || !stat.size) continue;
    file.thumbnail = '@thumb/' + name;
    thumbnails.set(file.thumbnail, { path: name, kind: 'image', ctime: stat.ctimeMs });
  }
  return thumbnails;
}
