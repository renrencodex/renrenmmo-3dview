import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { differences, candleNormals, verifyCandle } from '../scripts/game-baseline.mjs';
import { gameReference, referenceModels, referenceName } from '../server/preview-files.js';
import { gameDirectory, digest } from '../server/extension.js';
import { decode } from '../scripts/materials/glb.mjs';

const baseline = JSON.parse(fs.readFileSync(new URL('../generated/game-baseline.json', import.meta.url)));

test('基准按相对路径同时发现改动、新增和移除', () => {
  assert.deepEqual(differences({same:'1', a:'2', b:'3'}, {same:'1', a:'4', c:'3'}), ['a','b','c']);
  assert.equal(baseline.version,1);
  for (const sha of Object.values(baseline.models)) assert.match(sha,/^[0-9a-f]{64}$/);
});

test('每个发型只映射到登记的游戏模型，未登记路径不提供成品', () => {
  assert.equal(new Set(referenceModels.map(referenceName)).size, 60);
  assert.equal(gameReference('道具/工具/Axe_Bronze.glb'),'logging_axe.glb');
  for (const name of ['item_wood_log.glb','item_firewood.glb']) assert.ok(referenceModels.includes(name));
  assert.equal(gameReference('道具/工具/Pickaxe_Steel.glb'),'pickaxe_steel.glb');
  for (const [id, source] of Object.entries(baseline.hair)) {
    assert.equal(gameReference(source.source), 'hair_' + id + '.glb');
    assert.ok(baseline.models['hair/' + id + '.glb']);
  }
  assert.equal(gameReference('道具/照明与炉火/CandleStick.glb'), 'item_candle.glb');
  for (const name of ['人物/发型/女/Hair_Unknown.glb','人物/发型/男/../Hair_Bob.glb','其他/CandleStick.glb'])
    assert.equal(gameReference(name),undefined);
});

test('烛台校准仅接受法线差异，坐标和其他数据必须相同', t => {
  const file = gameDirectory + '/item_candle.glb';
  if (!fs.existsSync(file)) return t.skip('未安装新版游戏成品');
  const bytes = fs.readFileSync(file);
  assert.equal(digest(bytes),baseline.models['item_candle.glb']);
  const raw = Buffer.from(bytes);
  const {json,bin} = decode(raw);
  const attr = json.meshes[0].primitives[0].attributes;
  const offset = name => {
    const accessor = json.accessors[attr[name]];
    return (json.bufferViews[accessor.bufferView].byteOffset || 0) + (accessor.byteOffset || 0);
  };
  bin[offset('NORMAL')] ^= 1;
  assert.deepEqual(candleNormals(raw,bytes).normals.map(r=>r[0]),[0]);
  bin[offset('POSITION')] ^= 1;
  assert.throws(()=>candleNormals(raw,bytes),/法线以外/);
});

test('烛台按独立重建的参照复核，默认检查也会恢复差异，拒绝用成品副本登记', () => {
  // 只构造一条法线的最小 GLB，不依赖本机预览扩展包。
  const json = {
    asset:{version:'2.0'}, buffers:[{byteLength:6}], bufferViews:[{buffer:0,byteOffset:0,byteLength:6}],
    meshes:[{primitives:[{attributes:{NORMAL:0}}]}],
    accessors:[{bufferView:0,componentType:5122,count:1,normalized:true,type:'VEC3'}],
  };
  const text = JSON.stringify(json);
  const size = Math.ceil(text.length / 4) * 4;
  const raw = Buffer.alloc(28 + size + 8);
  raw.write('glTF');
  raw.writeUInt32LE(2,4);
  raw.writeUInt32LE(raw.length,8);
  raw.writeUInt32LE(size,12);
  raw.write('JSON',16);
  raw.write(text.padEnd(size),20);
  raw.writeUInt32LE(8,20+size);
  raw.write('BIN\0',24+size);
  raw.writeInt16LE(32767,28+size);
  const published = Buffer.from(raw);
  published.writeInt16LE(1,30+size);
  const expected = {before:digest(raw),normals:[[0,32767,1,0]]};
  assert.deepEqual(verifyCandle(raw,published),expected);
  assert.deepEqual(verifyCandle(raw,published,Buffer.from(raw)),expected);
  assert.throws(() => verifyCandle(raw,published,Buffer.from(published)),/独立重建/);
  assert.deepEqual(verifyCandle(raw,raw,Buffer.from(raw)).normals,[]);
});
