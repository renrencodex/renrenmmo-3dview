import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { extendRoot } from './material-paths.js';
import { thumbnailModels, thumbnailName } from './thumbnails.js';
import { campParticles, isleModels, referenceModels, referenceName, equipmentFiles, groundFiles, previewFiles } from './preview-files.js';
import { validateEquipment } from './equipment.js';
import { readAudioCatalog } from './audio-preview.js';

export const gameDirectory = path.join(extendRoot, 'game-preview');
export const gameFiles = [...previewFiles, ...groundFiles, ...Object.keys(campParticles), ...equipmentFiles, ...[...referenceModels, ...isleModels].map(referenceName), 'equipment.json'];
export const groups = ['game-preview', 'audio', 'thumbnails'];
export const digest = data => createHash('sha256').update(data).digest('hex');

export function readFile(file, stat = fs.lstatSync(file)) {
  if (!stat.isFile() || !stat.size || fs.realpathSync(file) !== file) throw Error('无效文件或链接 ' + file);
  return fs.readFileSync(file);
}

export function readStore(root) {
  const data = readFile(path.join(fs.realpathSync(root), '.manifest.json'));
  const { version, entries } = JSON.parse(data);
  if (version !== 2 || !entries?.length) throw Error('扩展包需要第二版素材库');
  return { store: { version, sha256: digest(data) }, models: thumbnailModels(entries) };
}

export function readManifest(directory, store) {
  const manifest = JSON.parse(readFile(path.join(directory, 'manifest.json')));
  if (manifest.version !== 1 || !manifest.files || typeof manifest.files !== 'object' || Array.isArray(manifest.files))
    throw Error('扩展包清单无效');
  if (manifest.store?.version !== store.version || manifest.store.sha256 !== store.sha256)
    throw Error('扩展包与原库 .manifest.json 不匹配');
  return manifest;
}

export function checkFormat(name, data) {
  // 旧缓存没有扩展清单。先核对容器声明的长度，防止给拷贝中断的文件生成新摘要。
  if (Object.hasOwn(campParticles,name) && digest(data) !== campParticles[name])
    throw Error('营火贴图不匹配 '+name);
  if (name.endsWith('.webp')) {
    if (data.length <= 20 || data.toString('ascii', 0, 4) !== 'RIFF' || data.readUInt32LE(4) + 8 !== data.length ||
        data.toString('ascii', 8, 12) !== 'WEBP' || !['VP8 ', 'VP8L', 'VP8X'].includes(data.toString('ascii', 12, 16)) ||
        !data.readUInt32LE(16) || data.readUInt32LE(16) + 20 > data.length) throw Error('预览贴图不完整 ' + name);
  }
  if (name.endsWith('.glb')) {
    const end = data.length >= 20 ? 20 + data.readUInt32LE(12) : 0;
    if (end <= 20 || end + 8 >= data.length || data.toString('ascii', 0, 4) !== 'glTF' ||
        data.readUInt32LE(4) !== 2 || data.readUInt32LE(8) !== data.length || data.toString('ascii', 16, 20) !== 'JSON' ||
        data.toString('ascii', end + 4, end + 8) !== 'BIN\0' || end + 8 + data.readUInt32LE(end) !== data.length)
      throw Error('预览模型不完整 ' + name);
  }
  if (name === 'equipment.json') return validateEquipment(JSON.parse(data));
}

const emptyAudio = error => ({ files: new Map(), listing: { tracks: [], error } });

// 清单只提供摘要。文件名分别取自代码白名单、已验证的试听索引和原库模型清单。
export function readExtension(root, { directory = extendRoot, strict = false } = {}) {
  const game = new Map(), thumbnails = new Map();
  const result = { game, thumbnails, audio: emptyAudio('尚未安装音乐与音效试听包') };
  let models, manifest;
  try {
    if (!strict && !fs.existsSync(directory)) return result;
    const base = readStore(root);
    models = base.models;
    manifest = readManifest(directory, base.store);
  } catch (error) {
    if (strict) throw error;
    result.audio = emptyAudio('扩展包不完整或与素材库不匹配');
    return result;
  }
  const expected = new Set();
  function checked(group, name) {
    const key = group + '/' + name;
    const record = manifest.files[key];
    if (!record) throw Error('扩展包清单缺少 ' + key);
    const file = path.join(directory, key);
    const stat = fs.lstatSync(file);
    if (record.bytes !== stat.size) throw Error('扩展包文件大小不符 ' + key);
    const data = readFile(file, stat);
    if (record.sha256 !== digest(data)) throw Error('扩展包文件校验失败 ' + key);
    const equipment = checkFormat(name, data);
    if (equipment) result.equipment = equipment;
    expected.add(key);
    return stat.ctimeMs;
  }

  for (const name of gameFiles) {
    try {
      game.set(name, checked('game-preview', name));
    } catch (error) {
      if (strict) throw error;
    }
  }
  for (const model of models.values()) {
    const name = thumbnailName(model);
    try {
      const ctime = checked('thumbnails', name);
      thumbnails.set(model.output, { path: name, kind: 'image', modelSize: model.size, ctime });
    } catch (error) {
      if (strict) throw error;
    }
  }
  try {
    checked('audio', 'catalog.json');
    const audio = readAudioCatalog(path.join(directory, 'audio'));
    if (audio.listing.error) throw Error(audio.listing.error);
    // readAudioCatalog 已逐条核对实际字节和 SHA-256。
    for (const track of audio.listing.tracks) {
      const key = 'audio/' + track.file;
      const record = manifest.files[key];
      if (record?.sha256 !== track.sha256 || record.bytes !== track.bytes) throw Error('试听清单不匹配 ' + key);
      expected.add(key);
    }
    result.audio = audio;
  } catch (error) {
    if (strict) throw error;
    result.audio = emptyAudio('试听包不完整或校验失败');
  }
  if (strict) {
    const allowed = new Set([...groups, 'manifest.json']);
    for (const name of fs.readdirSync(directory)) if (!allowed.has(name)) throw Error('扩展包多余文件 ' + name);
    for (const group of groups) {
      for (const name of fs.readdirSync(path.join(directory, group))) {
        if (!expected.has(group + '/' + name)) throw Error('扩展包多余文件 ' + group + '/' + name);
      }
    }
    for (const key of Object.keys(manifest.files)) if (!expected.has(key)) throw Error('清单多余文件 ' + key);
  }
  return result;
}
