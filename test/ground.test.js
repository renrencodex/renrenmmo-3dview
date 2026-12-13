import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { Group, Texture } from 'three';
import { getMaterialRoot } from '../server/material-paths.js';
import { bakeGround, bakeSoles, groundSources } from '../scripts/ground.mjs';
import { mountedShoes, showGround } from '../src/lib/groundPreview.js';

test('绑定姿势下的脚底与靴底都有压痕，鞋底面积较大，图集留有透明边', async () => {
  const [body, boots] = groundSources.map(name => fs.readFileSync(path.join(getMaterialRoot(), name)));
  const { data, width, height } = await bakeSoles(body, boots);
  const weight = [0, 0];
  for (let i = 0; i < width * height; i++) {
    const x = i % width;
    if (x % (width/2) === 0 || x % (width/2) === width/2-1 || i < width || i >= width*(height-1))
      assert.equal(data[i*3], 0);
    weight[Number(x >= width/2)] += data[i*3];
  }
  assert.ok(weight[0] > 0 && weight[1] > weight[0]);
});

test('平坦底图不改变法线，无树叶时不产生落叶', () => {
  const flat = Buffer.alloc(256, 128);
  const { field, slabs } = bakeGround({ grass:flat, dirt:flat, stone:flat, leaves:Buffer.alloc(256) }, 16);
  for (let i = 0; i < 256; i++) {
    assert.equal(field[i*3], 128);
    assert.equal(field[i*3+1], 128);
    assert.deepEqual([...slabs.subarray(i*3, i*3+3)], [128,128,0]);
  }
});

test('鞋子加载失败或属于上一次搭配时预览裸足，重新装好才显示靴印', async () => {
  const floor = new Group(), staged = new Group(), previous = new Group();
  const slots = { Feet: 'boots.glb' }, paths = ['body.glb', slots.Feet];
  const shoes = new Group(), body = new Group();
  staged.add(body);
  previous.add(shoes);
  for (const [item, expected] of [[null, 0], [{ object: shoes }, 0], [{ object: shoes }, 1]]) {
    if (expected) staged.add(shoes);
    const feet = mountedShoes(staged, paths, [{ object: body }, item], slots);
    const preview = showGround(floor, 'dirt', true, Boolean(feet), { async loadAsync() { return new Texture(); } });
    assert.ok(await preview.ready);
    const prints = floor.children[0].children.find(child => child.isInstancedMesh);
    assert.equal(prints.geometry.getAttribute('stamp').getY(0), expected);
    preview.dispose();
  }
});

test('切地表只显示当前样本，鞋子控制印型，铺石没有足印', async () => {
  const floor = new Group();
  let freed = 0;
  const loader = { async loadAsync() {
    const map = new Texture();
    map.addEventListener('dispose', () => freed++);
    return map;
  } };
  const stale = showGround(floor, 'wet', false, true, loader);
  stale.dispose();
  assert.equal(await stale.ready, false);
  for (const [name, boots] of [['grass', false], ['dirt', true], ['stone', true]]) {
    const preview = showGround(floor, name, true, boots, loader);
    assert.ok(await preview.ready);
    assert.equal(floor.children.length, 1);
    const prints = floor.children[0].children.find(node => node.isInstancedMesh);
    if (name === 'stone') assert.equal(prints, undefined);
    else {
      const stamp = prints.geometry.getAttribute('stamp');
      assert.equal(stamp.getY(0), Number(boots));
      assert.equal(stamp.getX(0), -stamp.getX(1));
      assert.ok(prints.material.premultipliedAlpha);
    }
    preview.dispose();
    assert.equal(floor.children.length, 0);
  }
  assert.equal(freed, 24);
});
