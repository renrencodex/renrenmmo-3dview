import assert from 'node:assert/strict';
import test from 'node:test';
import { Color, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, Texture, TextureLoader, Vector3, Vector4 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createIsleFraming } from '../src/lib/isleCamera.js';
import { dayPeriod, valleySky, VALLEY_DAY_MS, VALLEY_NOON_MS } from '../src/lib/valleyClock.ts';
import { ValleyLight, WindowLights } from '../src/lib/valleyLight.ts';
import { CampEffects, doorway } from '../src/lib/campEffects.ts';
import { gameFiles } from '../server/extension.js';
import { isleModels, referenceName } from '../server/preview-files.js';
import { channelAxes, riverDetails, smoothBanks } from '../src/lib/isleSurface.ts';
import { VEIN_BEDS, VEIN_SITES, mineDebris } from '../src/lib/isleScenery.ts';
import { assembleVein, silverOre, veinBed, veinGem, seamPoint } from '../src/lib/isleOre.ts';

test('河湾组合预览只取登记的成品，中央与侧脉共用矿石几何体', () => {
  assert.deepEqual(isleModels.map(referenceName), ['nature_rocks.glb', 'nature_plants.glb', 'props_camp.glb', 'nature_trees.glb', 'props_core.glb',
    'village_exteriors.glb', 'props_smith.glb', 'props_market.glb']);
  for (const file of [...isleModels.map(referenceName), 'item_refined_iron.glb','item_iron_ore.glb','item_raw_gem.glb','pickaxe_bronze.glb']) assert.ok(gameFiles.includes(file));
  assert.equal(new Set(VEIN_SITES.map(([id]) => id)).size, 5);
  const mineral = new Mesh(undefined, new MeshStandardMaterial({name: 'Pink'}));
  const source = new Group().add(mineral);
  silverOre(source);
  assert.equal(mineral.material.color.getHex(), 0xb7d7eb);
  for (const core of [true, false]) {
    const vein = assembleVein(source, core);
    assert.equal(vein.children.length, core ? 3 : 2);
    for (const part of vein.children) assert.equal(part.children[0].geometry, mineral.geometry);
  }
  assert.equal(source.parent, null);
});

test('两股水流沿各自河心分流再汇合，平滑水线保留岸格，水草不长到岛上', () => {
  const size = 80, spans = new Uint16Array(size * 4), layers = new Uint8Array(size ** 2 * 4);
  for (let z = 0; z < size; z++) {
    spans.set(z >= 18 && z < 62 ? [20, 32, 48, 60] : [28, 52, 0, 0], 4 * z);
    for (let x = 0; x < size; x++) {
      const [a, b, c, d] = spans.subarray(4*z, 4*z+4);
      layers[4*(z*size+x)+3] = ((x >= a && x < b) || (x >= c && x < d)) ? 156 : 99;
    }
  }
  const [west, east] = channelAxes(spans, size);
  assert.equal(west[0], east[0]);
  assert.equal(west[40], 26);
  assert.equal(east[40], 54);
  assert.equal(west[79], east[79]);
  const before = layers.slice();
  smoothBanks(layers, size);
  assert.notDeepEqual(layers, before);
  assert.ok(layers.every((v,i) => (v > 127) === (before[i] > 127)));
  const wet = (x,z) => layers[4*(z*size+x)+3] > 127;
  const detail = riverDetails(spans, size, wet, () => .1);
  assert.ok(detail.length > 0);
  assert.ok(detail.every(({position:[x,,z]}) => wet(Math.floor(x),Math.floor(z))));
});

test('生境图给植被、湿岸和反射提供一致的世界坐标', async () => {
  const {environmentField,treeGrowth} = await import('../src/lib/ecology.ts');
  const terrain = new Uint8Array(48*48);
  for (let z=0;z<48;z++) terrain[48*z+4]=1;
  const sample = () => environmentField({size:48,seed:53,terrain,bridges:[],
    obstacles:[{kind:'tree',x:17,z:21,w:1,d:1,h:6}]},
    {Water:1,Road:2,Forest:3}, {Marsh:1,Pine:2,Grove:3,Canyon:4,Rift:5,Waste:6});
  const field=sample(), trunk=(21*48+17)*4;
  assert.deepEqual(field,sample());
  assert.ok(field.cover[4*5]>field.cover[4*27]);
  assert.ok(field.cover[trunk+1]>200 && field.mirrors[trunk]>100);
  assert.deepEqual(treeGrowth(7,11,53,'Pine_4',true,false),treeGrowth(7,11,53,'Pine_4',true,false));
});

test('整点前后月影连续，日出在东，黄昏在西，水面和视野共用同一时刻', () => {
  const light = new ValleyLight();
  const river = { sky: { value: new Color() }, orb: { value: new Vector4() } };
  const moments = [150000, VALLEY_NOON_MS, 2550000, 3150000];
  assert.deepEqual(moments.map(t => dayPeriod(t).name), ['黎明', '白昼', '黄昏', '夜晚']);
  for (const t of moments) {
    const sky = valleySky(t);
    light.apply(sky);
    light.focus(-35, 76);
    light.reflect(river);
    assert.ok(light.sun.position.distanceTo(light.sun.target.position) > 60);
    assert.equal(light.sun.position.x, -35 + sky.x * 60);
    assert.equal(light.sun.position.z, 76 + sky.z * 60);
    assert.ok(river.sky.value.equals(light.water));
    assert.deepEqual(river.orb.value.toArray(), [sky.x, sky.z, sky.night, sky.twilight]);
    assert.ok(light.ambient.intensity > .9 && light.sun.intensity > .75);
    assert.equal(light.lamps, sky.lamps);
  }
  assert.ok(valleySky(moments[0]).x > 1 && valleySky(moments[2]).x < -1);
  const before = valleySky(VALLEY_DAY_MS - 1), after = valleySky(1);
  assert.ok(Math.hypot(before.x-after.x,before.z-after.z) < .00001);
  assert.equal(after.lamps, 1);
  assert.equal(valleySky(VALLEY_NOON_MS).lamps, 0);
});

test('外墙暖光只替换玻璃，一种原材质共用一个副本，进屋用的原件保留', () => {
  const panes = new WindowLights();
  const glass = new MeshStandardMaterial({name:'MI_WindowGlass',transparent:true,opacity:.3});
  const frame = new MeshStandardMaterial({name:'wood'});
  const a = new Mesh(undefined, [glass,frame]), b = new Mesh(undefined,glass);
  panes.update(1);
  panes.bind(new Group().add(a,b));
  assert.equal(b.material,a.material[0]);
  assert.equal(a.material[1],frame);
  assert.notEqual(b.material,glass);
  assert.equal(glass.opacity,.3);
  assert.equal(glass.emissive.getHex(),0);
  assert.ok(b.material.opacity>.8 && b.material.emissiveIntensity>1);
  panes.update(0);
  assert.equal(b.material.emissiveIntensity,0);
  assert.equal(b.material.opacity,glass.opacity);
  let freed=0;
  b.material.addEventListener('dispose', () => freed++);
  panes.dispose();
  assert.equal(freed,1);
});

test('门灯、铁匠摊、野外营火共用一盏局部光，流畅画质还看得到火苗', t => {
  t.mock.method(TextureLoader.prototype,'load',()=>new Texture());
  const scene = new Scene();
  const house = {x:0,z:-5,w:5,d:5,door:'south'};
  const fire = {id:'hearth',kind:'hearth',x:15,z:2};
  const stand = {id:'smith',kind:'smith',x:30,z:2};
  const effects = new CampEffects(scene,[fire],name=>name,[house]);
  const body = new Group();
  effects.addLantern(stand,body);
  effects.addLantern(stand,new Group());
  const lights = [], sprites = [];
  scene.traverse(o => { if(o.isPointLight)lights.push(o); if(o.isSprite)sprites.push(o); });
  assert.equal(lights.length,1);
  const [local] = lights, burning = new Set([fire.id]);
  assert.equal(local.castShadow,false);
  assert.deepEqual(doorway(house),{x:2,y:1.48,z:.18});
  effects.update(2,1,.1,false,burning,1);
  assert.ok(local.visible && local.intensity>0 && local.position.x===2);
  effects.update(15,2,.1,false,new Set(),1);
  assert.equal(local.intensity,0);
  assert.equal(local.visible,true);
  effects.update(15,2,.1,false,burning,1);
  assert.ok(local.intensity>0 && local.position.x===15);
  effects.update(15,2,.1,true,burning,1);
  assert.equal(local.intensity,0);
  assert.equal(local.visible,true);
  assert.equal(sprites.filter(s=>s.visible&&s.position.x<20).length,1);
  effects.update(30,2,.1,false,burning,1);
  assert.ok(body.visible && local.intensity>0 && local.position.x===body.position.x);
  effects.update(30,2,.1,false,burning,0);
  assert.equal(local.intensity,0);
  assert.equal(local.visible,true);
  assert.ok(!sprites.some(s=>s.visible&&s.position.x>20));
  effects.update(100,2,.1,false,burning,1);
  assert.equal(body.visible,false);
  assert.equal(local.intensity,0);
  assert.equal(local.visible,true);
  effects.dispose();
  assert.equal(scene.children.length,0);
});

test('矿床让出近侧落镐点，碎石不挡住操作位，过滤碎石不改变后续的随机序列', () => {
  const x=23, z=48;
  for (const mine of ['normal','rich']) {
    const site={x,z,at:{x:x-1,z},mine,rockHeight:2};
    const bed=veinBed(site);
    assert.equal(bed.x,x+.32);
    assert.equal(bed.height,1.45);
    assert.ok(seamPoint(site).x < bed.x-bed.scale*.5);
  }
  const source=new Group();
  const gem=veinGem(source);
  assert.equal(source.position.length(),0);
  assert.equal(gem.scale.y,.75);
  for (const core of [true,false]) {
    let seed=17, count=0;
    const rand=()=>{ count++; return (seed=seed*16807%2147483647)/2147483647; };
    const at=z+1+(core?VEIN_BEDS.core:VEIN_BEDS.refined).d/2;
    for (let i=0;i<32;i++) {
      const debris=mineDebris(x,z,core,rand);
      assert.ok(debris.length>10);
      for (const p of debris) assert.ok(Math.hypot(p.x-x,p.z-at)-Math.hypot(p.width,p.depth)/2>=.59);
    }
    assert.equal(count,(core ? 164 : 27)*4*32);
  }
});

test('河谷预览转屏保持手动旋转、平移和缩放，碰到远近限制后转回仍恢复原构图', () => {
  const camera = new PerspectiveCamera(43, 390 / 844);
  const controls = new OrbitControls(camera);
  controls.minDistance = 3;
  controls.maxDistance = 66;
  const frame = createIsleFraming(controls);
  const aim = new Vector3(23, 1.05, 120);
  controls.target.copy(aim);
  camera.position.copy(aim).add(new Vector3(1, 2.55, 6.2));
  frame('两岸矿脉', true);
  assert.ok(Math.abs(controls.getDistance() - Math.hypot(1, 2.55, 6.2) * 1.04 * 844 / 390) < 1e-6);
  aim.add(new Vector3(.5, 0, -.7));
  controls.target.copy(aim);
  const direction = new Vector3(-1, .6, .8).normalize();
  const resize = aspect => {
    camera.aspect = aspect;
    frame('两岸矿脉');
    assert.ok(controls.target.distanceTo(aim) < 1e-6);
    assert.ok(camera.position.clone().sub(aim).normalize().distanceTo(direction) < 1e-6);
  };
  camera.position.copy(aim).addScaledVector(direction, 9);
  controls.update();
  for (const [aspect, distance] of [[390 / 844, 3], [844 / 390, 66], [390 / 844, 9]]) {
    resize(aspect);
    camera.position.copy(aim).addScaledVector(direction, distance);
    controls.update();
    resize(1 / aspect);
    const scale = Math.max(1, 1.04 * aspect) / Math.max(1, 1.04 / aspect);
    assert.ok(Math.abs(controls.getDistance() - Math.min(66, Math.max(3, distance * scale))) < 1e-6);
    resize(aspect);
    assert.ok(Math.abs(controls.getDistance() - distance) < 1e-6);
  }
  camera.position.copy(aim).addScaledVector(direction, 8);
  frame('村屋灯火', true);
  assert.ok(Math.abs(controls.getDistance() - 8 * 1.34 * 844 / 390) < 1e-6);
});
