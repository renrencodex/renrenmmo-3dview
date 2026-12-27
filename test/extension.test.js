import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import foley from '../scripts/audio/foley.json' with { type: 'json' };
import { checkFormat, digest, readExtension, readStore } from '../server/extension.js';
import { groundFiles } from '../server/preview-files.js';
import { indexThumbnails, thumbnailName, thumbnailModels } from '../server/thumbnails.js';
import { audioNames } from '../scripts/extension-output.mjs';

const model = { output: '人物/示例.glb', size: 4, sha256: digest('glTF') };
const webp = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64');
const thumb = thumbnailName(model);

function fixture(t) {
  const temp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-extend-')));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const root = path.join(temp, 'store');
  const directory = path.join(temp, 'material-store-extend');
  fs.mkdirSync(path.join(root, '人物'), { recursive: true });
  fs.writeFileSync(path.join(root, model.output), 'glTF');
  fs.writeFileSync(path.join(root, '.manifest.json'), JSON.stringify({ version: 2, entries: [model] }));
  const manifest = { version: 1, store: readStore(root).store, files: {} };
  function add(name, data) {
    const file = path.join(directory, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
    manifest.files[name] = { sha256: digest(data), bytes: Buffer.byteLength(data) };
  }
  const save = () => fs.writeFileSync(path.join(directory, 'manifest.json'), JSON.stringify(manifest));
  for (const file of groundFiles) add('game-preview/' + file, webp);
  add('thumbnails/' + thumb, webp);
  add('audio/test.wav', 'RIFF');
  const track = { id: 'test', file: 'test.wav', title: '声音', category: '试听', scene: '试听',
    gameRef: 'test', source: '测试', credit: '', frames: 1, sampleRate: 48000, channels: 1,
    variants: [], peaks: Array(240).fill(0), ...manifest.files['audio/test.wav'] };
  add('audio/catalog.json', JSON.stringify({ version: 1, tracks: [track] }));
  save();
  return { root, directory, add, save, manifest, read: () => readExtension(root, { directory }) };
}

test('缩略图按原库相对路径和摘要匹配，不受解压位置、时间和源文件名影响', t => {
  const { root, directory } = fixture(t);
  const moved = root + '-moved';
  fs.renameSync(root, moved);
  fs.utimesSync(path.join(moved, model.output), 1, 2);
  const { thumbnails } = readExtension(moved, { directory });
  const file = { path: model.output, size: model.size };
  assert.equal(indexThumbnails([file], thumbnails).size, 1);
  assert.equal(file.thumbnail, '@thumb/' + thumb);
  assert.equal(indexThumbnails([{ path: file.path, size: 5 }], thumbnails).size, 0);
  assert.notEqual(thumb, thumbnailName({ ...model, output: '其他.glb' }));
  assert.notEqual(thumb, thumbnailName({ ...model, sha256: digest('abcd') }));
  assert.equal(thumbnailModels([model, { ...model, duplicate: true }, { ...model, output: '动作/a.glb' },
    { ...model, output: '场景.glb', size: 64 * 1024 * 1024 + 1 }]).size, 1);
});

test('扩展缺包、清单损坏或原库版本不符时停用扩展，严格校验报告错误', t => {
  const { root, directory, read, save } = fixture(t);
  const index = path.join(directory, 'manifest.json');
  const verify = () => readExtension(root, { directory, strict: true });
  fs.unlinkSync(index);
  assert.equal(read().game.size, 0);
  assert.throws(verify, /manifest.json/);
  fs.writeFileSync(index, '{');
  assert.equal(read().audio.files.size, 0);
  assert.throws(verify, SyntaxError);
  save();
  fs.appendFileSync(path.join(root, '.manifest.json'), '\n');
  assert.equal(read().thumbnails.size, 0);
  assert.throws(verify, /不匹配/);
  fs.renameSync(directory, directory + '-backup');
  assert.match(read().audio.listing.error, /尚未安装/);
});

test('扩展分组独立校验，不根据清单新增访问路径，也不跟随链接', t => {
  const { directory, manifest, add, read, save } = fixture(t);
  add('game-preview/unknown.webp', webp);
  add('game-preview/equipment.json', '{}');
  manifest.files['../outside'] = manifest.files['game-preview/unknown.webp'];
  save();
  const good = read();
  assert.deepEqual([...good.game.keys()], groundFiles);
  assert.equal(good.equipment, undefined);
  assert.equal(good.audio.files.size, 1);
  assert.throws(() => audioNames(good.audio), /缺少游戏合成声.*--game/);
  assert.equal(good.thumbnails.size, 1);
  const corrupt = Buffer.from(webp);
  corrupt[corrupt.length - 1] ^= 1;
  fs.writeFileSync(path.join(directory, 'game-preview', groundFiles[0]), corrupt);
  assert.equal(read().game.size, groundFiles.length - 1);
  const image = path.join(directory, 'thumbnails', thumb);
  fs.unlinkSync(image);
  fs.symlinkSync(path.join(directory, 'game-preview/unknown.webp'), image);
  assert.equal(read().thumbnails.size, 0);
  assert.equal(read().audio.files.size, 1);
  fs.writeFileSync(path.join(directory, 'audio/test.wav'), 'bad!');
  assert.equal(read().audio.files.size, 0);
  assert.ok(read().game.has(groundFiles[1]));
});

test('旧版导入拒绝只剩文件头或缺少数据块的贴图和模型', () => {
  const glb = Buffer.from('glTF\x02\0\0\0\x24\0\0\0\x04\0\0\0JSON{}  \x04\0\0\0BIN\0abcd', 'latin1');
  for (const [name, bytes] of [['test.glb', glb], ['test.webp', webp]]) {
    checkFormat(name, bytes);
    assert.throws(() => checkFormat(name, bytes.subarray(0, 12)), /不完整/);
    assert.throws(() => checkFormat(name, bytes.subarray(0, -1)), /不完整/);
  }
  glb.writeUInt32LE(8, 24);
  assert.throws(() => checkFormat('test.glb', glb), /不完整/);
});

test('完整试听包必须包括原声、游戏合成声和短音，不能仅凭曲目数量发布', () => {
  const tracks = Object.keys(foley.layers).map(id => ({ file: id + '.wav' }));
  tracks.push({ file: 'unused.mp3' });
  assert.throws(() => audioNames({ listing: { tracks } }), /title\.mp3.*run\.wav/);
});

test('打包与更新串行执行，切换清单失败时恢复原目录并释放锁', async t => {
  const { root, directory, read } = fixture(t);
  const project = path.dirname(directory);
  // 生成器固定以项目根目录为输出位置，隔离到临时项目中运行。
  for (const file of ['package.json', 'server', 'scripts/extension-output.mjs', 'scripts/mining.mjs',
    'scripts/audio/foley.json', 'scripts/materials/catalog.mjs', 'generated/armor-v1.json', 'scripts/outfit-catalog.json']) {
    fs.cpSync(file, path.join(project, file), { recursive: true });
  }
  fs.symlinkSync(path.resolve('node_modules'), path.join(project, 'node_modules'), 'junction');
  const previous = process.env.MATERIAL_ROOT;
  process.env.MATERIAL_ROOT = root;
  let output;
  try {
    output = await import(pathToFileURL(path.join(project, 'scripts/extension-output.mjs')));
  } finally {
    if (previous === undefined) delete process.env.MATERIAL_ROOT;
    else process.env.MATERIAL_ROOT = previous;
  }
  const index = path.join(directory, 'manifest.json');
  const file = path.join(directory, 'thumbnails', thumb);
  const original = fs.readFileSync(index);
  const next = Buffer.from(webp);
  next[next.length - 1] ^= 1;
  const update = () => output.publishGroup('thumbnails', new Map([[thumb, next]]));
  const rename = fs.renameSync;
  const failure = t.mock.method(fs, 'renameSync', (from, to) => {
    if (to === index) throw Error('清单写入失败');
    return rename(from, to);
  });
  await assert.rejects(update(), /清单写入失败/);
  failure.mock.restore();
  assert.deepEqual(fs.readFileSync(file), webp);
  assert.deepEqual(fs.readFileSync(index), original);
  const packing = output.withExtensionLock(async () => {
    await delay(20);
    assert.deepEqual(fs.readFileSync(index), original);
  });
  await Promise.all([packing, update()]);
  assert.deepEqual(fs.readFileSync(file), next);
  assert.equal(read().thumbnails.size, 1);
  assert.equal(read().game.size, groundFiles.length);
  assert.equal(read().audio.files.size, 1);
  assert.deepEqual(fs.readdirSync(path.join(project, '.material-work')), []);
});
