// 仅读取游戏已经发布的衍生数据，不解析游戏代码，不把游戏目录挂载到预览服务。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { groundSources } from './ground.mjs';
import { decode } from './materials/glb.mjs';
import { getMaterialRoot } from '../server/material-paths.js';
import { gameDirectory, readExtension } from '../server/extension.js';
import { publishGroup } from './extension-output.mjs';
import { characterIds } from '../server/characters.js';
import { validateEquipment } from '../server/equipment.js';
import { armorIcons, armorModels, fittingBodies } from '../server/armor-files.js';
import { normalize, readRegistry, registryFile } from './armor/registry.mjs';
import { windowParts } from './village.mjs';
import meadowFlowers from '../src/lib/meadowFlowers.json' with { type: 'json' };
import { campParticles, isleModels, referenceModels, referenceName, gameReference, equipmentModels, equipmentIcons, channels, styles, previewFiles, groundFiles, professionModels, professionReferences } from '../server/preview-files.js';

const root = fs.realpathSync(getMaterialRoot());
const client = path.resolve(process.argv.slice(2).find(arg => arg !== '--check') ?? '../renrenmmo', 'packages/client');
const game = path.join(client, 'public/models');
const check = process.argv.includes('--check');
const generated = fileURLToPath(new URL('../generated', import.meta.url));
const read = name => fs.readFileSync(path.join(game, name));
// 与离线姿势导入保持一致，文本源码以 LF 校验，模型和贴图仍逐字节核对。
const readSource = file => fs.readFileSync(file,'utf8').replaceAll('\r\n','\n');
const sha = data => createHash('sha256').update(data).digest('hex');
const manifest = JSON.parse(read('surfaces-v1/manifest.json'));
const textures = new Map();
const grips = { characters: {}, shields: {} };

// 版本不一致时保留上次的预览包，避免把其他版本的遮蔽贴到已换 UV 的模型上。
const expected = new Set([
  ...characterIds.map(id => '人物/体型/' + id + '_FullBody.glb'),
  '服装/部件/男/骑士/Male_Knight_Body_Armor.glb', '服装/部件/男/游侠/Male_Ranger_Body.glb',
  '服装/部件/男/法师/Male_Wizard_Body.glb', '服装/部件/男/平民/Male_Peasant_Body.glb',
]);
for (const { source, sha256 } of manifest.sources) {
  if (!expected.delete(source)) throw Error('预览清单含重复或未识别的素材 ' + source);
  const file = path.resolve(root, source);
  if (!file.startsWith(root + path.sep) || fs.realpathSync(file) !== file || sha(fs.readFileSync(file)) !== sha256)
    throw Error('素材与游戏版本不匹配 ' + source);
}
if (expected.size) throw Error('游戏清单缺少预览素材 ' + [...expected].join(', '));

function webp({json, bin}, name) {
  const image = json.images.find(i => i.name === name && i.mimeType === 'image/webp');
  if (!image) throw Error('游戏模型缺少贴图 ' + name);
  const {byteOffset = 0, byteLength} = json.bufferViews[image.bufferView];
  return bin.subarray(byteOffset, byteOffset + byteLength);
}

const tuple = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
for (const id of characterIds) {
  const [type, sex] = id.toLowerCase().split('_');
  const name = 'human_' + sex + (type === 'superhero' ? '' : '_' + type);
  const body = decode(read('characters-v2/' + name + '.glb'));
  const socket = body.json.nodes.find(node => node.name === 'Shield_L');
  const fingers = socket?.extras?.shieldGripPose;
  if (!tuple(socket?.translation, 3) || !tuple(socket.rotation, 4) || Object.keys(fingers || {}).length !== 15 ||
      !Object.entries(fingers).every(([name, q]) => /^(index|middle|ring|pinky|thumb)_0[123]_l$/.test(name) && tuple(q, 4)))
    throw Error('持盾手型不完整 ' + id);
  grips.characters[id] = { position: socket.translation, rotation: socket.rotation, fingers };
  textures.set('skin_' + id.toLowerCase() + '_BaseColor.webp', webp(body, 'Skin'));
}
// 以游戏归一化后的场景中心为原点，查看器挂载时对齐到原始 GLB 的中心和尺寸。
const weapons = JSON.parse(read('weapons-manifest.json'));
for (let i = 1; i <= 5; i++) {
  const file = 'item_shield_' + i + '.glb';
  const item = weapons.assets.find(a => a.output === file);
  if (!item?.source) throw Error('游戏清单缺少盾牌 ' + file);
  const name = path.parse(item.source).name;
  const {json} = decode(read(file));
  const grip = json.scenes[json.scene ?? 0].extras?.shieldGrip;
  if (!/^Shield_\w+$/.test(name) || !tuple(grip?.position, 3) ||
      !tuple(grip.rotation, 4) || grip.rotation.some((v, index) => v !== Number(index === 3)))
    throw Error('盾牌坐标系需要重新核对 ' + file);
  grips.shields[name] = grip.position;
}
if (new Set(Object.values(grips.shields).map(p => p.join())).size !== 5)
  throw Error('请先用新版游戏工具校准五款盾牌的握点');
for (const style of styles) {
  const outfit = decode(read('outfits-v2/male_' + style.toLowerCase() + '.glb'));
  for (const channel of channels) {
    const key = 'T_' + style + '_' + channel;
    textures.set('low_' + key + '.webp', webp(outfit, key));
  }
}
for (const name of previewFiles) {
  if (!textures.has(name)) {
    const data = read('surfaces-v1/' + name);
    if (sha(data) !== manifest.files[name]?.sha256) throw Error('游戏贴图校验失败 ' + name);
    textures.set(name, data);
  }
  const data = textures.get(name);
  if (data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WEBP')
    throw Error('预览贴图格式异常 ' + name);
}

// 地表原件、着色参数与游戏底图都必须和生成记录匹配。
const landscape = path.join(client, 'src/assets/landscape');
const ground = JSON.parse(fs.readFileSync(path.join(landscape, 'ground-manifest.json')));
for (const source of groundSources) {
  const file = path.join(root, source);
  if (fs.realpathSync(file) !== file || sha(fs.readFileSync(file)) !== ground.sources.find(s => s.source === source)?.sha256)
    throw Error('地表源素材与游戏不一致 ' + source);
}
if (sha(readSource(path.join(landscape, 'ground.generated.ts'))) !== ground.files['ground.generated.ts'])
  throw Error('游戏着色参数已变更，请核对 ground.generated.ts');
for (const file of ['scripts/ground.mjs', 'src/lib/groundSurface.js']) {
  if (sha(readSource(path.join(generated, '..', file))) !== ground.viewer[file])
    throw Error('请先重新生成游戏地表 ' + file);
}
for (const name of groundFiles) {
  const data = fs.readFileSync(path.join(landscape, name));
  if (sha(data) !== (ground.files[name] ?? ground.base[name]) || data.toString('ascii', 8, 12) !== 'WEBP')
    throw Error('地表贴图不匹配 ' + name);
  textures.set(name, data);
}

// 不从清单拼接输出路径。只接受本仓维护的职业模型和同版本的动作。
const professions = JSON.parse(read('professions-manifest.json'));
const verify = (data, digest, name) => {
  if (sha(data) !== digest) throw Error('职业预览与游戏不一致 ' + name);
};
verify(readSource(new URL('./professions.mjs', import.meta.url)), professions.recipeSha256, '生成参数');
verify(readSource(new URL('../src/lib/professionPose.ts', import.meta.url)), professions.poseSha256, '动作原件');
verify(readSource(path.join(client, 'src/professionPose.ts')), professions.poseSha256, '游戏动作');
for (const [relative, digest] of Object.entries(professions.sources)) {
  const file = path.resolve(root, relative);
  if (!file.startsWith(root + path.sep) || fs.realpathSync(file) !== file) throw Error('无效的职业素材路径');
  verify(fs.readFileSync(file), digest, relative);
}
if (professions.assets.length !== professionModels.length) throw Error('职业模型数量不符');
for (const [name,digest] of Object.entries(campParticles)) {
  const data = fs.readFileSync(path.join(client,'public/effects',name));
  verify(data,digest,name);
  textures.set(name,data);
}
for (const file of ['valleyLight.ts','valleyClock.ts','campEffects.ts','forestScene.ts','harvestFx.ts','ecology.ts','meadowFlowers.json','isleSurface.ts','isleOre.ts','isleScenery.ts']) {
  const dir = file === 'isleScenery.ts' || file === 'valleyClock.ts' ? path.resolve(client, '../shared') : client;
  const original = fs.readFileSync(new URL('../src/lib/' + file, import.meta.url));
  if (!original.equals(fs.readFileSync(path.join(dir, 'src', file)))) throw Error('自然场景规则不同步 ' + file);
}
// 二代从北二桥器械版本起才有此规则。一代与早期二代的输入清单保持原样。
if (fs.existsSync(path.resolve(client, '../shared/src/siege.ts'))) {
  const models = fs.readFileSync(new URL('../src/lib/siegeModels.ts', import.meta.url));
  if (!models.equals(fs.readFileSync(path.join(client, 'src/siegeModels.ts')))) throw Error('北二桥器械造型和弹道不同步');
}
const exterior = JSON.parse(read('village/manifest.json'));
for (const part of windowParts) {
  const panel = exterior.sources.find(a => a.name === part.name);
  if (panel?.source !== part.source) throw Error('村屋窗户来源不符 ' + part.name);
  verify(fs.readFileSync(path.join(root, part.source)), panel.sourceSha256, part.name);
}
const mining = JSON.parse(read('mining-manifest.json'));
verify(readSource(new URL('./mining.mjs', import.meta.url)), mining.recipeSha256, '采矿配方');
verify(readSource(new URL('../src/lib/miningPose.ts', import.meta.url)), mining.poseSha256, '挥镐动作原件');
verify(readSource(path.join(client, 'src/miningPose.ts')), mining.poseSha256, '挥镐动作');
verify(readSource(new URL('../src/lib/workMotion.json',import.meta.url)), mining.workMotionSha256, '采集曲线原件');
verify(readSource(path.join(client,'src/workMotion.json')), mining.workMotionSha256, '游戏采集曲线');
for (const spec of (await import('./mining.mjs')).mining) {
  const asset = mining.assets.find(a => a.output === spec.output);
  verify(fs.readFileSync(path.join(root, spec.source)), asset.sourceSha256, spec.source);
  verify(read(spec.output), asset.sha256, spec.output);
  verify(fs.readFileSync(path.join(client,'public/ui',spec.id+'.webp')), asset.icon, spec.id);
}
const models = new Map();
const baseline = JSON.parse(fs.readFileSync(path.join(generated, 'game-baseline.json')));
for (const file of [...referenceModels, ...isleModels]) {
  const name = referenceName(file);
  const data = read(file);
  verify(data, baseline.models[file], file);
  const { json } = decode(data);
  if ([...(json.buffers || []), ...(json.images || [])].some(entry => entry.uri))
    throw Error('游戏参照模型引用外部文件 ' + file);
  if (file === 'nature/plants.glb') {
    const flowers = json.scenes[json.scene].nodes.map(i => json.nodes[i].name).filter(name => name?.startsWith('Flower_'));
    if (flowers.length !== meadowFlowers.length || flowers.some((name, i) => name !== meadowFlowers[i]))
      throw Error('草地花卉与植被包不一致，请在游戏仓库导入场景规则并重建自然模型');
  }
  if (file.startsWith('hair/')) {
    const entry = baseline.hair[path.basename(file, '.glb')];
    if (!entry || gameReference(entry.source) !== name || entry.source.includes('..'))
      throw Error('发型映射不匹配 ' + file);
    verify(fs.readFileSync(path.join(root, entry.source)), entry.sourceSha256, entry.source);
  }
  models.set(name, data);
}
for (const name of [...professionModels, ...professionReferences]) {
  const data = read(name);
  if (professionModels.includes(name))
    verify(data, professions.assets.find(a => a.output === name)?.sha256, name);
  models.set(path.basename(name), data);
}

// 新包可以独立缺省。更新时必须是全套装备、图标和六份已发布的人物。
const atlasDir = path.resolve(client, '../../local-assets/atlas');
const atlas = JSON.parse(fs.readFileSync(path.join(atlasDir, 'manifest.json')));
const { files, ...equipment } = atlas;
// 在固定白名单内核对每个源摘要、打包结果和装配表，预览阶段不需要挂载工作目录。
const armor = JSON.parse(read('armor-v1-manifest.json'));
const original = readRegistry(path.resolve(client,'../..'));
verify(normalize(fs.readFileSync(registryFile)),armor.recipeSha256,'男女防具制作登记');
const armorCatalog = readSource(path.join(client,'src/armorCatalog.json'));
verify(armorCatalog,armor.catalogSha256,'游戏防具目录');
verify(readSource(new URL('../src/lib/armorMotion.ts', import.meta.url)),armor.motionSha256,'成年防具动作适配');
verify(readSource(path.join(client,'src/armorMotion.ts')),armor.motionSha256,'游戏防具动作适配');
verify(readSource(new URL('../src/lib/armorFocus.ts', import.meta.url)),armor.focusSha256,'防具头部取景');
verify(readSource(path.join(client,'src/armorFocus.ts')),armor.focusSha256,'游戏防具头部取景');
const assets = new Map(armor.assets.map(a=>[a.output,a]));
if (armor.version !== 1 || assets.size !== armorModels.length || armor.assets.length !== assets.size ||
    Object.keys(armor.icons).length !== armorIcons.length) throw Error('新增防具、体型或图标数量不符');
for (const file of armorModels) {
  const asset = assets.get(file);
  const src = path.basename(file).replace(/^male_([CM][WKMR]\d)\.glb$/,'$1M.glb').replace(/^female_([CM][WKMR]\d)\.glb$/,'$1F.glb');
  if (!asset || asset.source !== src || asset.sourceSha256 !== original.sources[src] ||
      asset.sha256 !== files['models/'+file] || (fittingBodies.includes(src) && asset.sha256 !== asset.sourceSha256))
    throw Error('男女防具与游戏发布不一致 '+file);
}
for (const icon of armorIcons) {
  const file = 'ui/'+icon;
  if (!armor.icons[file] || armor.icons[file] !== files[file]) throw Error('防具图标与游戏不符 '+file);
}
const outfits = JSON.parse(read('outfits-v2/manifest.json'));
const outfitParts = readSource(new URL('./outfit-parts.mjs', import.meta.url));
verify(outfitParts, outfits.outfitPartsSha256, '职业护甲分件');
verify(outfitParts, professions.outfitPartsSha256, '锁甲分件');
verify(readSource(new URL('./outfit-catalog.json', import.meta.url)), outfits.catalogSha256, '职业护甲清单');
verify(readSource(path.join(client, 'src/outfitCatalog.json')), outfits.catalogSha256, '游戏护甲清单');
const guard = JSON.parse(read('wolf-guard-manifest.json'));
verify(readSource(new URL('./wolf-guard.mjs', import.meta.url)), guard.recipe, '银狼卫分件规则');
const { readWolfGuard, wolfGuard } = await import('./wolf-guard.mjs');
verify(readWolfGuard(), guard.source, '银狼卫确认稿');
verify(readSource(new URL('../src/lib/wolfMantle.ts', import.meta.url)), guard.motion, '银狼卫披风动作');
verify(readSource(path.join(client,'src/wolfMantle.ts')), guard.motion, '游戏披风动作');
for (const file of ['models/outfits-v2/wolf_guard.glb', ...Object.keys(wolfGuard).map(slot => 'ui/wolf_guard_'+slot+'.webp')]) {
  if (!files[file] || files[file] !== guard.files[file]) throw Error('银狼卫产物与图鉴不符 ' + file);
}
verify(fs.readFileSync(new URL('../src/lib/skinSeams.ts', import.meta.url)), sha(fs.readFileSync(path.join(client,'src/skinSeams.ts'))), '服装接缝');
for (const file of ['militaryStyles.ts', 'militaryFabric.ts', 'militaryGlow.ts', 'creatureGait.ts',
  'playerLod.ts', 'playerLodSimplify.ts', 'playerLodWorker.ts']) {
  const source = new URL('../src/lib/' + file, import.meta.url);
  const target = file === 'militaryStyles.ts' ? '../shared/src' : 'src';
  verify(fs.readFileSync(source), sha(fs.readFileSync(path.join(client,target,file))), file);
}
if (Object.keys(files).length !== equipmentModels.length + equipmentIcons.length) throw Error('游戏装配文件数量不符');
for (const file of equipmentModels) {
  const data = read(file);
  verify(data, files['models/' + file], file);
  const {json} = decode(data);
  if ([...(json.buffers || []), ...(json.images || [])].some(entry => entry.uri)) throw Error('职业模型引用外部文件 ' + file);
  models.set(path.basename(file), data);
}
for (const name of equipmentIcons) {
  const file = name === 'sword.webp' ? name : 'ui/' + name;
  const data = fs.readFileSync(path.join(name === file ? atlasDir : path.join(client, 'public'), file));
  verify(data, files[file], file);
  if (data.toString('ascii',8,12) !== 'WEBP') throw Error('装备图标格式异常 ' + name);
  textures.set(name, data);
}
for (const body of equipment.bodies) {
  body.index = equipment.bodies.indexOf(body);
  body.id = characterIds.find(id => id.toLowerCase() === body.type + '_' + body.sex);
  const {json} = decode(models.get(body.fit || body.file));
  body.sockets = {};
  for (const name of ['Weapon_R','Pistol_R','Shield_L']) {
    const index = json.nodes.findIndex(n => n.name === name);
    const parent = name === 'Shield_L' ? 'hand_l' : 'hand_r';
    if (!json.nodes.find(n => n.name === parent)?.children.includes(index)) throw Error('游戏挂点缺少父骨骼 ' + name);
    const {translation:position,rotation} = json.nodes[index];
    body.sockets[name] = {parent,position,rotation};
  }
  body.clips = json.animations.map(a => a.name);
}
validateEquipment(equipment);

// 导入包由图鉴独立分发。手型仍在 Git 中维护，供游戏与查看器共用。
const base = fs.realpathSync(generated);
if (base === root || base.startsWith(root + path.sep) || root.startsWith(base + path.sep) || fs.lstatSync(generated).isSymbolicLink())
  throw Error('预览产物不能写入素材库或链接目录');
const previews = new Map([...models, ...textures, ['equipment.json', Buffer.from(JSON.stringify(equipment) + '\n')]]);
if (check) {
  const { game: verified } = readExtension(root);
  for (const [name, data] of previews) {
    if (!verified.has(name) || !fs.readFileSync(path.join(gameDirectory, name)).equals(data)) {
      console.error('缺失、校验失败或与游戏不一致', name);
      process.exitCode = 1;
    }
  }
} else {
  await publishGroup('game-preview', previews);
}
function replace(file, data) {
  if (check) {
    if (!fs.lstatSync(file, { throwIfNoEntry: false })?.isFile() || !fs.readFileSync(file).equals(Buffer.from(data))) {
      console.error('缺失或与游戏不一致', file);
      process.exitCode = 1;
    }
    return;
  }
  const next = file + '.' + process.pid;
  fs.writeFileSync(next, data, {flag:'wx'});
  fs.renameSync(next, file);
}
replace(path.join(generated, 'shield-grips.json'), JSON.stringify({
  characters: JSON.parse(JSON.stringify(grips.characters, (key, value) =>
    typeof value === 'number' ? Number(value.toFixed(8)) : value)),
  shields: grips.shields,
}, null, 2).replace(/\[\s+([-0-9.,\s]+)\]/g,
  (_, values) => '[' + values.trim().replace(/,\s+/g, ', ') + ']') + '\n');
if (!process.exitCode) console.log(check ? '已核对' : '已同步', models.size, '个游戏模型及参照、', textures.size, '张预览贴图、', characterIds.length, '套持盾手型和', Object.keys(grips.shields).length, '个握点');
