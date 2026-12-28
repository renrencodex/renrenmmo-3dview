// 输出到独立工作库。--record 显式接受新一代源摘要，--check 完全只读。
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { validateBytes } from 'gltf-validator';
import { keys, rawFiles, rules, readRegistry, readSource, sourceDir, registryFile, sha, jsonOf,
  bodyName, readBody, inspectSource, checkArt, readPlan, project, readWorkshop } from './registry.mjs';
import { armorCodes, armorRoles, fittingBodies } from '../../server/armor-files.js';
import { fitBodies } from './fit-body.mjs';
import { getMaterialRoot } from '../../server/material-paths.js';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(name);
  if (i < 0) return fallback;
  if (!args[i+1] || args[i+1].startsWith('--')) throw Error('缺少参数 '+name);
  return args[i+1];
};
const game = path.resolve(option('--game',path.join(project,'../renrenmmo')));
const bodiesOnly = args.includes('--bodies-only');
const art = option('--art'), record = args.includes('--record'), check = args.includes('--check');
assert(!(check && record),'--check 只校验现有工作库');
const required = (d,name) => {
  assert(fs.statSync(d).isDirectory(),name+' 目录不存在');
  return fs.realpathSync(d);
};
const base = required(getMaterialRoot(),'基础库');
function safeDir(dir) {
  const safe = path.resolve(project,dir);
  for (let p = safe; p !== project; p = path.dirname(p)) {
    assert(p.startsWith(project+path.sep));
    assert(!fs.lstatSync(p,{ throwIfNoEntry:false })?.isSymbolicLink(),'工作目录不可为链接 '+p);
  }
  assert(!safe.startsWith(base+path.sep) && safe !== base);
  return safe;
}
const verify = (r,artwork) => {
  if (artwork) checkArt(artwork);
  for (const file of rawFiles) readSource(r,file);
  readWorkshop(r);
  console.log('已核对',r.sets.length,'套防具与',Object.keys(r.sources).length,'个源文件');
};
// 只重建适配体时，必须复用已核对的防具、图标和法线。即使显式登记，
// 也不允许从这个入口接受版型、装备脚本、身体原件或物品编号的变更。
function previousArmor(reference) {
  if (!bodiesOnly) return null;
  assert(!args.includes('--icons'),'只重建身体时沿用防具图标');
  const previous = reference ?? JSON.parse(fs.readFileSync(registryFile));
  const armorRules = recipes => Object.fromEntries(Object.entries(recipes)
    .filter(([file]) => !['fit-body.mjs','figure-sculpt.mjs'].includes(file)));
  assert.equal(previous.version,1);
  assert.equal(previous.workshop.profile,'master-v3');
  assert.deepEqual(armorRules(previous.recipes),armorRules(rules()),'防具制作规则有变化，请做完整重建');
  assert.deepEqual(Object.keys(previous.sources),rawFiles);
  for (const file of fittingBodies) assert.equal(sha(readBody(game,file)),previous.bases[bodyName(file)]);
  readWorkshop(previous);
  return previous;
}
if (check) {
  verify(readRegistry(game),art);
} else {
  if (!art && !bodiesOnly) throw Error('请用 --art 指向完整的男女防具原画目录');
  const reference = record ? null : readRegistry(game);
  if (art) checkArt(art);
  const previous = previousArmor(reference);
  safeDir(sourceDir);
  fs.mkdirSync(sourceDir,{recursive:true});
  const work = fs.mkdtempSync(path.join(sourceDir,'stage-'));
  const raw = path.join(work,'models');
  fs.mkdirSync(raw);
  // 只在新目录内生成中间文件，已有工程不改写。模型分批重置场景并写出。
  const blender = option('--blender',process.env.BLENDER_BIN || 'blender');
  for (let i=0; !bodiesOnly && i<keys.length; i+=16) {
    execFileSync(blender,['--background','--factory-startup','--disable-autoexec','--threads','4','--python-exit-code','1',
      '--python',path.join(import.meta.dirname,'forge.py'),'--',fs.realpathSync(art),
      path.join(work,'blend'),raw,...keys.slice(i,i+16),'--raw-only'],{
      stdio:'inherit',windowsHide:true,env:{...process.env,BLENDER_USER_CONFIG:path.join(work,'blender-config'),
        BLENDER_USER_EXTENSIONS:path.join(work,'blender-extensions')},
    });
  }
  const figures = await fitBodies(game,raw);
  const sources = {}, bases = {}, covers = {};
  for (const file of rawFiles) {
    const bytes = previous && !fittingBodies.includes(file)
      ? readSource(previous,file) : fs.readFileSync(path.join(raw,file));
    const report = await validateBytes(new Uint8Array(bytes),{maxIssues:0});
    assert(!report.issues.numErrors,'GLB 无效 '+file+' '+JSON.stringify(report.issues.messages));
    if (fittingBodies.includes(file)) {
      const original = readBody(game,file);
      bases[bodyName(file)] = sha(original);
      const old = jsonOf(original), next = jsonOf(bytes);
      assert.deepEqual(old.animations.map(a=>a.name),next.animations.map(a=>a.name));
      assert.deepEqual(old.nodes.map(a=>a.name),next.nodes.map(a=>a.name));
      assert.deepEqual(old.skins.map(s=>s.joints),next.skins.map(s=>s.joints));
      assert.equal(next.animations.length,40);
      assert.equal(next.meshes.find(m=>m.name==='Body').primitives.length,7);
    } else {
      assert(!report.issues.numWarnings,'防具 GLB 警告 '+file);
      covers[file.slice(0,4)] = inspectSource(file.slice(0,4),bytes);
    }
    sources[file] = sha(bytes);
  }
  const sets = armorCodes.map(code => {
    const m = readPlan(code+'M'), f = readPlan(code+'F');
    assert.deepEqual(m.parts,f.parts);
    assert.deepEqual(covers[m.key],covers[f.key]);
    assert.equal(m.id,f.id);
    return {code,id:m.id,name:m.name,role:armorRoles[code[1]],heel:f.height,...covers[f.key],
      items:Object.fromEntries(m.parts.map(p=>[p.slot,p.id]))};
  });
  assert.equal(new Set(sets.flatMap(s=>Object.values(s.items))).size,364);
  if (previous) {
    assert.deepEqual(sets,previous.sets);
    assert.deepEqual(bases,previous.bases);
    assert.deepEqual(new Set(Object.keys(previous.workshop.icons)),new Set(sets.flatMap(s=>Object.values(s.items))));
  }
  function buildWorkshop() {
    const workshop = {profile:'master-v3',normal:'',icons:{}};
    function accessory(bytes,ext) {
      const hash = sha(bytes),dest = path.join(sourceDir,hash+ext);
      if (!fs.existsSync(dest)) fs.writeFileSync(dest,bytes,{flag:'wx'});
      assert(fs.lstatSync(dest).isFile() && sha(fs.readFileSync(dest))===hash);
      return hash;
    }
    workshop.normal=accessory(fs.readFileSync(path.join(raw,'relief.png')),'.png');
    const provided=option('--icons');
    const icons=fs.realpathSync(provided || path.join(game,'packages/client/public/ui'));
    if (record && !provided) throw Error('接受新版需指定 --icons 指向大师版的装备图标目录');
    for (const set of sets) for (const [slot,id] of Object.entries(set.items)) {
      const icon=fs.realpathSync(path.join(icons,provided ? set.code+'/'+id+'.webp' : 'armor-'+set.code+'-'+slot+'.webp'));
      assert(icon.startsWith(icons+path.sep));
      const bytes=fs.readFileSync(icon);
      assert(bytes.length>250 && bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP');
      workshop.icons[id]=accessory(bytes,'.webp');
    }
    return workshop;
  }
  const workshop = previous?.workshop ?? buildWorkshop();
  const manifest = {version:1,recipes:rules(),bases,figures,sets,sources,workshop};
  if (reference) assert.deepEqual(manifest,reference,'重建结果与验收登记不一致');
  for (const [name,hash] of Object.entries(sources)) {
    const file = path.join(sourceDir,hash+'.glb');
    if (!fs.existsSync(file)) fs.copyFileSync(path.join(raw,name),file,fs.constants.COPYFILE_EXCL);
    assert.equal(sha(fs.readFileSync(file)),hash);
  }
  if (record) {
    safeDir(path.dirname(registryFile));
    const temp = path.join(work,'registry.json');
    fs.writeFileSync(temp,JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
    fs.renameSync(temp,registryFile);
  }
  verify(readRegistry(game));
  // 只释放本次在工作目录中生成的可重建中间件。
  assert(path.dirname(work) === sourceDir && path.basename(work).startsWith('stage-'));
  fs.rmSync(work,{recursive:true,force:true});
}
