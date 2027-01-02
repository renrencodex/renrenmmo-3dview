import fs from 'node:fs';
import path from 'node:path';
import { checkFormat, digest, readFile } from './extension.js';
import { liteRoot, readModelJSON } from './material-paths.js';

export const liteVersion = 1;
export const sizes = [1024, 512];
export const motionLibrary = '动作/UAL1.glb';
export const modelName = entry => digest(JSON.stringify([liteVersion, entry.output, entry.sha256])) + '.glb';
export const motionName = (entry,clip) => digest(JSON.stringify([liteVersion, entry.output, entry.sha256, clip])) + '.glb';
export const imageURI = (output, hash) => '../'.repeat(output.split('/').length - 1) + '%40lite/' + hash + '.webp';

export function liteSource(root) {
  const data = readFile(path.join(fs.realpathSync(root), '.manifest.json'));
  const { version, entries } = JSON.parse(data);
  if (version !== 2) throw Error('快速预览需要第二版素材库');
  const models = new Map();
  for (const entry of entries) {
    if (entry.duplicate || !entry.output.endsWith('.glb')) continue;
    if (models.has(entry.output) || !/^[a-f0-9]{64}$/.test(entry.sha256)) throw Error('原库模型清单无效');
    models.set(entry.output, entry);
  }
  return { store: digest(data), models };
}

// 只从原库已有的模型和轻量 GLB 内的固定格式引用推导允许的文件名。
// 清单只校验内容，不指定磁盘路径。损坏的单个模型回退到原来的共享预览。
export function indexLite(root, fileMap, { directory = liteRoot, strict = false } = {}) {
  const models = new Map(), textures = new Map(), clips = new Map(), verified = new Map();
  const empty = { models, textures, clips, compressed: () => null };
  let source, records;
  try {
    if (!strict && !fs.existsSync(directory)) return empty;
    source = liteSource(root);
    const manifest = JSON.parse(readFile(path.join(directory, 'manifest.json')));
    if (manifest.version !== liteVersion || manifest.store !== source.store || !manifest.files)
      throw Error('快速预览包与原库不匹配');
    records = manifest.files;
  } catch (error) {
    if (strict) throw error;
    return empty;
  }

  function checked(name, inspect) {
    if (verified.has(name)) return verified.get(name);
    const absolute = path.join(directory, name);
    const stat = fs.lstatSync(absolute);
    const record = records[name];
    if (record?.bytes !== stat.size) throw Error('快速预览文件大小不符 ' + name);
    const data = readFile(absolute, stat);
    if (digest(data) !== record.sha256) throw Error('快速预览文件校验失败 ' + name);
    checkFormat(name, data);
    inspect?.(data);
    const file = { path: name, ctime: stat.ctimeMs };
    verified.set(name, file);
    return file;
  }

  for (const [output, entry] of source.models) {
    const original = fileMap.get(output);
    try {
      if (original?.size !== entry.size || original.extension !== '.glb') throw Error('原库模型不匹配 ' + output);
      const name = modelName(entry);
      const images = new Map();
      // 无图片的动作、武器等直接读原件，只制作无损传输副本。
      const model = entry.stats?.images ? checked(name, data => {
        const json = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)));
        if (json.buffers?.length !== 1 || json.buffers[0].uri || json.images?.length !== entry.stats.images)
          throw Error('快速预览模型结构有误 ' + output);
        for (const image of json.images) {
          const hash = /([a-f0-9]{64})\.webp$/.exec(image.uri)?.[1];
          const [offset, length] = image.extras?.atlasRange || [];
          if (!hash || image.uri !== imageURI(output,hash) || !Number.isSafeInteger(offset) ||
              !Number.isSafeInteger(length) || offset < 28 || length < 1 || offset + length > entry.size)
            throw Error('快速预览引用无效 ' + output);
          const variants = new Map(sizes.map(size => [size, checked(hash + '.' + size + '.webp')]));
          images.set('@lite/' + hash + '.webp', variants);
        }
      }) : null;
      const br = checked(name + '.br');
      models.set(output, { model, br });
      for (const [key, variants] of images) textures.set(key, variants);
    } catch (error) {
      if (strict) throw error;
    }
  }
  // 片段名来自原库，整组有效才启用。缺包仍可加载完整动作库。
  if (models.has(motionLibrary)) {
    try {
      const library = readModelJSON(path.join(root,motionLibrary));
      for (const clip of library.animations) {
        const name = motionName(source.models.get(motionLibrary),clip.name);
        clips.set(clip.name,{ model:checked(name), br:checked(name+'.br') });
      }
    } catch (error) {
      if (strict) throw error;
      clips.clear();
    }
  }
  // 动作及游戏成品先通过原有白名单，再按其实际内容匹配压缩副本。
  const matches = new Map();
  function compressed(absolute, stat) {
    const hit = matches.get(absolute);
    if (hit?.ctime === stat.ctimeMs) return hit.file;
    const name = digest(readFile(absolute, stat)) + '.glb.br';
    let file = null;
    try {
      if (records[name]) file = checked(name);
    } catch (error) {
      if (strict) throw error;
    }
    matches.set(absolute, { ctime: stat.ctimeMs, file });
    return file;
  }
  return { models, textures, clips, compressed };
}

export function acceptsBrotli(header = '') {
  return header.split(',').some(item => {
    const match = /^\s*br\s*(?:;\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?))?\s*$/i.exec(item);
    return match && (match[1] === undefined || Number(match[1]) > 0);
  });
}
