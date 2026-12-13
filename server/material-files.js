import fs from 'node:fs';
import path from 'node:path';

const modelExtensions = new Set(['.gltf', '.glb', '.fbx', '.obj']);
const imageExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const sourceExtensions = new Set(['.blend']);
const dependencyExtensions = new Set(['.bin', '.mtl']);
const documentExtensions = new Set(['.txt', '.md', '.json', '.yaml', '.ini']);

function kindFor(ext) {
  if (modelExtensions.has(ext)) return 'model';
  if (imageExtensions.has(ext)) return 'image';
  if (sourceExtensions.has(ext)) return 'source';
  if (dependencyExtensions.has(ext)) return 'dependency';
  if (documentExtensions.has(ext)) return 'document';
  if (ext === '.zip') return 'archive';
  return 'other';
}

export function walk(dir, results, root = dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(absolute, results, root);
    else if (entry.isFile()) {
      const relative = path.relative(root, absolute).split(path.sep).join('/');
      const ext = path.extname(entry.name).toLowerCase();
      results.push({
        path: relative,
        name: entry.name,
        stem: entry.name.slice(0, entry.name.length - ext.length) || entry.name,
        extension: ext || '(无扩展名)',
        pack: relative.split('/')[0],
        kind: kindFor(ext),
        size: fs.statSync(absolute).size,
      });
    }
  }
}

// FBX and MTL exports often reference a bare filename, while the pack ships
// its textures beside the glTF export or in a separate Textures directory.
export function indexTextures(files, lowerMap) {
  const modelDirs = new Set();
  const directories = new Map();
  const images = new Map();
  const sets = new Map();
  for (const file of files) {
    // Material keys are case-insensitive. If two physical directories would
    // have the same key, keep the original materials instead of mixing sets.
    const dir = path.posix.dirname(file.path);
    const folded = dir.toLowerCase();
    if (!directories.has(folded)) directories.set(folded, dir);
    else if (directories.get(folded) !== dir) directories.set(folded, null);
    if (file.extension === '.fbx' || file.extension === '.obj') {
      modelDirs.add(dir);
    }
    if (file.kind !== 'image') continue;
    const key = file.pack + '/' + file.name.toLowerCase();
    if (!images.has(key)) images.set(key, []);
    images.get(key).push(file);
    // Match only siblings in the same export. A similarly named texture
    // elsewhere in the pack can have a different layout or channel packing.
    const match = file.path.toLowerCase().match(/^(.+)_(basecolor|normal|orm|roughness)\.[^.]+$/);
    if (!match) continue;
    const [, prefix, channel] = match;
    if (!sets.has(prefix)) sets.set(prefix, {});
    const set = sets.get(prefix);
    set[channel] = channel in set ? null : file;
  }

  function findTexture(relative, unique = false) {
    const dir = path.posix.dirname(relative);
    if (!modelDirs.has(dir)) return;
    const key = relative.split('/')[0] + '/' + path.posix.basename(relative).toLowerCase();
    const matches = images.get(key);
    if (!matches) return;
    // Prefer nearby copies, then the glTF version over engine-specific maps.
    let best, score = Infinity;
    for (const image of matches) {
      const distance = path.posix.relative(dir, image.path).split('/').length;
      const rank = 3 * distance + (/\/glTF\//i.test(image.path) ? 0 : /\/glTF /i.test(image.path) ? 1 : 2);
      if (rank < score) {
        best = image;
        score = rank;
      } else if (unique && rank === score) {
        best = undefined;
      }
    }
    return best;
  }

  // Index the URL the legacy loader requests, including virtual FBX/OBJ
  // paths that the preview service resolves to another directory.
  const materialMaps = Object.create(null);
  for (const { basecolor, normal, orm, roughness } of sets.values()) {
    if (!basecolor || !(orm || roughness)) continue;
    if (!directories.get(path.posix.dirname(basecolor.path).toLowerCase())) continue;
    const maps = { normal: normal?.path, orm: orm?.path, roughness: orm ? undefined : roughness.path };
    materialMaps[basecolor.path.toLowerCase()] = maps;
    for (const dir of modelDirs) {
      if (!dir.startsWith(basecolor.pack + '/') || !directories.get(dir.toLowerCase())) continue;
      const alias = dir + '/' + basecolor.name;
      if (!lowerMap.has(alias.toLowerCase()) && findTexture(alias, true) === basecolor) {
        materialMaps[alias.toLowerCase()] = maps;
      }
    }
  }
  return { findTexture, materialMaps };
}
