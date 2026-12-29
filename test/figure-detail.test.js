import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { Bone, Group, Matrix4, Skeleton, SkinnedMesh, Vector3 } from 'three';
import { bindClothing } from '../src/lib/equipmentFit.js';
import { fineEdge, fineWeight, fitHandPoint } from '../scripts/armor/figure-detail.mjs';
import { paintPortrait } from '../scripts/armor/figure-portrait.mjs';
import { bodyRecipes, normalize } from '../scripts/armor/registry.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const sha256 = data => createHash('sha256').update(data).digest('hex');
const registry = JSON.parse(read('generated/armor-v1.json'));

test('身体制作源完整登记，精修细分保护腰胯和大腿轮廓', () => {
  for (const file of bodyRecipes) {
    const normalized = normalize(read('scripts/armor/' + file));
    assert.equal(sha256(normalized), registry.recipes[file], file);
  }
  // 同长度边在脸颊、指尖及趾端可以细分，在参考体型的腰胯及大腿上不应细分。
  for (const sign of [-1,1]) {
    for (const [x,y,z,detail] of [[.03,1.65,.072,true],[.735,1.39,.02,true],[.09,.04,.12,true],
        [.12,1.08,.028,false],[.155,.98,.08,false],[.105,.735,.04,false]]) {
      const a = new Vector3(x * sign,y,z);
      const b = a.clone().add(new Vector3(.012 * sign,0,0));
      assert.equal(fineEdge(a,b),detail);
      assert.equal(fineEdge(b,a),detail);
      assert.equal(fineWeight(a)>0,detail);
    }
  }
});

test('左右手绕掌心收拢，手套只在绑定时贴合到人物指节', () => {
  for (const sign of [1,-1]) {
    const tip = new Vector3(sign*.8316,1.446,-.043);
    const joint = new Vector3(sign*.7276,1.446,-.042);
    const center = new Vector3(sign*.692,1.431,-.0516);
    assert(fitHandPoint(center).distanceTo(center) < 1e-10);
    assert(Math.abs(fitHandPoint(tip).x - sign*.816942)<1e-6);
    assert(Math.abs(fitHandPoint(tip).distanceTo(fitHandPoint(joint)) / tip.distanceTo(joint) - .895)<1e-7);
  }
  const root=new Group(),hand=new Bone(),source=new Bone();
  hand.name='hand_r';source.name=hand.name;
  hand.userData.gloveFit=[.895,.003,-.002,.001];
  root.add(hand);
  const mesh=new SkinnedMesh();
  mesh.bind(new Skeleton([source]));
  const old=mesh.skeleton.boneInverses[0];
  bindClothing(root,mesh);
  const fitted=new Vector3(0,.1,0).applyMatrix4(mesh.skeleton.boneInverses[0]);
  assert(fitted.distanceTo(new Vector3(.003,.0875,.001)) < 1e-9);
  assert.deepEqual(old.elements,new Matrix4().elements);
});

const pack = new URL('../material-store-extend/game-preview/',import.meta.url);
test('图鉴采用两款已登记女体、当前眉眼贴图和同一款成年披肩发', {
  skip:existsSync(new URL('equipment.json',pack)) ? false : '未安装职业装备预览包',
}, () => {
  const baseline = JSON.parse(read('generated/game-baseline.json')).models;
  assert.equal(sha256(readFileSync(new URL('hair_long.glb',pack))),baseline['hair/long.glb']);
  const portrait = new Map();
  paintPortrait((name,bytes)=>portrait.set(name,bytes));
  assert.equal(portrait.size,2);
  assert.equal(registry.figures.length,2);
  for (const {file,clips} of registry.figures) {
    const bytes = readFileSync(new URL(file,pack));
    assert.equal(sha256(bytes),registry.sources[file]);
    assert.equal(sha256(bytes),baseline['armor-v1/' + file]);
    const end = 20 + bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.subarray(20,end));
    assert.equal(gltf.animations.length,clips);
    const fitted = gltf.nodes.filter(n=>n.extras?.gloveFit);
    assert.equal(fitted.length,32);
    assert(fitted.every(n=>n.extras.gloveFit[0]===.895 && !n.scale));
    for (const [name,png] of portrait) {
      const image = gltf.images.find(entry=>entry.name===name);
      assert.equal(image.mimeType,'image/png');
      const view = gltf.bufferViews[image.bufferView];
      const start = end + 8 + (view.byteOffset ?? 0);
      assert.equal(sha256(bytes.subarray(start,start+view.byteLength)),sha256(png),file + ' ' + name);
    }
  }
});
