import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { extendRoot } from '../server/material-paths.js';
import { checkFormat, digest, gameFiles, groups, readManifest, readStore } from '../server/extension.js';
import { thumbnailName } from '../server/thumbnails.js';
import { readAudioCatalog } from '../server/audio-preview.js';
import foley from './audio/foley.json' with { type: 'json' };
import { checkSeparateOutput, source, work } from './materials/catalog.mjs';

// 完整试听至少要包含当前版本的曲目。校验机无需制作缓存或游戏的 cues.json。
const requiredAudio = [
  ...[
    'title', 'stonewatch', 'tidebound', 'valley', 'ruins', 'dragon', 'pursuit', 'fury',
    'birds', 'wind', 'forest', 'night', 'river', 'fire', 'waste', 'rift', 'effects', 'falls', 'fallsCompare',
  ].map(id => id + '.mp3'),
  ...[
    'levelUp', 'chapter', 'legendary', 'discover', 'fallen', 'victory', 'run',
    'wound', 'gunshot', 'spellCast', 'spellImpact',
    ...['Grass', 'Dirt', 'Wet', 'Wood', 'Stone'].flatMap(ground => ['step' + ground, 'bare' + ground]),
    'anvil', 'pickup', 'equip', 'unequip', 'trade', 'click', 'chestUnlock', 'chestOpen', 'reloadStart',
    'reloadEnd', 'jump', 'roll', 'forgeHold', 'forgeDown', 'land', 'drink', 'forge', 'rare', 'rune', 'charge',
    'respawn', 'shield', 'guard', 'crit', 'shieldBreak', 'absorb', 'fireCast', 'fireHit', 'iceCast', 'iceHit',
    'channel', 'burst', 'burstHit', 'charged', 'heavy', 'block', 'taunt', 'battleFury', 'breath', 'slam', 'roar',
    ...['wolf', 'slime', 'mushroom', 'bull', 'ghost', 'skullGhost', 'demon', 'otherPlayer', 'ancientDragon']
      .map(actor => actor + 'Death'),
  ].map(id => id + '.wav'),
];

export function audioNames({ listing }) {
  if (listing.error) throw Error(listing.error + '，请运行 scripts/audio/preview.py --game /游戏仓库绝对路径');
  const files = new Set(listing.tracks.map(track => track.file));
  // 不带 --game 的离线导出缺少游戏合成声，不能覆盖完整的线上试听包。
  const synth = Object.keys(foley.layers).filter(id => !files.has(id + '.wav'));
  if (synth.length) throw Error('试听缺少游戏合成声 ' + synth.join(', ') + '，请用 --game 重新导出');
  const missing = requiredAudio.filter(name => !files.has(name));
  if (missing.length) throw Error('试听清单缺少 ' + missing.join(', '));
  return ['catalog.json', ...files];
}

// 各生成器可以并行制作。读改写总清单和打包共用一把锁，避免覆盖其他进程刚更新的分组。
export async function withExtensionLock(operation) {
  checkSeparateOutput(extendRoot);
  checkSeparateOutput(work);
  fs.mkdirSync(work, { recursive: true });
  const lock = path.join(work, 'extend.lock');
  const deadline = Date.now() + 30000;
  for (;;) {
    try {
      fs.writeFileSync(lock, String(process.pid), { flag: 'wx' });
      break;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      if (Date.now() >= deadline) throw Error('等待扩展包更新超时，请核对进程记录 ' + lock);
      await delay(50);
    }
  }
  try {
    return await operation();
  } finally {
    fs.unlinkSync(lock);
  }
}

export function publishGroup(group, files, { onlyMissing = false } = {}) {
  if (!groups.includes(group)) throw Error('未知扩展目录 ' + group);
  const target = path.join(extendRoot, group);
  return withExtensionLock(() => {
    if (onlyMissing && fs.existsSync(target)) return false;
    installGroup(group, target, files);
    return true;
  });
}

// 在工作区写完整的一组再切换目录。保留其他组的摘要，避免掩盖文件损坏。
function installGroup(group, target, files) {
  const { store, models } = readStore(source);
  const index = path.join(extendRoot, 'manifest.json');
  const manifest = fs.existsSync(index) ? readManifest(extendRoot, store) : { version: 1, store, files: {} };
  const previous = fs.lstatSync(target, { throwIfNoEntry: false });
  if (previous) {
    if (!previous.isDirectory()) throw Error('无效扩展目录 ' + target);
    for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
      if (!entry.isFile() || !Object.hasOwn(manifest.files, group + '/' + entry.name))
        throw Error('拒绝覆盖未管理的文件或链接 ' + entry.name);
    }
  }
  const records = Object.entries(manifest.files).filter(([key]) => !key.startsWith(group + '/'));
  fs.mkdirSync(extendRoot, { recursive: true });
  const temp = fs.mkdtempSync(path.join(work, 'extend-'));
  const next = path.join(temp, group);
  const old = path.join(temp, 'previous');
  const stagedIndex = path.join(temp, 'manifest.json');
  try {
    fs.mkdirSync(next);
    for (const [name, data] of files) {
      if (!/^[a-zA-Z0-9_-]+\.(?:json|glb|webp|mp3|wav)$/.test(name) &&
          !(group==='game-preview' && name.endsWith('.png') && gameFiles.includes(name))) throw Error('无效扩展文件名 ' + name);
      checkFormat(name, data);
      fs.writeFileSync(path.join(next, name), data, { flag: 'wx' });
      records.push([group + '/' + name, { bytes: data.length, sha256: digest(data) }]);
    }
    const expected = group === 'audio' ? audioNames(readAudioCatalog(next)) : group === 'game-preview' ? gameFiles :
      [...models.values()].map(thumbnailName);
    if (expected.length !== files.size || !expected.every(name => files.has(name))) throw Error('扩展文件不完整 ' + group);
    records.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
    manifest.files = Object.fromEntries(records);
    fs.writeFileSync(stagedIndex, JSON.stringify(manifest, null, 2) + '\n');
    if (previous) fs.renameSync(target, old);
    try {
      fs.renameSync(next, target);
      fs.renameSync(stagedIndex, index);
    } catch (error) {
      if (fs.existsSync(target)) fs.renameSync(target, next);
      if (previous) fs.renameSync(old, target);
      throw error;
    }
    if (previous) fs.rmSync(old, { recursive: true });
  } finally {
    // 回滚也失败时留存上一版。
    if (!fs.existsSync(old)) fs.rmSync(temp, { recursive: true });
  }
}
