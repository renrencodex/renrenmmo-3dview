import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { hash, safePath, unreferencedFiles } from '../scripts/materials/catalog.mjs';
import { pack, decode, validate } from '../scripts/materials/glb.mjs';
import { checkFiles } from '../scripts/materials/verify.mjs';
import { cleanLibrary, planLibrary } from '../scripts/materials/clean.mjs';
import { readModelJSON } from '../server/material-paths.js';

function triangle() {
  const bin = Buffer.from(new Float32Array([
    0,0,0, 1,0,0, 0,1,0,
    1.001,0,0, 0,1,0, 0,0,1,
  ]).buffer);
  const gltf = {
    asset:{version:'2.0'}, scene:0, scenes:[{nodes:[0]}], nodes:[{mesh:0,name:'Triangle'}],
    buffers:[{byteLength:bin.length,uri:'data:application/octet-stream;base64,'+bin.toString('base64')}],
    bufferViews:[{buffer:0,byteLength:36},{buffer:0,byteLength:36,byteOffset:36}],
    accessors:[0,1].map(bufferView=>({bufferView,componentType:5126,type:'VEC3',count:3})),
    meshes:[{primitives:[{attributes:{POSITION:0,COLOR_0:1}}]}],
  };
  gltf.accessors[0].max = [16,16,16];
  return gltf;
}

test('standalone GLB keeps geometry, fixes bounds and clamps colors without changing its input', async () => {
  const gltf = triangle();
  const input = Buffer.from(JSON.stringify(gltf));
  const {bytes} = pack({extension:'.gltf',pack:'Test',path:'Test/sample.gltf'},input);
  assert.deepEqual(JSON.parse(input),gltf);
  assert.equal((await validate(bytes)).meshes,1);
  const decoded = decode(bytes);
  assert.equal(decoded.json.buffers[0].uri,undefined);
  assert.deepEqual(decoded.json.accessors[0].max,[1,1,0]);
  assert.equal(decoded.bin.readFloatLE(36),1);
  assert.throws(()=>decode(bytes.subarray(0,-1)),/header/);
});

test('offline tools use MATERIAL_ROOT and leave an organized library intact', t => {
  // Isolate the publication path as well as the source and all work caches.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'atlas-root-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  for (const name of ['scripts/materials', 'server', 'package.json']) {
    fs.cpSync(new URL('../'+name,import.meta.url),path.join(dir,name),{recursive:true});
  }
  fs.symlinkSync(path.resolve('node_modules'),path.join(dir,'node_modules'),'junction');
  fs.mkdirSync(path.join(dir,'original','Test'),{recursive:true});
  const input = path.join(dir,'original/Test/triangle.gltf');
  const data = JSON.stringify(triangle());
  fs.writeFileSync(input,data);
  const env = {...process.env};
  delete env.MATERIAL_ROOT;
  const run = command => execFileSync(process.execPath,['scripts/materials/store.mjs',command],{
    cwd:dir, env, encoding:'utf8', stdio:'pipe',
  });
  fs.writeFileSync(path.join(dir,'.env'),'MATERIAL_ROOT=./original\n');
  run('convert');
  assert.equal(fs.readFileSync(input,'utf8'),data);
  const store = path.join(dir,'material-store');
  const manifest = path.join(store,'.manifest.json');
  const initial = fs.readFileSync(manifest,'utf8');
  assert.equal(JSON.parse(initial).entries[0].output,'Test/triangle.glb');
  env.MATERIAL_ROOT = store;
  run('scan');
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'.material-work/scan.json'))).formats,{'.glb':1});
  run('convert');
  assert.equal(fs.readFileSync(manifest,'utf8'),initial);
  fs.renameSync(store,path.join(dir,'custom'));
  env.MATERIAL_ROOT = './custom';
  run('verify');
  run('clean');
  assert.equal(fs.existsSync(store),false);
  assert.equal(fs.readFileSync(path.join(dir,'custom/.manifest.json'),'utf8'),initial);
});

test('readback rejects same-size changes and out-of-store paths', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'atlas-verify-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const entry = {output:'pack.txt',sha256:hash('abc'),size:3};
  fs.writeFileSync(path.join(dir,entry.output),'xyz');
  await assert.rejects(checkFiles(dir,[entry],false),/Checksum mismatch/);
  assert.throws(()=>safePath(dir,'../private'),/outside store/);
  const file = path.join(dir,'invalid.glb');
  fs.writeFileSync(file,Buffer.alloc(20));
  assert.throws(()=>readModelJSON(file),/header/);
});

test('source coverage distinguishes spare copies of embedded data from undecodable buffers', () => {
  const files = [
    {path:'pack/model.gltf',sha:'model'},
    {path:'pack/model.bin',sha:'bin'},
    {path:'pack/other.bin',sha:'bin',size:4},
    {path:'pack/unused.bin',sha:'unknown',size:3},
  ];
  const entries = [{input:'pack/model.gltf',sha:'model',dependencies:{'pack/model.bin':'bin'}}];
  assert.deepEqual(unreferencedFiles(files,entries),[
    {input:'pack/other.bin',sha:'bin',size:4,duplicateOf:'pack/model.bin'},
    {input:'pack/unused.bin',sha:'unknown',size:3,duplicateOf:null},
  ]);
});

test('curation prefers complete animations and keeps different monster forms and collision geometry', () => {
  function candidate(file,animations=0) {
    return {input:file+'.gltf',output:file+'.glb',sha256:hash(file),stats:{animations}};
  }
  const flying = candidate('Ultimate Monsters/Flying/glTF/Demon',1);
  const complete = candidate('Ultimate Monsters/Flying/Blends/Demon',8);
  complete.input = complete.input.replace('.gltf','.blend');
  const big = candidate('Ultimate Monsters/Big/glTF/Demon',14);
  const main = candidate('Fantasy Props MegaKit[Pro]/Exports/glTF/Bag_2');
  const legacy = candidate('Fantasy Props MegaKit[Pro]/Exports/FBX (Unreal Engine)/Bag2');
  legacy.input = legacy.input.replace('.gltf','.fbx');
  const collider = candidate('Fantasy Props MegaKit[Pro]/Exports/FBX (Unity)/Collisions/Collision_Bag_2');
  const entries = [flying,complete,big,legacy,main,collider];
  const {chosen,paths} = planLibrary(entries);
  assert.equal(chosen.size,4);
  assert.equal(chosen.get('怪物/飞行/Demon.glb'),complete);
  assert.equal(paths.get(flying.output),'怪物/飞行/Demon.glb');
  assert.equal(chosen.get('怪物/大型/Demon.glb'),big);
  assert.equal(chosen.get('道具/容器/Bag_2.glb'),main);
  assert.equal(paths.get(legacy.output),paths.get(main.output));
  assert.ok(chosen.has('碰撞体/道具/Collision_Bag_2.glb'));
  assert.deepEqual(planLibrary(entries.reverse()).paths,paths);
});

test('curation merges identical data and retains distinct texture variants and license attribution', () => {
  const item = (output,value) => ({input:output,output,sha256:hash(value)});
  const images = [item('Pack/A/Map.png','a'),item('Pack/B/Map.png','b'),item('Pack/C/Map.png','a')];
  const docs = [item('Pack/License.txt','text'),item('Other/License.txt','text'),item('Pack/desktop.ini','system')];
  const {chosen,paths} = planLibrary([...images,...docs]);
  assert.equal(chosen.size,3);
  assert.equal(paths.get(images[0].output),paths.get(images[2].output));
  assert.notEqual(paths.get(images[0].output),paths.get(images[1].output));
  assert.equal(paths.get(docs[0].output),'资料/Other与Pack/License.txt');
  assert.equal(paths.get(docs[0].output),paths.get(docs[1].output));
  assert.ok(!paths.has(docs[2].output));

  const shared = item('A/Map.png','a');
  const combined = planLibrary([shared,...images]);
  assert.equal(combined.paths.get(images[0].output),combined.paths.get(shared.output));
  assert.equal(combined.paths.get(images[1].output),paths.get(images[1].output));
});

test('case differences alone do not merge models, even on a case-insensitive destination', () => {
  for (const dir of ['Extra Pack/', 'Fantasy Props MegaKit[Pro]/Exports/glTF/']) {
    const entries = ['Chest.glb', 'chest.glb'].map(name => ({
      input:dir+name, output:dir+name, sha256:hash(name), stats:{meshes:1},
    }));
    const {chosen,paths} = planLibrary(entries);
    assert.equal(chosen.size,2);
    assert.equal(new Set([...paths.values()].map(file=>file.toLowerCase())).size,2);
    for (const entry of entries) assert.equal(chosen.get(paths.get(entry.output)),entry);
  }
});

test('an interrupted stage can be retried without overwriting partial files or a completed library', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'atlas-retry-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const source = path.join(dir,'original');
  const stage = path.join(dir,'clean');
  const entry = {input:'Pack/Notes.txt',output:'Pack/Notes.txt',sha256:hash('abc'),size:3};
  fs.mkdirSync(path.join(source,'Pack'),{recursive:true});
  fs.writeFileSync(path.join(source,entry.output),'abc');
  fs.writeFileSync(path.join(source,'.manifest.json'),JSON.stringify({version:1,entries:[entry]}));
  fs.mkdirSync(stage);
  fs.writeFileSync(path.join(stage,'partial'),'left intact');

  await cleanLibrary(source,stage);
  const backup = fs.readdirSync(dir).find(name=>name.startsWith('clean-incomplete-'));
  assert.ok(backup);
  assert.equal(fs.readFileSync(path.join(dir,backup,'partial'),'utf8'),'left intact');
  assert.equal(fs.readFileSync(path.join(stage,'资料/Pack/Notes.txt'),'utf8'),'abc');
  await assert.rejects(cleanLibrary(source,stage),/Refusing to replace/);
});
