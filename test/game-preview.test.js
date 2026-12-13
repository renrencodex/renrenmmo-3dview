import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, NoColorSpace, Texture } from 'three';
import { gameMaterials, showGameMaterials } from '../src/lib/gamePreview.js';

function avatar() {
  const part = name => new Mesh(new PlaneGeometry(), new MeshStandardMaterial({ name, map: new Texture() }));
  const skin = part('MI_Superhero_Female'), chest = part('MI_Knight'), shoes = part('MI_Knight');
  const sleeves = part('MI_Regular_Female'), noble = part('MI_Noble');
  const entries = gameMaterials(new Group().add(skin), [chest, shoes, noble, sleeves], 'Superhero_Female');
  const originals = entries.map(e => e.material);
  const check = () => entries.forEach(({mesh}, i) => assert.equal(mesh.material, originals[i]));
  return { skin, chest, shoes, noble, sleeves, entries, check };
}

function textures() {
  const sent = [], freed = [];
  return {
    sent, freed,
    async loadAsync(path) {
      sent.push(path);
      const t = new Texture();
      t.addEventListener('dispose', () => freed.push(path));
      return t;
    },
  };
}

test('游戏高清和流畅各自使用发布材质，同套服装只加载一次，退出后恢复原材质', async () => {
  const { skin, chest, shoes, noble, sleeves, entries, check } = avatar();
  assert.equal(entries.length, 4);
  const raw = noble.material;
  for (const high of [true, false]) {
    const loader = textures();
    const view = showGameMaterials(entries, high, 4, loader);
    check();
    assert.equal(await view.ready, true);
    assert.equal(loader.sent.length, high ? 6 : 4);
    assert.equal(chest.material.map, shoes.material.map);
    assert.equal(chest.material.map.name, (high ? '' : 'low_') + 'T_Knight_BaseColor');
    assert.equal(chest.material.map.colorSpace, SRGBColorSpace);
    assert.equal(chest.material.aoMap, chest.material.metalnessMap);
    assert.equal(chest.material.aoMap.colorSpace, NoColorSpace);
    assert.equal(skin.material.map.anisotropy, high ? 4 : 2);
    assert.equal(skin.material.metalnessMap, null);
    assert.equal(skin.material.aoMap?.name, high ? 'skin_superhero_female_ORM' : undefined);
    assert.equal(skin.material.aoMap, skin.material.roughnessMap);
    assert.equal(skin.material.normalMap?.name, high ? 'skin_superhero_female_Normal' : undefined);
    assert.equal(skin.material.aoMapIntensity, 0.55);
    assert.equal(sleeves.material.color.getHex(), skin.material.color.getHex());
    assert.equal(noble.material, raw);
    view.dispose();
    check();
    await Promise.resolve();
    assert.deepEqual(loader.freed.sort(), loader.sent.sort());
  }
});

test('部分贴图失败时释放整组，迟到请求不能污染新画质', async () => {
  const { entries, check, skin } = avatar();
  const failed = textures();
  const broken = showGameMaterials(entries, true, 8, {
    loadAsync: path => path.includes('Knight_ORM') ? Promise.reject(Error('missing')) : failed.loadAsync(path),
  });
  await assert.rejects(broken.ready, /missing/);
  check();
  assert.deepEqual(failed.freed.sort(), failed.sent.sort());
  const slow = textures();
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const old = showGameMaterials(entries, true, 8, {
    loadAsync: async path => { await gate; return slow.loadAsync(path); },
  });
  old.dispose();
  const next = showGameMaterials(entries, false, 8, textures());
  await next.ready;
  const low = skin.material;
  release();
  assert.equal(await old.ready, false);
  assert.equal(skin.material, low);
  assert.deepEqual(slow.freed.sort(), slow.sent.sort());
  next.dispose();
  check();
});
