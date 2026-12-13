import fs from 'node:fs';
import path from 'node:path';
import { hash, safePath, readJSON, writeJSON } from './catalog.mjs';
import { relocatePreview } from './glb.mjs';

const packs = new Map([
  ['Universal Base Characters[Source]', '人物'],
  ['Modular Character Outfits - Fantasy[Source]', '服装'],
  ['Universal Animation Library[Pro]', '动作'],
  ['Medieval Weapons Pack by Quaternius', '中世纪装备'],
  ['Ultimate RPG Items Pack', '冒险物品'],
  ['Ultimate Gun Pack', '现代装备'],
  ['Fantasy Props MegaKit[Pro]', '道具'],
  ['Medieval Village MegaKit[Source]', '村庄'],
  ['Stylized Nature MegaKit[Pro]', '自然'],
  ['Ultimate Monsters', '怪物'],
  ['Ultimate Animated Animal Pack[Standard]', '动物'],
  ['Kenney Particle Pack', '粒子特效'],
]);

// These exports have different names but matching shapes and materials. Never
// apply the substitutions to other packs, numbered variants or mirrored parts.
const aliases = {
  '道具': { Bag2:'Bag_2', Firepit:'FirePit' },
  '自然': { Birch_4GLB:'Birch_4' },
  '服装': { Female_Knight_Feet_Armor:'Female_Knight_Feet', Female_Knight_Legs_Armor:'Female_Knight_Legs' },
  '村庄': {
    Props_Chimney:'Prop_Chimney', Props_Chimney2:'Prop_Chimney2',
    Overhang_WoodenWear_Long:'Overhang_WoodWear_Long', Overhang_WoodenWear_Short:'Overhang_WoodWear_Short',
    'Corner_Exterior_Brick 1':'Corner_Exterior_Brick', 'Corner_ExteriorWide_Brick 1':'Corner_ExteriorWide_Brick',
    'SampleScene_Ground 1':'SampleScene_Ground',
  },
};

function folder(pack, stem, source) {
  const first = stem.split('_')[0];
  if (stem.startsWith('Collision_')) return '碰撞体/' + pack;
  if (pack === '人物') {
    if (/^Hairstyles_/.test(stem)) return '人物/发型合集';
    if (/^(Hair|Eyebrows)_/.test(stem)) {
      const female = /\/Female\//.test(source) || /Female/.test(stem);
      return female ? '人物/发型/女' : '人物/发型/男';
    }
    return '人物/体型';
  }
  if (pack === '服装') {
    if (first === 'All') return '服装/合集';
    const [, style, slot] = stem.split('_');
    const gender = first === 'Female' ? '女' : '男';
    if (!slot || slot === 'Cloth') return '服装/套装/' + gender;
    const label = {Knight:'骑士', Wizard:'法师', Ranger:'游侠', Noble:'贵族', Peasant:'平民'}[style];
    return '服装/部件/' + gender + '/' + (label || style);
  }
  if (pack === '怪物') {
    const type = source.split('/')[1];
    return '怪物/' + ({Big:'大型',Blob:'团状',Flying:'飞行'}[type] || type);
  }
  if (pack === '中世纪装备' || pack === '冒险物品' || pack === '现代装备') {
    return '装备/' + pack + (source.includes('/Accessories/') ? '/配件' : '');
  }
  if (pack === '自然') {
    if (/^(Birch|CherryBlossom|CommonTree|DeadTree|GiantPine|Pine|TallThick|TwistedTree)$/.test(first)) return '自然/树木';
    if (/^(Rock|RockPath|Pebble)$/.test(first)) return '自然/岩石与石径';
    return '自然/花草与灌木';
  }
  if (pack === '村庄') {
    if (first === 'Roof') return '村庄/屋顶';
    if (/^(Door|DoorFrame|Window|WindowShutters)$/.test(first)) return '村庄/门窗';
    if (/^(Wall|Corner|Overhang)$/.test(first)) return '村庄/墙面与转角';
    if (/^(Floor|Stair|Stairs|Balcony|HoleCover)$/.test(first)) return '村庄/地板与楼梯';
    if (/^(MedievalVillage|SampleScene)$/.test(first)) return '村庄/场景';
    return '村庄/建筑装饰';
  }
  if (pack === '道具') {
    if (/^(Axe|Pickaxe|Hammer|Hoe|Shovel|Peg|Dagger|Sword|Shield|Anvil|Bellows|Whetstone|Workbench|WeaponStand)$/.test(first)) return '道具/工具';
    if (/^(Bed|Bench|Bookcase|Cabinet|Chair|Desk|Dresser|Nightstand|Rug|Shelf|Stool|Table)$/.test(first)) return '道具/家具';
    if (/^(Bag|Barrel|Bottle|Bucket|Cage|Chest|Crate|FarmCrate|Mug|Pan|Pot|Pouch|SmallBottle|SmallBottles|Vase)$/.test(first)) return '道具/容器';
    if (/^(Book|BookGroup|BookStand|Page|Parchment|Potion|Runes|Scroll)$/.test(first)) return '道具/书卷与药剂';
    if (/^(Candle|CandleStick|Chandelier|Lantern|Torch|FirePit|CampfireTripod|Cauldron)$/.test(first)) return '道具/照明与炉火';
    if (/^(Stall|Sign|Banner|Wagon)$/.test(first)) return '道具/集市';
    return '道具/杂物';
  }
  return pack;
}

function destination(entry) {
  const {output, stats} = entry;
  const sourcePack = output.split('/')[0];
  const pack = packs.get(sourcePack);
  const name = path.posix.basename(output);
  if (!stats) {
    const kind = /\.(png|jpe?g|webp)$/i.test(name) ? '贴图' : '资料';
    return [kind, pack || sourcePack, name].join('/');
  }
  if (!pack) return output;
  const original = name.slice(0,-4);
  const stem = aliases[pack]?.[original] || original;
  return folder(pack,stem,output)+'/'+stem+'.glb';
}

// Compare editions of one asset, not arbitrary files with similar dimensions.
// Prefer complete animation and skin data, then the standalone PBR export.
// Untextured equipment keeps the same transforms as the viewer's fitted props.
function rank(e) {
  const { input, stats } = e;
  const format = path.posix.extname(input).toLowerCase();
  const quality = {'.glb':50, '.gltf':40, '.fbx':30, '.blend':stats?.animations ? 35 : 20, '.obj':10}[format] || 0;
  return [
    stats?.animations || 0, Number(!!stats?.skins), Number(!!stats?.images),
    Number(!input.includes('.zip.contents/')), quality,
    Number(!/\/(?:FBX|glTF) \((?:Unity|Unreal Engine|Godot)\)\//.test(input)),
  ];
}

function order(a,b) {
  const left = rank(a), right = rank(b);
  for (let i=0; i<left.length; i++) if (left[i] !== right[i]) return right[i]-left[i];
  return a.input.localeCompare(b.input,'en');
}

export function planLibrary(entries) {
  const sources = entries.filter(e=>!e.duplicate).sort(order);
  const byContent = new Map(), editions = new Map(), chosen = new Map(), paths = new Map();
  const occupied = new Set();
  const licenses = new Map();
  for (const e of sources) {
    if (!/\/license[^/]*\.txt$/i.test(e.output)) continue;
    const labels = licenses.get(e.sha256) || new Set();
    const pack = e.output.split('/')[0];
    labels.add(packs.get(pack) || pack);
    licenses.set(e.sha256,labels);
  }
  for (const source of sources) {
    if (path.posix.basename(source.output).toLowerCase() === 'desktop.ini') continue;
    const digest = source.sha256;
    let proposed = destination(source);
    const labels = licenses.get(digest);
    if (labels?.size > 1) proposed = '资料/'+[...labels].sort().join('与')+'/License.txt';
    // Origin-at-zero exports have no gender folder. The rigged version is
    // ranked first and supplies the gender of the corresponding hairstyle.
    if (proposed.startsWith('人物/发型/') && !source.stats.skins) {
      const variant = '人物/发型/女/' + path.posix.basename(proposed);
      if (editions.has(variant)) proposed = variant;
    }
    // Only recognized series have a mapping between different exports.
    // Reserve names case-insensitively for portability, without equating models.
    const knownModel = source.stats && packs.has(source.output.split('/')[0]);
    const identical = byContent.get(digest);
    const edition = knownModel && editions.get(proposed);
    let output = identical || edition;
    if (!output) {
      output = proposed;
      if (occupied.has(output.toLowerCase())) {
        const ext = path.posix.extname(proposed);
        output = proposed.slice(0,-ext.length)+'_'+source.sha256.slice(0,10)+ext;
      }
      if (occupied.has(output.toLowerCase())) throw Error('Name collision: '+output);
      chosen.set(output,source);
      occupied.add(output.toLowerCase());
    }
    // A shared image can be stored under a different category. Reserve its
    // local name too so a different normal map keeps its hash suffix.
    occupied.add(proposed.toLowerCase());
    byContent.set(digest,output);
    if (knownModel && !edition) editions.set(proposed,output);
    paths.set(source.output,output);
  }
  return {chosen, paths};
}

export async function cleanLibrary(source, dir) {
  const original = readJSON(path.join(source,'.manifest.json'));
  if (original.version !== 1) throw Error('Expected a full conversion manifest');
  const {chosen,paths} = planLibrary(original.entries);
  // The manifest is written last. Keep interrupted copies out of the next
  // attempt without deleting any files or replacing a completed stage.
  if (fs.existsSync(dir)) {
    if (!fs.lstatSync(dir).isDirectory() || fs.existsSync(path.join(dir,'.manifest.json'))) {
      throw Error('Refusing to replace existing library: '+dir);
    }
    const partial = dir+'-incomplete-'+Date.now();
    fs.renameSync(dir,partial);
    console.warn('Preserved incomplete staging directory:',partial);
  }
  const previews = new Map();
  const remaining = [...chosen];
  let cursor = 0;
  async function copy() {
    while (cursor < remaining.length) {
      const [output,entry] = remaining[cursor++];
      const target = safePath(dir,output);
      const file = safePath(source,entry.output);
      if (!fs.lstatSync(file).isFile() || fs.realpathSync(file)!==file) throw Error('Unsafe source: '+file);
      await fs.promises.mkdir(path.dirname(target),{recursive:true});
      await fs.promises.copyFile(file,target,fs.constants.COPYFILE_FICLONE | fs.constants.COPYFILE_EXCL);
      if (entry.preview) {
        const data = fs.readFileSync(safePath(source,entry.preview.path));
        const bytes = relocatePreview(data,entry.output,output,paths);
        const preview = {path:'.preview/'+output+'.shared',sha256:hash(bytes)};
        const previewFile = safePath(dir,preview.path);
        fs.mkdirSync(path.dirname(previewFile),{recursive:true});
        fs.writeFileSync(previewFile,bytes,{flag:'wx'});
        previews.set(output,preview);
      }
    }
  }
  await Promise.all(Array.from({length:4},copy));
  writeJSON(path.join(dir,'.manifest.json'),cleanIndex(original,chosen,paths,previews));
  console.log('Selected',chosen.size,'files from',paths.size,'converted files');
}

export function cleanIndex(original,chosen,paths,previews) {
  const excluded = original.entries.filter(e=>!paths.has(e.output))
    .map(({input,sha})=>({input,sha,reason:'系统目录配置'}));
  const entries = original.entries.filter(e=>paths.has(e.output)).map(entry=>{
    const output = paths.get(entry.output);
    const selected = chosen.get(output);
    const duplicate = entry!==selected;
    return {
      input:entry.input,sha:entry.sha,dependencies:entry.dependencies,originalOutput:entry.output,
      originalSha256:entry.sha256,output,size:selected.size,sha256:selected.sha256,stats:selected.stats,
      ...(duplicate ? {duplicate:true} : {preview:previews.get(output)}),
    };
  });
  return {version:2,report:{...original.report,excluded},entries};
}
