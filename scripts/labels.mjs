// 从随库维护的对照表编译，运行时不依赖游戏仓库或 Markdown 解析。
import fs from 'node:fs';
import { bows, mailParts } from './professions.mjs';
import { bowNames } from '../src/lib/professions.js';

const source = fs.readFileSync(new URL('../游戏素材对照表.md', import.meta.url), 'utf8');
// 未在游戏对照表中单列的 UAL 片段，保留原片段 ID 以供代码检索。
const motions = {
  A_TPose:'标准 T 姿势', BackFlip:'后空翻', Celebration:'庆祝', ClimbLedge:'翻越边缘',
  Counter_Angry:'柜台生气', Counter_Give:'柜台递交', Counter_Show:'柜台展示',
  Crying:'哭泣', Dance_Loop:'跳舞', Dodge_Left:'向左闪避', Dodge_Right:'向右闪避', Driving_Loop:'驾驶',
  Idle_Paper:'猜拳 · 布', Idle_Rock:'猜拳 · 石头', Idle_Scissors:'猜拳 · 剪刀', Idle_Torch_Loop:'持火把待机',
  PickUp_Kneeling:'跪地拾取', PickUp_Table:'从桌面拿取', Push_Loop:'推动', Sprint_Loop:'冲刺',
  Sitting_Idle02_Loop:'坐姿待机 2', Sitting_Idle03_Loop:'坐姿待机 3', Sitting_Nodding_Loop:'坐姿点头',
  Sitting_Talking_Loop:'坐姿交谈', Sword_Attack_Standing:'站立挥剑',
  Turn90_L:'左转 90°', Turn90_R:'右转 90°', Walk_Formal_Loop:'正式步行', Walk_Loop:'行走',
};
const groups = { Climb:'攀爬', Counter:'柜台', Crawl:'匍匐', Crouch:'蹲姿', Jog:'慢跑', PunchKick:'拳脚',
  Push:'推动', Sitting:'坐姿', Sprint:'冲刺', Swim:'游泳', Sword:'持剑' };
for (const [id, name] of Object.entries(groups)) {
  if (!['Jog','Swim'].includes(id)) {
    motions[id + '_Enter'] = '进入' + name;
    motions[id + '_Exit'] = '结束' + name;
  }
  if (['Climb','Counter','Crawl','Crouch','Sitting','Swim'].includes(id)) motions[id + '_Idle_Loop'] = name + '待机';
  if (['Climb','Crawl','Crouch','Jog','Swim'].includes(id)) {
    const directions = id === 'Climb' ? { Up:'向上',Down:'向下' } : { Fwd:'向前' };
    if (!['Swim','Climb'].includes(id)) directions.Bwd = '后退';
    if (id !== 'Swim') Object.assign(directions, { Left:'向左',Right:'向右' });
    if (['Crouch','Jog'].includes(id)) Object.assign(directions, { Fwd_L:'左前',Fwd_R:'右前',Bwd_L:'左后',Bwd_R:'右后' });
    for (const [direction, label] of Object.entries(directions)) motions[id + '_' + direction + '_Loop'] = name + ' · ' + label;
  }
}
const assets = {}, ids = {}, paths = {}, handSources = new Set();
function rows(heading) {
  const section = source.split('## ' + heading + '\n')[1]?.split('\n## ')[0];
  if (!section) throw Error('缺少对照表章节 ' + heading);
  return section.split('\n').filter(row => row.startsWith('| ')).slice(2)
    .map(row => row.split('|').slice(1, -1).map(cell => cell.replaceAll('`', '').trim()));
}
function add(path, names = [], keys = []) {
  if (!path?.endsWith('.glb') || !/^[\u4e00-\u9fff]/u.test(path)) return;
  const record = assets[path] ??= { names: [], keys: [] };
  for (const name of names) if (name && name !== '—' && !record.names.includes(name)) record.names.push(name);
  for (const id of keys) if (id && id !== '—' && !record.keys.includes(id)) record.keys.push(id);
}
for (const table of ['主手与盾牌','背包道具','防具']) {
  for (const [name, id,,,, path] of rows(table)) {
    ids[name] = id;
    if (table !== '防具') {
      if (table === '主手与盾牌' && /^(装备|道具)\/.+\.glb$/.test(path)) handSources.add(path);
      paths[id] = path;
      add(path, [name], [id]);
    }
  }
}
// 同一个原件能同时参与多套游戏成品。保留模型与节点的配对，供当前物品表反查。
const outfitSources = {};
function addOutfit(path, file, node) {
  (outfitSources[path] ??= {})[file] = node;
}
for (const [name,,model,node,,path] of rows('服装部件')) {
  add(path, [name]);
  addOutfit(path, model.split('/').at(-1), node);
}
for (const [, path, node, model, labels] of rows('素材反查')) {
  const names = labels.split(/、(?![^（）]*）)/);
  add(path, names, [node, model, ...names.map(name => ids[name])]);
}
for (const [name, id] of rows('通用动作')) if (id && !id.includes(' ')) motions[id] = name;
for (const [i, [path]] of bows.entries()) {
  handSources.add('装备/' + path + '.glb');
  add('装备/' + path + '.glb', [bowNames[i]], ['游侠', 'bow_' + (i + 1), 'item_bow_' + (i + 1) + '.glb']);
}
// 游戏 equipmentModels 对骑士同阶装备去除 knight_ 前缀后复用近战模型。
for (const [i, prefix] of ['见习','白银','铁壁','圣堂','黎明','龙誓','王庭'].entries()) {
  for (const [kind, suffix] of [['blade','佩剑'], ['hammer','权锤']]) {
    const id = kind + '_' + (i + 1);
    if (!paths[id]) throw Error('缺少骑士装备来源 ' + id);
    add(paths[id], [prefix + suffix], ['骑士', 'knight_' + id]);
  }
}
for (const female of [false,true]) {
  for (const [slot, parts] of Object.entries(mailParts(female))) for (const path of parts) {
    add(path, [], ['战士锁甲']);
    addOutfit(path, (female ? 'female' : 'male') + '_mail.glb', 'Outfit_' + slot);
  }
}
const output = new URL('../server/labels.json', import.meta.url);
const data = JSON.stringify({ assets, motions, handSources:[...handSources], outfitSources }, null, 2) + '\n';
if (process.argv.includes('--check')) {
  if (fs.readFileSync(output, 'utf8') !== data) throw Error('请执行 npm run generate:labels');
} else fs.writeFileSync(output, data);
console.log(Object.keys(assets).length, '个素材路径，', Object.keys(motions).length, '个通用动作名称');
