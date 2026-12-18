import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Mesh, MeshStandardMaterial } from 'three';
import { gameFiles } from '../server/extension.js';
import { isleModels, referenceName } from '../server/preview-files.js';
import { channelAxes, riverDetails, smoothBanks } from '../src/lib/isleSurface.ts';
import { VEIN_SITES } from '../src/lib/isleScenery.ts';
import { assembleVein, silverOre } from '../src/lib/isleOre.ts';

test('河湾组合预览只取登记的成品，中央与侧脉共用矿石几何体', () => {
  assert.deepEqual(isleModels.map(referenceName), ['nature_rocks.glb', 'nature_plants.glb', 'props_camp.glb']);
  for (const file of [...isleModels.map(referenceName), 'item_refined_iron.glb']) assert.ok(gameFiles.includes(file));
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
