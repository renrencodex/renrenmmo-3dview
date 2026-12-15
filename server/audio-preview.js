import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const listen = fileURLToPath(new URL('../.material-work/audio/listen', import.meta.url));

function validTrack(track) {
  const { id, file, title, category, scene, gameRef, source, credit, sampleRate, channels, frames, variants, peaks } = track;
  if (![id, file, title, category, scene, gameRef, source].every(s => typeof s === 'string' && s.length) ||
      typeof credit !== 'string' || !/^[a-z][a-zA-Z0-9]*$/.test(id) ||
      (file !== id + '.mp3' && file !== id + '.wav') ||
      !Number.isSafeInteger(frames) || frames <= 0 || !Number.isSafeInteger(sampleRate) || sampleRate <= 0 ||
      ![1, 2].includes(channels) || !Array.isArray(peaks) || peaks.length !== 240 ||
      !peaks.every(p => Number.isInteger(p) && p >= 0 && p <= 255) || !Array.isArray(variants)) return false;
  let end = 0;
  for (const part of variants) {
    if (!Number.isSafeInteger(part.start) || !Number.isSafeInteger(part.frames) ||
        part.start < end || part.frames <= 0 || part.start + part.frames > frames) return false;
    end = part.start + part.frames;
  }
  return !variants.length || end === frames;
}

// 只读取导出清单。试听目录可能留有停用的旧音效、离线页面和其他制作文件。
export function readAudioCatalog(directory = listen) {
  const empty = error => ({ files: new Map(), listing: { tracks: [], error } });
  try {
    const manifest = path.join(directory, 'catalog.json');
    if (!fs.existsSync(manifest)) return empty('尚未安装音乐与音效试听包');
    if (fs.realpathSync(manifest) !== manifest || !fs.statSync(manifest).isFile()) throw Error();
    const { version, tracks } = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    if (version !== 1 || !Array.isArray(tracks) || !tracks.length) throw Error();
    const ids = new Set();
    const files = new Map();
    for (const track of tracks) {
      if (!validTrack(track) || ids.has(track.id)) throw Error();
      const file = path.join(directory, track.file);
      const stat = fs.lstatSync(file);
      if (!stat.isFile() || fs.realpathSync(file) !== file || stat.size !== track.bytes || !stat.size ||
          createHash('sha256').update(fs.readFileSync(file)).digest('hex') !== track.sha256) throw Error();
      // 兼容旧试听清单，原创说明曾写在第三方采样字段里。
      if (track.id === 'bowString' && track.credit === '原创合成') {
        track.source = '人人大陆 · 原创合成';
        track.credit = '';
      }
      ids.add(track.id);
      files.set('@audio/' + track.file, { path: track.file, directory, kind: 'audio', ctime: stat.ctimeMs });
    }
    return { files, listing: { tracks } };
  } catch {
    // 音频是可选包，发布中断或文件不匹配不能阻止 3D 图鉴启动。
    return empty('试听包不完整或校验失败');
  }
}
