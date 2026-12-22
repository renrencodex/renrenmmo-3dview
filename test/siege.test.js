import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, BoxGeometry, Group, Mesh, Vector3 } from 'three';
import { SiegeModels, siegeLabels } from '../src/lib/siegeModels.ts';

test('两岸器械共用材质，同款重建复用几何，所有构件在铭牌下方，退场释放缓存', () => {
  const models = new SiegeModels();
  const geometry = new Set(), materials = new Set();
  for (const kind of Object.keys(siegeLabels)) {
    const west = models.create(kind,true), east = models.create(kind,false);
    const bounds = new Box3().setFromObject(west);
    assert.ok(bounds.min.y > -.065 && bounds.min.y < .05, kind);
    assert.ok(bounds.max.y <= siegeLabels[kind], kind);
    assert.equal(west.rotation.y,0);
    assert.equal(east.rotation.y,Math.PI);
    assert.ok(west.children.length <= (kind === 'ram' ? 5 : 3));
    assert.equal(west.children[0].geometry,models.create(kind,true).children[0].geometry);
    for (const mesh of [...west.children,...east.children]) {
      geometry.add(mesh.geometry);
      materials.add(mesh.material);
      assert.ok(mesh.geometry.index.count / 3 < 3500);
      for (const attr of ['normal','position','color']) assert.ok(mesh.geometry.getAttribute(attr).array.every(Number.isFinite));
    }
  }
  assert.equal(materials.size,1);
  assert.equal(geometry.size,17);
  let released = 0;
  for (const object of [...geometry,...materials]) object.addEventListener('dispose',()=>released++);
  models.dispose();
  assert.equal(released,geometry.size + materials.size);
});

test('箭矢、石弹由发射点运动到命中点，石弹越顶，攻城锤受悬链约束并回正', () => {
  const models = new SiegeModels(), from = new Vector3(6,2,1), to = new Vector3(-23,1,5);
  for (const k of ['tower','ballista','catapult']) {
    const fx = models.flight(k,from,to);
    const [projectile, impact] = fx.root.children;
    assert.ok(projectile.position.equals(from));
    assert.equal(impact.visible,false);
    fx.sample(fx.seconds / 2);
    assert.equal(projectile.position.x,-8.5);
    assert.ok(projectile.position.y > (k === 'catapult' ? 6 : 1.5));
    fx.sample(fx.seconds);
    assert.ok(projectile.position.equals(to));
    assert.equal(impact.visible,true);
    assert.equal(fx.sample(fx.seconds + .4),false);
  }
  for (const kind of ['ballista','catapult']) {
    const mount = models.create(kind,true);
    mount.position.copy(from);
    const fx = models.flight(kind,from,to,mount);
    const loaded = mount.getObjectByName('loaded'), moving = fx.root.children[0];
    assert.equal(loaded.visible,true);
    assert.equal(moving.visible,false);
    fx.sample(.28);
    assert.equal(loaded.visible,false);
    assert.equal(moving.visible,true);
    if (kind === 'catapult') assert.ok(mount.getObjectByName('arm').rotation.z < -.5);
    if (kind === 'ballista') assert.ok(mount.getObjectByName('string').scale.x < .6);
    assert.ok(!fx.sample(6));
    assert.equal(loaded.visible,true);
  }
  const ram = models.create('ram',false), head = ram.getObjectByName('head');
  const fx = models.flight('ram',from,to,ram);
  fx.sample(.45);
  assert.ok(head.position.x < 0);
  fx.sample(fx.seconds);
  assert.ok(head.position.x > 0);
  assert.ok(Math.abs(Math.hypot(head.position.x,1.91 - head.position.y) - .74) < .0001);
  fx.sample(3);
  assert.ok(head.position.distanceTo(new Vector3(0,1.17,0)) < .0001);
  models.dispose();
});

test('攻城锤推进、触碰目标表面并回位。车轮滚动，锤尖与命中点一致', () => {
  const models = new SiegeModels();
  for (const west of [true,false]) {
    const site = new Group(), ram = models.create('ram',west), target = new Group();
    const block = new Mesh(new BoxGeometry(2,2,2));
    site.position.set(12,0,3);
    site.add(ram);
    const offset = west ? 6 : -6;
    target.position.set(site.position.x+offset,1,site.position.z+2);
    target.add(block);
    const fx = models.flight('ram',site.position.clone().setY(1.35),target.position,ram,target);
    const head = ram.getObjectByName('head');
    const axles = ram.children.filter(o => o.name === 'wheels');
    assert.equal(axles.length,2);
    fx.sample(fx.seconds);
    assert.ok(fx.landed);
    const point = fx.root.children[0].position;
    assert.ok(Math.abs(point.x-site.position.x-Math.sign(offset)*5)<1e-5);
    const tip = head.localToWorld(new Vector3(2.17,0,0));
    assert.ok(tip.distanceTo(point)<1e-5);
    assert.ok(ram.position.length()>2);
    for (const pair of axles) assert.ok(Math.abs(pair.rotation.z*.4+ram.position.length())<1e-5);
    assert.ok(fx.sample(fx.seconds+.34));
    assert.ok(!fx.sample(2.6));
    assert.ok(ram.position.length()<1e-6);
    assert.ok(axles.every(o=>Math.abs(o.rotation.z)<1e-6));
    assert.equal(ram.rotation.y,west?0:Math.PI);
    block.geometry.dispose();
    block.material.dispose();
  }
  models.dispose();
});
