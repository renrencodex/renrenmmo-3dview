import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { NodeIO } from '@gltf-transform/core';
import { EXTTextureWebP } from '@gltf-transform/extensions';
import { getMaterialRoot } from '../server/material-paths.js';
import { selectOutfitPart } from '../scripts/outfit-parts.mjs';
import { mailParts } from '../scripts/professions.mjs';
import catalog from '../scripts/outfit-catalog.json' with { type:'json' };

const io = new NodeIO().registerExtensions([EXTTextureWebP]);
const root = getMaterialRoot();
const manifest = JSON.parse(fs.readFileSync(path.join(root,'.manifest.json')));
async function source(file) {
  const entry = manifest.entries.find(e => e.output === file && !e.duplicate);
  const bytes = fs.readFileSync(path.join(root,file));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256);
  return io.readBinary(bytes);
}
const meshes = doc => doc.getRoot().listNodes().filter(n => n.getMesh());
const first = doc => meshes(doc)[0].getMesh().listPrimitives()[0];
function triangles(doc) {
  const a = first(doc).getIndices().getArray(), result = [];
  for (let i=0; i<a.length; i+=3) result.push(a.slice(i,i+3).join('/'));
  assert.ok(result.length > 0);
  return result;
}

test('男女锁甲内衬与腰带恰好分完原有三角形，板甲腰带的缩放不改蒙皮', async () => {
  for (const sex of ['male','female']) {
    const file = mailParts(sex==='female').belt[0];
    const [original,chest,belt,plate] = await Promise.all(Array.from({length:4},()=>source(file)));
    selectOutfitPart(chest,sex+'_mail','chest');
    selectOutfitPart(belt,sex+'_mail','belt');
    selectOutfitPart(plate,sex+'_knight','belt');
    assert.deepEqual([...triangles(chest),...triangles(belt)].sort(),triangles(original).sort());
    assert.deepEqual(triangles(plate),triangles(belt));
    for (const doc of [chest,belt,plate]) {
      for (const key of ['JOINTS_0','WEIGHTS_0']) {
        assert.deepEqual(first(doc).getAttribute(key).getArray(),first(original).getAttribute(key).getArray());
      }
    }
    const v = first(original).getAttribute('POSITION');
    for (let i=0; i<v.getCount(); i++) v.setElement(i,[0,0,0]);
    assert.throws(()=>selectOutfitPart(original,sex+'_mail','belt'),/不完整/);
  }
});

test('游侠和法师腰带与上衣的节点互斥，含女法师适配的腰带与装饰', async () => {
  for (const bundle of ['male_ranger','female_ranger','male_wizard','female_wizard']) {
    const load = slot => {
      const name = catalog.bundles[bundle][slot];
      const sex = name.startsWith('Female_') ? '女' : '男';
      const style = name.includes('_Ranger_') ? '游侠' : '法师';
      return source('服装/部件/'+sex+'/'+style+'/'+name+'.glb');
    };
    const chest = await load('chest'), belt = await load('belt');
    selectOutfitPart(chest,bundle,'chest');
    selectOutfitPart(belt,bundle,'belt');
    assert.ok(meshes(chest).every(n => n.getSkin() && !n.getName().includes('_Body_Belt')));
    assert.equal(meshes(belt).length,2);
    assert.ok(meshes(belt).every(n => n.getSkin() && n.getName().includes('_Body_Belt')));
    assert.throws(()=>selectOutfitPart(chest,bundle,'belt'),/分件不完整/);
  }
});
