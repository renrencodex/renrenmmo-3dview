import assert from 'node:assert/strict';
import { Writable } from 'node:stream';
import test from 'node:test';
import { indexTextures, materialApiPlugin } from '../server/material-api.js';
import { assetUrl } from '../src/lib/assets.js';

let middleware;
materialApiPlugin().configureServer({ middlewares: { use(handler) { middleware = handler; } } });

function request(url, method = 'GET', headers = {}) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    const response = new Writable({ write(chunk, _, done) { chunks.push(Buffer.from(chunk)); done(); } });
    response.writeHead = (status, headers) => { response.status = status; response.headers = headers; };
    response.on('finish', () => resolve({ status: response.status, headers: response.headers, body: Buffer.concat(chunks) }));
    response.on('error', reject);
    middleware({ url, method, headers }, response, () => reject(new Error(`Unhandled URL: ${url}`)));
  });
}

test('catalog indexes every public material pack and configurator parts', async () => {
  const response = await request('/api/summary');
  const summary = JSON.parse(response.body);
  assert.equal(response.status, 200);
  assert.equal(summary.packs.length, 12);
  assert.ok(summary.total > 8000);
  assert.ok(summary.models > 4800);
  assert.equal(summary.config.characters.length, 4);
  assert.ok(summary.config.parts.length >= 60);
  assert.ok(summary.config.hair.length >= 30);
  assert.ok(summary.config.animationLibrary.clips.length >= 120);
  assert.ok(summary.config.animationLibrary.clips.includes('Idle_Loop'));
});

test('catalog search paginates and maps source files to model previews', async () => {
  const search = JSON.parse((await request('/api/assets?scope=model&pack=Medieval%20Weapons%20Pack%20by%20Quaternius&q=Sword&pageSize=2')).body);
  assert.equal(search.items.length, 2);
  assert.ok(search.total > 2);
  assert.ok(search.items.every(item => item.kind === 'model' && item.name.toLowerCase().includes('sword')));
  const source = JSON.parse((await request('/api/assets?scope=source&pack=Medieval%20Weapons%20Pack%20by%20Quaternius&q=Sword&pageSize=1')).body);
  assert.equal(source.items[0].kind, 'source');
  assert.ok(source.items[0].previewPath.endsWith('.fbx'));
});

test('PBR maps follow the same physical and aliased base colors as the preview', async () => {
  const { materialMaps } = JSON.parse((await request('/api/summary')).body).config;
  const props = 'Fantasy Props MegaKit[Pro]/Exports/';
  for (const dir of ['FBX', 'FBX (Unity)', 'OBJ']) {
    const maps = materialMaps[(props + dir + '/T_Trim_Metal_BaseColor.png').toLowerCase()];
    const folder = props + (dir === 'OBJ' ? 'OBJ' : 'glTF');
    assert.equal(maps.orm, folder + '/T_Trim_Metal_ORM.png');
    assert.equal(maps.normal, folder + '/T_Trim_Metal_Normal.png');
    assert.equal(maps.roughness, undefined);
  }
  const wood = materialMaps['medieval village megakit[source]/obj/t_woodtrim_basecolor.png'];
  assert.equal(wood.roughness, 'Medieval Village MegaKit[Source]/glTF/T_WoodTrim_Roughness.png');
  assert.equal(wood.orm, undefined);
  for (const [key, maps] of Object.entries(materialMaps)) {
    for (const path of Object.values(maps)) {
      assert.equal(path.split('/')[0].toLowerCase(), key.split('/')[0]);
      assert.ok(!path.startsWith('/') && !path.includes('..'));
    }
  }
});

test('missing or ambiguous companion maps are not guessed across directories or packs', () => {
  const files = [
    'Props/OBJ/a.obj', 'Props/A/Wood_BaseColor.png', 'Props/A/Wood_ORM.png',
    'Props/B/Wood_BaseColor.png', 'Props/B/Wood_ORM.png',
    'Props/OBJ/Iron_BaseColor.png', 'Props/A/Iron_ORM.png', 'Other/OBJ/Iron_ORM.png',
    'Props/OBJ/Stone_BaseColor.png', 'Props/OBJ/Stone_ORM.png', 'Props/OBJ/Stone_ORM.jpg',
  ].map(path => ({
    path, pack: path.split('/')[0], name: path.split('/').pop(),
    extension: path.slice(-4), kind: path.endsWith('.obj') ? 'model' : 'image',
  }));
  const { materialMaps } = indexTextures(files, new Map(files.map(file => [file.path.toLowerCase(), file])));
  assert.deepEqual(Object.keys(materialMaps).sort(), ['props/a/wood_basecolor.png', 'props/b/wood_basecolor.png']);
});

test('lowercase material keys cannot mix exports or packs differing only by case', () => {
  const files = [
    'Props/FBX/a.fbx', 'Props/Metals/Iron_BaseColor.png', 'props/Metals/Iron_ORM.png',
    'Props/Bark/Wood_BaseColor.png', 'Props/bark/Wood_Roughness.png',
    'Props/OBJ/a.obj', 'props/OBJ/b.obj',
    'Props/Stone/Tile_BaseColor.png', 'Props/Stone/Tile_ORM.png',
  ].map(path => ({
    path, pack: path.split('/')[0], name: path.split('/').pop(),
    extension: path.slice(-4), kind: path.endsWith('.png') ? 'image' : 'model',
  }));
  const { materialMaps } = indexTextures(files, new Map(files.map(file => [file.path.toLowerCase(), file])));
  assert.deepEqual(Object.keys(materialMaps).sort(), ['props/fbx/tile_basecolor.png', 'props/stone/tile_basecolor.png']);
});

test('each avatar has an independent read-only preview of the seven extra clips', async () => {
  const { config } = JSON.parse((await request('/api/summary')).body);
  const { rigs, variants, clips } = config.axeLibrary;
  assert.equal(config.axeLibrary.dominantHand, 'right');
  assert.equal(new Set([...config.animationLibrary.clips, ...clips.map(clip => clip.name)]).size, 127);
  const { fps } = config.axeLibrary;
  assert.deepEqual(clips.map(c => [c.name, c.duration * fps, c.impactFrames || []]), [
    ['Axe_2H_Idle', 90, []],
    ['Axe_2H_Chop', 30, [12]],
    ['Axe_2H_Woodcut', 48, []],
    ['Axe_2H_Swing', 35, [17]],
    ['Axe_2H_Heavy', 50, [26]],
    ['Axe_2H_Combo', 50, [12, 29]],
    ['Axe_2H_JumpChop', 50, [27]],
  ]);
  const jump = clips.find(clip => clip.name === 'Axe_2H_JumpChop');
  assert.equal(jump.label, '跳起竖劈');
  assert.deepEqual([jump.takeoffFrame, jump.landingFrame, jump.loop], [10, 28, false]);
  assert.equal(variants.length, 10);
  for (const variant of variants) {
    assert.ok(config.handItems.some(item => item.path === variant.path));
    assert.ok(variant.radii.r > 0 && variant.radii.l > 0);
  }
  const headers = { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'empty' };
  for (const { id } of config.characters) {
    const url = '/asset/' + rigs[id].path.split('/').map(encodeURIComponent).join('/');
    const result = await request(url, 'GET', { ...headers, range: 'bytes=0-3' });
    assert.equal(result.status, 206);
    assert.equal(result.body.toString(), 'glTF');
    assert.equal(result.headers['Content-Type'], 'model/gltf-binary');
    assert.equal((await request(url)).status, 403);
    assert.equal((await request(url + '?download=1', 'GET', headers)).status, 403);
    assert.equal((await request(url, 'POST', headers)).status, 405);
  }
  assert.equal((await request('/asset/%40animations/TwoHandAxe/manifest.json', 'GET', headers)).status, 404);
});

test('spell presets and their seven GLBs are available through read-only preview', async () => {
  const { config } = JSON.parse((await request('/api/summary')).body);
  const { rigs, variants, actions, clips, particles } = config.staffLibrary;
  assert.deepEqual(Object.keys(rigs).sort(), config.characters.map(c => c.id).sort());
  assert.equal(variants.length, 3);
  assert.equal(clips.length, 9);
  assert.equal(Object.keys(particles).length, 4);
  assert.deepEqual(actions.map(a => [a.name, a.duration]), [
    ['Staff_Idle', 3], ['Staff_Charge', 1.4], ['Staff_Fireball', 1.1],
    ['Staff_Channel', 2.7], ['Staff_Area', 2],
  ]);
  const names = [...config.animationLibrary.clips, ...config.axeLibrary.clips.map(c => c.name), ...actions.map(a => a.name)];
  assert.equal(new Set(names).size, 132);
  const headers = { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'empty' };
  for (const entry of [...Object.values(rigs), ...variants]) {
    const url = '/asset/' + entry.path.split('/').map(encodeURIComponent).join('/');
    const result = await request(url, 'GET', { ...headers, range: 'bytes=0-3' });
    assert.equal(result.status, 206);
    assert.equal(result.body.toString(), 'glTF');
    assert.equal(result.headers['Content-Disposition'], 'inline');
    assert.equal((await request(url)).status, 403);
    assert.equal((await request(url + '?download=1', 'GET', headers)).status, 403);
    assert.equal((await request(url, 'POST', headers)).status, 405);
  }
  assert.equal((await request('/asset/%40animations/Staff/manifest.json', 'GET', headers)).status, 404);
  assert.equal((await request('/asset/%40animations/Staff/..%2Fmanifest.json', 'GET', headers)).status, 404);
});

test('asset streaming resolves glTF case mismatch and rejects paths outside catalog', async () => {
  const path = 'Fantasy Props MegaKit[Pro]/Exports/glTF/Firepit.bin';
  const url = '/asset/' + path.split('/').map(encodeURIComponent).join('/');
  const browserHeaders = { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'empty' };
  const asset = await request(url, 'GET', browserHeaders);
  assert.equal(asset.status, 200);
  assert.ok(asset.body.length > 1000);
  assert.equal(asset.headers['Content-Disposition'], 'inline');
  assert.equal((await request(url, 'GET', { 'sec-fetch-site': 'none', 'sec-fetch-dest': 'document' })).status, 403);
  assert.equal((await request(url)).status, 403);
  assert.equal((await request(url + '?download=1', 'GET', browserHeaders)).status, 403);
  assert.equal((await request('/asset/Medieval%20Weapons%20Pack%20by%20Quaternius/Blends/Sword.blend', 'GET', browserHeaders)).status, 403);
  const denied = await request('/asset/..%2F..%2Fetc%2Fpasswd');
  assert.equal(denied.status, 404);
});

test('FBX and OBJ image references resolve inside the same pack with preview restrictions intact', async () => {
  const headers = { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'image', range: 'bytes=0-255' };
  const folder = 'Fantasy Props MegaKit[Pro]/Exports/';
  for (const [pack, dirs, filename] of [
    [folder, ['FBX', 'FBX (Unity)', 'FBX (Unreal Engine)'], 'T_Trim_Metal_Normal.png'],
    [folder, ['FBX'], 'T_Trim_Furniture_BaseColor.png'],
    ['Medieval Village MegaKit[Source]/', ['FBX', 'OBJ'], 'T_WoodTrim_BaseColor.png'],
    ['Stylized Nature MegaKit[Pro]/', ['FBX', 'OBJ'], 'Bark_BirchTree.png'],
  ]) {
    const original = await request(assetUrl(pack + 'glTF/' + filename), 'GET', headers);
    assert.equal(original.status, 206);
    for (const dir of dirs) {
      const alias = assetUrl(pack + dir + '/' + filename.toLowerCase());
      const preview = await request(alias, 'GET', headers);
      assert.equal(preview.status, 206, alias);
      assert.equal(preview.headers['Content-Type'], 'image/png');
      assert.deepEqual(preview.body, original.body);
      assert.equal((await request(alias)).status, 403);
      assert.equal((await request(alias + '?download=1', 'GET', headers)).status, 403);
    }
  }
  for (const path of [
    folder + 'FBX/Bark_BirchTree.png',
    folder + 'Unlisted/T_Trim_Metal_Normal.png',
    folder + 'FBX/Firepit.bin',
    folder + 'FBX/../T_Trim_Metal_Normal.png',
  ]) {
    assert.equal((await request(assetUrl(path), 'GET', headers)).status, 404, path);
  }
});
