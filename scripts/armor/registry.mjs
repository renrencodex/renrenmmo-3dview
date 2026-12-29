// 成衣的版型、贴图来源和 65 骨驱动参数在图鉴维护。生成物保存在独立工作目录。
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { armorCodes, armorRoles, armorSlots, armorVariants, fittingBodies } from '../../server/armor-files.js';

export const project = path.resolve(import.meta.dirname,'../..');
export const registryFile = path.join(project,'generated/armor-v1.json');
export const sourceDir = path.join(project,'.material-work/armor-v1');
export const keys = armorCodes.flatMap(code => Object.keys(armorVariants).map(g => code+g));
export const rawFiles = [...keys.map(id => id+'.glb'),...fittingBodies];
export const sha = data => createHash('sha256').update(data).digest('hex');
export const normalize = bytes => bytes.toString('utf8').replaceAll('\r\n','\n').trimEnd()+'\n';
const source = file => fs.readFileSync(path.join(import.meta.dirname,file));
export const bodyRecipes = [
  'fit-body.mjs','figure-sculpt.mjs','figure-detail.mjs','figure-portrait.mjs','figure-surface.mjs',
];
const scripts = [
  'forge.py','core.py','shadows.py','jewelwork.py','torso.py','leg.py',
  'arms.py','pauldrons.py','head.py','chasing.py','knights.py','warrior.py',
  'officers.py','sentinel.py','cowls.py','diadem.py','hats.py','magehats.py',
  'scouts.py','crests.py','anvil.py','military.py','epaulettes.py','lightarms.py',
  'gauntlet.py','collars.py','peitoral.py','ornament.py','plate.py','robes.py',
  'packs.py','hunt.py','skirt.py','tassets.py','knees.py','riding.py',
  'sashes.py','last.py','sabaton.py','softboots.py','linings.py','gilding.py',
  'porcelain.py','dragon.py','embroidery.py','legions.py','surfacing.py','cuisses.py',
  'nape.py','hardware.py','exporter.py','from-blend.py',...bodyRecipes,
  'rigFregular.json',
  'rigMregular.json',
  'brilliance.py','regalia.py','atelier.py','detail.py','jointing.py','insignia.py'
];
const detailMaps = [
  '35c4f878f85d6311dc09074012090f34fce7778e40227d036624121294568b7f',
  '194f0fe74e54a5bff7aef13ea910c052592759a4547174f7d46a891c13bad349'
];
const inputs = [...scripts,...keys.map(key => 'plans/'+key+'.json')];
export const rules = () => Object.fromEntries(inputs.map(name => [name,sha(normalize(source(name)))]));
export const bodyName = file => 'characters-v2/' + file.replace('_fit.glb','.glb');
export const readBody = (game,file) => fs.readFileSync(path.resolve(game,'packages/client/public/models',bodyName(file)));
export const jsonOf = bytes => {
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  assert.equal(bytes.readUInt32LE(4),2);
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  return JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
};
export function readPlan(key) {
  assert(keys.includes(key));
  const plan = JSON.parse(source('plans/'+key+'.json'));
  assert.equal(plan.key,key);
  assert.equal(plan.sex,key[3]);
  assert(plan.id.match(/^[a-z][a-z0-9_]+$/));
  assert.equal(plan.height,plan.sex === 'M' ? 1 : { W:4,K:5,M:6,R:3 }[key[1]]);
  assert.deepEqual(plan.parts.map(p => p.slot),armorSlots);
  assert(plan.parts.every(p => /^[a-z][a-z0-9_]+$/.test(p.id)));
  if (key[0] === 'M') assert.equal(plan.id,'mil_'+armorRoles[key[1]]+'_'+key[2]);
  for (const file of [plan.turn,plan.atlas]) {
    assert(!path.isAbsolute(file) && !file.includes('\\') && !file.includes('..') && file.endsWith('.png'));
  }
  assert(plan.hash.length === 2 && plan.hash.every(h => /^[0-9a-f]{64}$/.test(h)));
  return plan;
}
export function checkArt(dir) {
  const root = fs.realpathSync(dir);
  for (const key of keys) {
    const plan = readPlan(key);
    for (const [i,name] of [plan.turn,plan.atlas].entries()) {
      const file = fs.realpathSync(path.join(root,name));
      assert(file.startsWith(root+path.sep));
      assert.equal(sha(fs.readFileSync(file)),plan.hash[i],'原图已变更 '+name);
    }
  }
}
export function inspectSource(key,data,{legacy=false}={}) {
  const plan = readPlan(key), doc = jsonOf(data);
  assert.equal(doc.skins.length,1);
  assert.equal(doc.skins[0].joints.length,65);
  assert.equal(doc.meshes.length,7);
  // 试改工具仍能读取早期两张原画的工程。验收和发布需要完整的四张内嵌图。
  const early = legacy && doc.images.length === 2;
  assert.equal(doc.images.length,early ? 2 : 4);
  assert.deepEqual(doc.images.map(image => {
    assert.equal(image.mimeType,'image/png');
    const v = doc.bufferViews[image.bufferView];
    const offset = 28 + data.readUInt32LE(12) + (v.byteOffset || 0);
    return sha(data.subarray(offset,offset+v.byteLength));
  }),plan.hash.slice().reverse().concat(early ? [] : detailMaps));
  const parts = doc.nodes.filter(n => n.mesh !== undefined);
  assert.deepEqual(parts.map(n => n.extras.item),plan.parts.map(p => p.id));
  assert.deepEqual(parts.map(n => n.extras.slot),armorSlots);
  assert(parts.every(n => n.skin === 0));
  const extras = doc.scenes[0].extras;
  assert.equal(extras.itemSet,plan.id);
  assert.equal(extras.design,key);
  assert.equal(extras.heightHeelCM,plan.height);
  assert.equal(typeof extras.keepFace,'boolean');
  assert.equal(typeof extras.keepHair,'boolean');
  assert(!extras.keepHair || extras.keepFace);
  return { face:extras.keepFace, hair:extras.keepHair };
}
export function readRegistry(game) {
  const r = JSON.parse(fs.readFileSync(registryFile));
  assert.equal(r.version,1);
  assert.deepEqual(r.recipes,rules(),'防具制作规则已变动，请重新验收');
  assert.deepEqual(Object.keys(r.sources),rawFiles);
  assert.deepEqual(r.sets.map(x => x.code),armorCodes);
  const items = new Set();
  for (const set of r.sets) {
    const plan = readPlan(set.code+'M'), female = readPlan(set.code+'F');
    assert.equal(set.id,plan.id); assert.equal(female.id,set.id);
    assert.equal(set.role,armorRoles[set.code[1]]); assert.equal(set.heel,female.height);
    assert.deepEqual(set.items,Object.fromEntries(plan.parts.map(p => [p.slot,p.id])));
    assert.deepEqual(plan.parts,female.parts);
    for (const p of plan.parts) items.add(p.id);
    assert(typeof set.face === 'boolean' && typeof set.hair === 'boolean');
  }
  assert.equal(items.size,364);
  assert.equal(r.workshop.profile,"master-v3");
  assert(/^[a-f0-9]{64}$/.test(r.workshop.normal));
  assert.deepEqual(new Set(Object.keys(r.workshop.icons)),items);
  for (const h of Object.values(r.workshop.icons)) assert(/^[a-f0-9]{64}$/.test(h));
  for (const file of fittingBodies) {
    if (game) assert.equal(sha(readBody(game,file)),r.bases[bodyName(file)],'人物原件已变化 '+file);
  }
  return r;
}
export function readSource(r,file) {
  assert(rawFiles.includes(file) && /^[a-f0-9]{64}$/.test(r.sources[file]));
  const address = path.join(sourceDir,r.sources[file]+'.glb');
  const data = fs.readFileSync(address);
  assert.equal(sha(data),r.sources[file],'工作库文件变化 '+file);
  if (!fittingBodies.includes(file)) {
    const info = inspectSource(file.slice(0,-4),data);
    const set = r.sets.find(s => s.code === file.slice(0,3));
    assert.equal(info.face,set.face); assert.equal(info.hair,set.hair);
  }
  return data;
}

// 校验并加载共用切线空间法线图与 364 张按物品编号登记的透明图标。
export function readWorkshop(r) {
  function file(h,extension) {
    assert(/^[a-f0-9]{64}$/.test(h));
    const f = path.join(sourceDir,h+extension);
    assert(fs.lstatSync(f).isFile());
    const data = fs.readFileSync(f);
    assert.equal(sha(data),h,'防具附件已变化 '+h);
    return data;
  }
  const normal = file(r.workshop.normal,'.png');
  assert(normal[0]===137 && normal.toString('ascii',1,4)==='PNG');
  const icons = Object.fromEntries(Object.entries(r.workshop.icons).map(([id,h])=>{
    const image=file(h,'.webp');
    assert(image.toString('ascii',0,4)==='RIFF' && image.toString('ascii',8,12)==='WEBP');
    return [id,image];
  }));
  return { normal, icons };
}
