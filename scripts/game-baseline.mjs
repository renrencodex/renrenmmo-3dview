// 只有显式建立基准时才读取游戏成品作为标准。普通重建及 --check 均不更新基准。
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { digest, readFile } from '../server/extension.js';
import { decode } from './materials/glb.mjs';
import { getMaterialRoot } from '../server/material-paths.js';

const output = fileURLToPath(new URL('../generated/game-baseline.json', import.meta.url));
const sha = file => digest(readFile(file));

// 兼容文件也锁定摘要，但不把它们算入按现行配方重建的模型。
function compatibility(file) {
  return /^human_(male|female)(_regular|_teen)?\.glb$|^outfits\/(male|female)_(peasant|ranger)\.glb$/.test(file);
}

export function gameModels(game) {
  const dir = path.join(game, 'packages/client/public/models');
  const models = {}, legacy = {};
  for (const file of fs.readdirSync(dir, { recursive:true }).map(f => f.split(path.sep).join('/')).sort()) {
    if (!file.endsWith('.glb')) continue;
    const target = compatibility(file) ? legacy : models;
    target[file] = sha(path.join(dir, file));
  }
  const readManifest = file => readFile(file).toString('utf8').replaceAll('\r\n','\n');
  const manifest = readManifest(path.join(game, 'packages/client/combat-manifest.json'));
  const local = path.join(game, 'local-assets/combat');
  if (manifest !== readManifest(path.join(local, 'manifest.json'))) throw Error('持械动作清单不一致');
  for (const asset of JSON.parse(manifest).assets) {
    if (!/^(staff|two-hand)\/[a-z_]+\.glb$/.test(asset.file) || !/^(Staff|TwoHandAxe)\/[A-Za-z_]+$/.test(asset.source))
      throw Error('持械动作路径不合法');
    if (sha(fileURLToPath(new URL('../generated/animations/' + asset.source + '.glb',import.meta.url))) !== asset.sourceSha256 ||
        sha(path.join(local, asset.file)) !== asset.sha256) throw Error('持械动作不匹配 ' + asset.file);
    models['combat/' + asset.file] = asset.sha256;
  }
  return { models, legacy };
}

export function differences(expected, actual) {
  return [...new Set([...Object.keys(expected), ...Object.keys(actual)])]
    .filter(file => expected[file] !== actual[file]).sort();
}

// 只提取转换过的 GLB 中确有差异的法线。拓扑、纹理或其他通道不同均不能用此步骤校准。
export function candleNormals(raw, published) {
  const a = decode(raw), b = decode(published);
  if (!isDeepStrictEqual(a.json, b.json)) throw Error('烛台结构不一致');
  const json = a.json;
  const accessor = json.accessors[json.meshes[0].primitives[0].attributes.NORMAL];
  const view = json.bufferViews[accessor.bufferView];
  if (accessor.type !== 'VEC3' || accessor.componentType !== 5122 || !accessor.normalized)
    throw Error('烛台法线格式错误');
  const copy = Buffer.from(a.bin), normals = [];
  for (let i = 0; i < accessor.count; i++) {
    const offset = (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 6);
    if (copy.subarray(offset,offset+6).equals(b.bin.subarray(offset,offset+6))) continue;
    normals.push([i, ...[0,2,4].map(k => b.bin.readInt16LE(offset+k))]);
    b.bin.copy(copy,offset,offset,offset+6);
  }
  if (!copy.equals(b.bin)) throw Error('烛台存在法线以外的差异');
  return { before:digest(raw), normals };
}

// 登记和日常检查都从当前只读库重建参照。命令行文件仅可用于交叉核对。
export function verifyCandle(reference, published, candidate) {
  if (candidate && !reference.equals(candidate))
    throw Error('烛台参照与独立重建结果不一致，请用 --candle-reference 重新导出');
  return candleNormals(reference, published);
}

function rebuildCandle(game, root, candidate) {
  const published = path.join(game, 'packages/client/public/models/item_candle.glb');
  const supplied = candidate && fs.realpathSync(candidate);
  if (supplied && fs.realpathSync(published) === supplied)
    throw Error('不能用游戏成品作为烛台参照');
  const tests = path.join(game, 'test');
  fs.mkdirSync(tests, { recursive:true });
  const work = fs.mkdtempSync(path.join(tests, 'candle-check-'));
  try {
    execFileSync(process.execPath, [
      path.join(game, 'tools/models/build-items.mjs'), root, work, '--candle-reference',
    ], { cwd:game, stdio:['ignore','ignore','pipe'] });
    return verifyCandle(readFile(path.join(work, 'candle-reference.glb')), readFile(published),
      supplied && readFile(supplied));
  } finally {
    fs.rmSync(work, {recursive:true, force:true});
  }
}

async function main() {
  const [directory, option, candidate] = process.argv.slice(2);
  if (!directory || !['--check','--record'].includes(option) || process.argv.length > 5 ||
      (option === '--record' && !candidate))
    throw Error('用法：npm run baseline -- /游戏仓库 --check 或 --record /未校准的烛台.glb');
  const game = fs.realpathSync(directory);
  const { models, legacy } = gameModels(game);
  const root = fs.realpathSync(getMaterialRoot());
  const entries = JSON.parse(readFile(path.join(root,'.manifest.json'))).entries;
  const hair = {};
  for (const e of entries) {
    if (!e.input.startsWith('Universal Base Characters[Source]/Hairstyles/Origin at 0/glTF (Godot)/Hair_') || !e.input.endsWith('.gltf')) continue;
    const id = path.basename(e.input,'.gltf').slice(5).replace(/([a-z0-9])([A-Z])/g,'$1-$2').replace(/[_ ]+/g,'-').toLowerCase();
    if (!models['hair/' + id + '.glb'] || hair[id]) throw Error('静态发型未匹配 ' + e.input);
    hair[id] = { input:e.input, inputSha256:e.sha, source:e.output, sourceSha256:e.sha256 };
  }
  if (!Object.keys(hair).length || Object.keys(hair).length !== Object.keys(models).filter(k=>k.startsWith('hair/')).length)
    throw Error('静态发型未完整对应');
  const candle = rebuildCandle(game, root, candidate);
  if (option === '--check') {
    const known = JSON.parse(readFile(output));
    if (known.version !== 1) throw Error('不支持的模型基准版本');
    const errors = [...differences(known.models,models), ...differences(known.legacy,legacy)];
    if (!isDeepStrictEqual(known.candle, candle)) errors.push('烛台法线');
    if (!isDeepStrictEqual(known.hair,hair)) errors.push('静态发型来源');
    if (errors.length) throw Error('基准不一致\n' + errors.join('\n'));
  } else {
    const tmp = output + '.' + process.pid;
    fs.writeFileSync(tmp, JSON.stringify({version:1, models, legacy, hair, candle},null,2)+'\n',{flag:'wx'});
    fs.renameSync(tmp,output);
  }
  console.log(option === '--check' ? '已核对' : '已记录',Object.keys(models).length,'份游戏模型及动作，另含',Object.keys(legacy).length,'份旧路径兼容模型');
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main();
