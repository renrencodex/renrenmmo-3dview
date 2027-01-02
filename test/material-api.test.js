import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Writable } from 'node:stream';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { previewFiles, groundFiles } from '../server/preview-files.js';
import { indexTextures, materialApiPlugin } from '../server/material-api.js';
import { assetUrl, modelUrl } from '../src/lib/assets.js';
import { decode } from '../scripts/materials/glb.mjs';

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

const catalog = JSON.parse((await request('/api/summary')).body);
const migrated = !catalog.kinds.source;
const clean = catalog.packs.some(p=>p.name === '人物');

test('custom material paths stay private without hiding a same-named build directory', async t => {
  const project = fileURLToPath(new URL('../', import.meta.url));
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-dist-'));
  t.after(() => fs.rmSync(outDir, {recursive:true,force:true}));
  fs.mkdirSync(path.join(outDir,'test'));
  fs.writeFileSync(path.join(outDir,'test/bundle.js'), '/* built */');

  // Use this test directory as a fixture under the Vite project root.
  const previous = process.env.MATERIAL_ROOT;
  let plugin;
  try {
    process.env.MATERIAL_ROOT = './test';
    plugin = (await import('../server/material-api.js?custom')).materialApiPlugin();
  } finally {
    if (previous === undefined) delete process.env.MATERIAL_ROOT;
    else process.env.MATERIAL_ROOT = previous;
  }
  for (const hook of ['configureServer','configurePreviewServer']) {
    let handle;
    plugin[hook]({config:{root:project,build:{outDir}},middlewares:{use(handler){handle = handler;}}});
    const status = url => {
      let result;
      handle({url,method:'GET'}, {writeHead(code){result = code;}, end(){}}, () => { result = 'next'; });
      return result;
    };
    assert.equal(status('/test/material-api.test.js'),403);
    assert.equal(status('/%74est/material-api.test.js?raw'),403);
    assert.equal(status('/@fs/'+path.join(project,'test/material-api.test.js')),403);
    assert.equal(status('/test/bundle.js'),hook === 'configureServer' ? 403 : 'next');
    assert.equal(status('/test-other/file.js'),'next');
    for (const relative of ['manifest.json', 'game-preview/equipment.json', 'audio/title.mp3', 'thumbnails/test.webp']) {
      assert.equal(status('/material-store-extend/' + relative), 403);
      assert.equal(status('/material-store%2dextend%2F' + relative + '?raw'), 403);
      assert.equal(status('/@fs/' + path.join(project, 'material-store-extend', relative)), 403);
    }
    assert.equal(status('/material-store-extend.zip'), 403);
    assert.equal(status('/.material-work/material-store-extend.zip'), 403);
  }
});

test('catalog indexes every public material pack and configurator parts', async () => {
  const response = await request('/api/summary');
  const summary = JSON.parse(response.body);
  assert.equal(response.status, 200);
  assert.equal(summary.packs.length, 12);
  if (migrated) {
    if (clean) {
      assert.equal(summary.models,1457);
      assert.equal(summary.kinds.image,431);
      assert.equal(summary.kinds.document,16);
      assert.equal(summary.config.animationLibrary.path,'动作/UAL1.glb');
      assert.equal(summary.packs.find(p=>p.name==='碰撞体').models,438);
    } else assert.ok(summary.models >= 5165);
    assert.equal(summary.total, summary.models + summary.kinds.image + summary.kinds.document);
    assert.equal(summary.formats.find(item=>item.name === '.glb').count, summary.models);
    assert.equal(summary.config.parts.length, 64);
    assert.equal(summary.config.outfits.length, 12);
    assert.equal(summary.config.hair.length, 32);
    if (summary.config.equipment) assert.equal(summary.config.handItems.length, 34);
    assert.ok(summary.config.handItems.every(item => item.itemId || item.dedicated || item.shield || item.bowTier));
    assert.ok(summary.config.handItems.every(item => item.path.endsWith('.glb')));
  } else {
    assert.ok(summary.total > 8000);
  }
  if (!clean) assert.ok(summary.models > 4800);
  assert.deepEqual(summary.config.characters.map(c => c.id), [
    'Regular_Male', 'Regular_Female', 'Teen_Male', 'Teen_Female', 'Superhero_Male', 'Superhero_Female',
  ]);
  for (const c of summary.config.characters) {
    assert.ok(c.full.includes(c.id + '_FullBody'));
    if (c.head) assert.ok(c.head.includes(c.id + '_OnlyHead'));
    else assert.ok(c.id.startsWith('Superhero'));
  }
  assert.ok(summary.config.parts.length >= 60);
  assert.ok(summary.config.hair.length >= 30);
  assert.ok(summary.config.animationLibrary.clips.length >= 120);
  assert.ok(summary.config.animationLibrary.clips.includes('Idle_Loop'));
});

test('catalog search paginates and maps source files to model previews', async () => {
  const pack = encodeURIComponent(clean ? '装备' : 'Medieval Weapons Pack by Quaternius');
  const search = JSON.parse((await request('/api/assets?scope=model&pack='+pack+'&q=Sword&pageSize=2')).body);
  assert.equal(search.items.length, 2);
  assert.ok(search.total > 2);
  assert.ok(search.items.every(item => item.kind === 'model' && item.name.toLowerCase().includes('sword')));
  const source = JSON.parse((await request('/api/assets?scope=source&pack=Medieval%20Weapons%20Pack%20by%20Quaternius&q=Sword&pageSize=1')).body);
  if (migrated) {
    assert.equal(source.total, 0);
    const query = clean ? '中世纪装备/Sword.glb' : 'Blends/Sword.glb';
    const converted = JSON.parse((await request('/api/assets?scope=model&q='+encodeURIComponent(query))).body);
    assert.ok(converted.items.some(item => item.previewPath === item.path));
    return;
  }
  assert.equal(source.items[0].kind, 'source');
  assert.ok(source.items[0].previewPath.endsWith('.fbx'));
});

test('PBR maps follow the same physical and aliased base colors as the preview', async () => {
  if (migrated) {
    const headers = { 'sec-fetch-site':'same-origin', 'sec-fetch-dest':'empty' };
    const paths = clean ? ['道具/容器/Barrel_Apples.glb'] : ['FBX', 'FBX (Unity)', 'OBJ', 'glTF']
      .map(dir=>'Fantasy Props MegaKit[Pro]/Exports/' + dir + '/Barrel_Apples.glb');
    for (const file of paths) {
      const {json} = decode((await request(assetUrl(file), 'GET',headers)).body);
      assert.ok(json.images.length && json.images.every(image=> image.bufferView != null && !image.uri));
      assert.ok(json.materials.some(material=>material.normalTexture && material.pbrMetallicRoughness.metallicRoughnessTexture));
    }
    return;
  }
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

test('each avatar has an independent read-only preview of the twenty-nine melee clips', async () => {
  const { config } = JSON.parse((await request('/api/summary')).body);
  const { rigs, variants, clips } = config.axeLibrary;
  assert.equal(config.axeLibrary.dominantHand, 'right');
  assert.equal(new Set([...config.animationLibrary.clips, ...clips.map(clip => clip.name)]).size, 149);
  const { fps } = config.axeLibrary;
  assert.deepEqual(clips.map(c => [c.name, c.duration * fps, c.impactFrames || []]), [
    ['Axe_2H_Idle', 90, []],
    ['Axe_2H_Chop', 30, [12]],
    ['Axe_2H_Woodcut', 48, []],
    ['Axe_2H_Swing', 35, [17]],
    ['Axe_2H_Heavy', 50, [26]],
    ['Axe_2H_Combo', 50, [12, 29]],
    ['Axe_2H_JumpChop', 50, [27]],
    ['Axe_2H_Run', 28, []],
    ['Axe_2H_RunLeanL', 28, []],
    ['Axe_2H_RunLeanR', 28, []],
    ['Axe_2H_RunLeft', 28, []],
    ['Axe_2H_RunRight', 28, []],
    ['Axe_2H_RunBack', 28, []],
    ['Axe_1H_Idle', 75, []],
    ['Axe_1H_Run', 28, []],
    ['Axe_1H_RunLeft', 28, []],
    ['Axe_1H_RunRight', 28, []],
    ['Axe_1H_RunBack', 28, []],
    ['Axe_1H_Rest', 40, []],
    ['Axe_1H_Enter', 75, []],
    ['Axe_1H_Exit', 65, []],
    ...['Blade', 'Hammer'].flatMap(prefix => ['', 'Left', 'Right', 'Back'].map(side =>
      [prefix + '_1H_Run' + side, 28, []])),
  ]);
  const jump = clips.find(clip => clip.name === 'Axe_2H_JumpChop');
  assert.equal(jump.label, '跳起竖劈');
  assert.deepEqual([jump.takeoffFrame, jump.landingFrame, jump.loop], [10, 28, false]);
  assert.equal(variants.length, 11);
  for (const variant of variants) {
    assert.equal(config.handItems.some(item => item.path === variant.path), !variant.path.includes('Pickaxe'));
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

test('人物动作只允许同源预览五个指定的纯骨骼文件', async () => {
  const { humanLibrary } = catalog.config;
  assert.equal(humanLibrary.length,250);
  const files = new Set(humanLibrary.map(c => c.path));
  assert.equal(files.size,5);
  const headers = { 'sec-fetch-site':'same-origin', 'sec-fetch-dest':'empty' };
  for (const file of files) {
    const url = '/asset/'+file.split('/').map(encodeURIComponent).join('/');
    const result = await request(url,'GET',{ ...headers, range:'bytes=0-3' });
    assert.equal(result.status,206);
    assert.equal(result.body.toString(),'glTF');
    assert.equal((await request(url)).status,403);
    assert.equal((await request(url+'?download=1','GET',headers)).status,403);
  }
  for (const name of ['manifest.json','other.glb','..%2Fmanifest.json'])
    assert.equal((await request('/asset/%40animations/Human/'+name,'GET',headers)).status,404);
});

test('spell presets and their nine GLBs are available through read-only preview', async () => {
  const { config } = JSON.parse((await request('/api/summary')).body);
  const { rigs, variants, actions, clips, particles } = config.staffLibrary;
  assert.deepEqual(Object.keys(rigs).sort(), config.characters.map(c => c.id).sort());
  assert.equal(variants.length, 3);
  assert.equal(clips.length, 10);
  assert.equal(Object.keys(particles).length, 4);
  assert.deepEqual(actions.map(a => [a.name, a.duration]), [
    ['Staff_Idle', 3], ['Staff_Run', 28/30], ['Staff_Charge', 1.4], ['Staff_Fireball', 1.1],
    ['Staff_Channel', 2.7], ['Staff_Area', 2],
  ]);
  const names = [...config.animationLibrary.clips, ...config.axeLibrary.clips.map(c => c.name), ...actions.map(a => a.name)];
  assert.equal(new Set(names).size, 155);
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
  const path = clean ? '道具/照明与炉火/Firepit.glb' : 'Fantasy Props MegaKit[Pro]/Exports/glTF/Firepit.' + (migrated ? 'glb' : 'bin');
  const url = '/asset/' + path.split('/').map(encodeURIComponent).join('/');
  const browserHeaders = { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'empty' };
  const asset = await request(url, 'GET', browserHeaders);
  assert.equal(asset.status, 200);
  assert.ok(asset.body.length > 1000);
  assert.equal(asset.headers['Content-Disposition'], 'inline');
  assert.equal((await request(url, 'GET', { 'sec-fetch-site': 'none', 'sec-fetch-dest': 'document' })).status, 403);
  assert.equal((await request(url)).status, 403);
  assert.equal((await request(url + '?download=1', 'GET', browserHeaders)).status, 403);
  assert.equal((await request('/asset/Medieval%20Weapons%20Pack%20by%20Quaternius/Blends/Sword.blend', 'GET', browserHeaders)).status, migrated ? 404 : 403);
  const denied = await request('/asset/..%2F..%2Fetc%2Fpasswd');
  assert.equal(denied.status, 404);
});

test('shared and legacy image references resolve inside the same pack with preview restrictions intact', async () => {
  const headers = { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'image', range: 'bytes=0-255' };
  if (migrated) {
    const file = catalog.config.parts[0].path;
    const preview = await request(modelUrl(file),'GET',{ 'sec-fetch-site':'same-origin' });
    const full = await request(assetUrl(file),'GET',{ 'sec-fetch-site':'same-origin' });
    assert.ok(full.body.length > preview.body.length);
    const {json} = decode(preview.body);
    assert.ok(json.skins.length && json.images.length);
    for (const image of json.images) {
      const url = new URL(image.uri,'http://localhost' + modelUrl(file)).pathname;
      const res = await request(url,'GET',headers);
      assert.equal(res.status,206);
      assert.equal(res.headers['Content-Type'],'image/png');
    }
    assert.equal((await request(modelUrl(file))).status,403);
    assert.equal((await request(modelUrl(file)+'&download=1','GET',headers)).status,403);
    assert.equal((await request(modelUrl(file),'PUT',headers)).status,405);
    for (const privatePath of ['.manifest.json','.preview/'+file+'.shared','../.material-work/scan.json']) {
      assert.equal((await request('/asset/'+encodeURIComponent(privatePath),'GET',headers)).status,404);
    }
    const scanPath = fileURLToPath(new URL('../.material-work/scan.json', import.meta.url));
    for (const url of ['/material-store/'+file, '/@fs'+scanPath, '/%6Daterial-store/.manifest.json?raw']) {
      assert.equal((await request(url)).status,403);
    }
    return;
  }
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

test('游戏角色和地表预览分别限制到 42 张与 6 张贴图，缺包时保留原素材模式', async () => {
  const headers = { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'image' };
  assert.equal(new Set(previewFiles).size, 42);
  assert.equal(new Set([...previewFiles, ...groundFiles]).size, 48);
  assert.equal(typeof catalog.config.groundPreview, 'boolean');
  assert.equal(typeof catalog.config.gamePreview, 'boolean');
  const file = previewFiles[0];
  assert.equal((await request('/generated/game-preview/' + file)).status, 403);
  assert.equal((await request(assetUrl('@preview/manifest.json'), 'GET', headers)).status, 404);
  assert.equal((await request(assetUrl('@preview/equipment.json'), 'GET', headers)).status, 404);
  assert.equal((await request(assetUrl('@preview/shield-grips.json'), 'GET', headers)).status, 404);
  for (const name of [...previewFiles, ...groundFiles]) {
    const url = assetUrl('@preview/' + name);
    const result = await request(url, 'GET', headers);
    if (!(groundFiles.includes(name) ? catalog.config.groundPreview : catalog.config.gamePreview)) {
      assert.equal(result.status, 404);
      continue;
    }
    assert.equal(result.status, 200);
    assert.equal(result.headers['Content-Type'], 'image/webp');
    assert.equal(result.body.toString('ascii', 8, 12), 'WEBP');
    assert.equal((await request(url)).status, 403);
    assert.equal((await request(url + '?download=1', 'GET', headers)).status, 403);
  }
});

test('optional audio previews use an isolated, read-only index and allow same-origin ranges', async () => {
  const response = await request('/api/audio');
  assert.equal(response.status, 200);
  assert.equal((await request('/api/audio', 'POST')).status, 405);
  const { tracks, error } = JSON.parse(response.body);
  const headers = { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'audio' };
  for (const name of ['catalog.json', 'index.html', 'seven-bridges.zip', 'notListed.wav', '../raw/sample.wav']) {
    assert.equal((await request('/asset/%40audio%2F' + encodeURIComponent(name), 'GET', headers)).status, 404);
  }
  assert.equal((await request('/.material-work/audio/listen/title.mp3')).status, 403);
  assert.equal((await request('/%2ematerial-work/audio/listen/catalog.json')).status, 403);
  if (!tracks.length) {
    assert.match(error, /尚未安装|不完整/);
    return;
  }
  assert.equal(error, undefined);
  for (const [ext, mime] of [['.mp3', 'audio/mpeg'], ['.wav', 'audio/wav']]) {
    const track = tracks.find(t => t.file.endsWith(ext));
    assert.ok(track);
    const url = assetUrl('@audio/' + track.file);
    const head = await request(url, 'HEAD', headers);
    assert.equal(head.status, 200);
    assert.equal(head.body.length, 0);
    assert.equal(head.headers['Content-Type'], mime);
    assert.equal(head.headers['Content-Length'], track.bytes);
    assert.equal(head.headers['Content-Disposition'], 'inline');
    const part = await request(url, 'GET', { ...headers, 'sec-fetch-dest': 'empty', range: 'bytes=2-5' });
    assert.equal(part.status, 206);
    assert.equal(part.headers['Content-Range'], 'bytes 2-5/' + track.bytes);
    assert.equal(part.body.length, 4);
    assert.equal((await request(url, 'GET', { ...headers, range: 'bytes=-6' })).body.length, 6);
    for (const range of ['bytes=' + track.bytes + '-', 'bytes=4-0', 'bytes=0-1,4-5']) {
      assert.equal((await request(url, 'GET', { ...headers, range })).status, 416);
    }
    assert.equal((await request(url, 'POST', headers)).status, 405);
    assert.equal((await request(url + '?download=1', 'GET', headers)).status, 403);
    assert.equal((await request(url, 'HEAD', { host: 'atlas', referer: 'https://atlas/' })).status, 200);
    for (const bad of [{}, { ...headers, 'sec-fetch-site': 'cross-site' }, { ...headers, 'sec-fetch-dest': 'document' },
      { ...headers, 'sec-fetch-dest': 'image' }, { host: 'atlas', referer: 'https://other/' }]) {
      assert.equal((await request(url, 'GET', bad)).status, 403);
    }
  }
});

test('图鉴可用中文、ID 和多关键词查找文件及关联工作区', { skip:!clean }, async () => {
  assert.equal(catalog.apiVersion,2);
  const search = async q => JSON.parse((await request('/api/assets?' + new URLSearchParams({ q }))).body);
  assert.equal((await search('青铜剑 sword')).items[0].path,'道具/工具/Sword_Bronze.glb');
  assert.equal((await search('灰脊狼')).items[0].path,'动物/Wolf.glb');
  assert.equal((await search('knight_blade_1')).items[0].names.includes('见习佩剑'),true);
  assert.equal((await search('Staff_Run')).related[0].href,'?motion=Staff_Run');
  assert.ok((await search('神圣壁垒')).related.some(link => link.href.includes('skill=bastion')));
  assert.ok((await search('裂隙追风弓')).related.some(link => link.href.includes('tier=7')));
  const visible = JSON.parse((await request('/api/assets?omitCollision=1')).body);
  assert.equal(visible.total,catalog.models - catalog.packs.find(p => p.name === '碰撞体').models);
  assert.ok((await search('碰撞体')).total > 0);
  assert.equal(JSON.parse((await request('/api/assets?path=..%2Fpackage.json')).body).total,0);
  const { animationLibrary } = catalog.config;
  for (const clip of animationLibrary.clips) {
    assert.ok(animationLibrary.labels[clip],clip);
    assert.ok(animationLibrary.durations[clip] > 0,clip);
  }
});

test('缩略图仅支持已登记的同源预览', async () => {
  const headers = { 'sec-fetch-site':'same-origin','sec-fetch-dest':'image' };
  assert.equal((await request('/asset/%40thumb/not-indexed.webp','GET',headers)).status,404);
  assert.equal((await request('/.material-work/thumbnails/test.webp')).status,403);
  const thumbnail = catalog.config.characters.find(item => item.thumbnail)?.thumbnail;
  if (!thumbnail) return; // 可选缓存缺失时客户端显示占位图标
  const url = assetUrl(thumbnail);
  const head = await request(url,'HEAD',headers);
  assert.equal(head.status,200);
  assert.equal(head.headers['Content-Type'],'image/webp');
  assert.equal((await request(url)).status,403);
  assert.equal((await request(url+'?download','GET',headers)).status,403);
  assert.equal((await request(url,'POST',headers)).status,405);
});

test('职业原件按游戏当前的模型和节点反查，保留跨职业共用部件', async t => {
  if (!catalog.config.equipment) return t.skip('未安装职业预览包');
  const query = async (profession, q = '') => JSON.parse((await request('/api/assets?' +
    new URLSearchParams({ usage:'clothing', profession, q, pageSize:100 }))).body).items;
  const warrior = await query('adventurer');
  // 拾荒者皮甲只引用上衣，游侠护肩不再随胸甲进入战士的原件列表。
  assert.equal(warrior.length,22);
  assert.ok(!warrior.some(f => f.stem.includes('_Ranger_Acc_Pauldron')));
  const shoulders = await query('mage','cloth_shoulders_1');
  assert.equal(shoulders.length,2);
  assert.ok(shoulders.every(f => f.stem.includes('_Ranger_Acc_Pauldron')));
  const belt = await query('adventurer','mail_belt_1');
  assert.equal(belt.length,2);
  assert.ok(belt.every(f => f.stem.endsWith('_Knight_Body_Cloth')));
  assert.ok(!warrior.some(f => /Wizard_(Body|Legs)|Knight_(Body_Armor|Head_Armet)/.test(f.stem)));
  const chest = await query('adventurer','pioneer_chest');
  assert.equal(chest.length,2);
  assert.ok(chest.every(f => f.stem.endsWith('_Knight_Body_Cloth') && f.names.includes('拓荒者锁甲')));
  assert.equal((await query('mage','pioneer_chest')).length,0);
  assert.equal((await query('knight','Knight_Head_Armet')).length,2);
  for (const role of catalog.config.equipment.classes) {
    const shared = await query(role.id,'scavenger_hands');
    assert.equal(shared.length,2);
    assert.ok(shared.every(f => f.stem.endsWith('_Wizard_Arms')));
  }
});

test('装备与道具分开索引，只允许固定的职业预览文件', async t => {
  const { equipment, handItems } = catalog.config;
  if (!equipment) return t.skip('未安装职业预览包');
  const headers = { 'sec-fetch-site':'same-origin', 'sec-fetch-dest':'empty' };
  const query = async params => JSON.parse((await request('/api/assets?pageSize=100&' + params)).body);
  assert.equal((await query('usage=weapon')).total,34);
  assert.equal((await query('usage=clothing')).total,76);
  assert.equal((await query('usage=equipment')).total,110);
  assert.equal((await query('usage=prop')).total,364);
  const props = (await query('usage=prop&q=Potion')).items;
  assert.ok(props.length && props.every(p => !handItems.some(hand => hand.path === p.path)));
  assert.ok(handItems.some(hand => hand.name === 'Sword_Bronze'));
  assert.equal((await query('usage=weapon&profession=archer&q=Bow')).total,6);
  assert.equal((await query('usage=weapon&profession=knight&q=Bow')).total,0);
  assert.equal((await query('usage=weapon&profession=knight&q=Shield')).total,5);
  assert.equal((await query('usage=prop&profession=archer')).total,0);
  for (const file of ['equipment.json','item_potion.glb','../atlas/manifest.json','human_male_fake.glb']) {
    assert.equal((await request(assetUrl('@preview/' + file),'GET',headers)).status,404);
  }
  for (const file of ['item_blade_1.glb','item_mage_staff_7.glb','female_ranger.glb','pistol_3.webp']) {
    const url = assetUrl('@preview/' + file);
    assert.equal((await request(url,'GET',headers)).status,200);
    assert.equal((await request(url + '?download=1','GET',headers)).status,403);
    assert.equal((await request(url,'POST',headers)).status,405);
    assert.equal((await request(url)).status,403);
  }
});

test('详情只在安装对应成品时提供切换，成品沿用同源预览限制', async () => {
  const headers = { 'sec-fetch-site':'same-origin', 'sec-fetch-dest':'empty' };
  for (const [source,file] of [['人物/发型/女/Hair_Bob.glb','hair_bob.glb'],['道具/照明与炉火/CandleStick.glb','item_candle.glb']]) {
    const data = JSON.parse((await request('/api/assets?path=' + encodeURIComponent(source))).body);
    const item = data.items.find(a => a.path === source);
    if (!item) continue;
    const url = assetUrl('@preview/' + file);
    const result = await request(url,'GET',headers);
    if (result.status === 404) {
      assert.equal(item.gamePath,undefined);
      continue;
    }
    assert.equal(result.status,200);
    assert.equal(item.gamePath,'@preview/' + file);
    assert.equal(decode(result.body).json.asset.version,'2.0');
    assert.equal((await request(url)).status,403);
    assert.equal((await request(url+'?download=1','GET',headers)).status,403);
  }
  assert.equal((await request(assetUrl('@preview/hair_fake.glb'),'GET',headers)).status,404);
});

test('快速预览沿用同源只读限制、可单独取原图，缺包时仍使用共享预览', {skip:!migrated}, async () => {
  const file = catalog.config.parts[0].path;
  const url = modelUrl(file,true);
  const headers = { 'sec-fetch-site':'same-origin', 'sec-fetch-dest':'empty' };
  const http = (path,extra={}) => request(path,'GET',{...headers,...extra});
  const br = { 'accept-encoding':'gzip, br' };
  const plain = await http(url);
  assert.equal(plain.status,200);
  assert.equal(plain.headers['Content-Encoding'],undefined);
  assert.equal((await request(url)).status,403);
  // 没有 Fetch Metadata 的浏览器也要核对预览页来源。
  const same = { host:'atlas:4173',referer:'https://atlas:4173/?view=assets' };
  const other = { ...same,referer:'https://other.test/' };
  assert.equal((await request(url,'HEAD',same)).status,200);
  for (const referer of [other.referer,'https://atlas:4174/','ftp://atlas:4173/','无效来源'])
    assert.equal((await request(url,'HEAD',{ ...same,referer })).status,403);
  assert.equal((await http(url+'&download=1')).status,403);
  assert.equal((await request(url,'POST',headers)).status,405);
  for (const path of ['/material-store-lite/manifest.json', '/material-store%2dlite%2Fmanifest.json?raw',
    '/@fs/'+fileURLToPath(new URL('../material-store-lite/manifest.json',import.meta.url)), '/material-store-lite.zip']) {
    assert.equal((await request(path)).status,403);
  }
  assert.equal((await http(assetUrl('@lite/'+'0'.repeat(64)+'.webp'))).status,404);
  assert.equal((await http(assetUrl('@lite/manifest.json'))).status,404);
  if (!catalog.config.litePreview) {
    assert.deepEqual(plain.body,(await http(modelUrl(file))).body);
    return;
  }
  const { brotliDecompressSync } = await import('node:zlib');
  const { digest } = await import('../server/extension.js');
  const packed = await http(url,br);
  assert.equal(packed.headers['Content-Encoding'],'br');
  assert.equal(packed.headers.Vary,'Accept-Encoding');
  assert.deepEqual(brotliDecompressSync(packed.body),plain.body);
  const head = await request(url,'HEAD',{...headers,...br});
  assert.equal(head.headers['Content-Length'],packed.body.length);
  assert.equal(head.body.length,0);
  assert.equal((await http(url,{'accept-encoding':'br;q=0'})).headers['Content-Encoding'],undefined);
  const raw = await http(assetUrl(file),br);
  assert.equal(raw.headers['Content-Encoding'],undefined);
  const {json} = decode(plain.body);
  assert.ok(json.images.length && json.skins.length);
  for (const {uri,extras} of json.images) {
    const texture = new URL(uri,'http://localhost'+url).pathname;
    const [offset,len] = extras.atlasRange;
    const original = await http(assetUrl(file),{ ...br,range:'bytes='+offset+'-'+(offset+len-1) });
    assert.equal(original.status,206);
    assert.equal(original.headers['Content-Encoding'],undefined);
    assert.deepEqual(original.body,raw.body.subarray(offset,offset+len));
    assert.equal(texture,'/asset/%40lite/'+digest(original.body)+'.webp');
    for (const size of [512,1024]) {
      const image = await http(texture+'?size='+size);
      assert.equal(image.status,200);
      assert.equal(image.headers['Content-Type'],'image/webp');
      assert.equal(image.body.toString('ascii',8,12),'WEBP');
    }
    assert.equal((await http(texture+'?size=2048')).status,404);
    assert.equal((await request(texture,'HEAD',same)).status,200);
    assert.equal((await request(texture,'HEAD',other)).status,403);
    assert.equal((await http(texture+'?download')).status,403);
    assert.equal((await request(texture,'GET',{'sec-fetch-site':'cross-site'})).status,403);
    assert.equal((await request(texture,'DELETE',headers)).status,405);
  }
  for (const path of [catalog.config.animationLibrary.path,catalog.config.humanLibrary[0].path]) {
    const animation = assetUrl(path);
    const compressed = await http(animation,br);
    assert.equal(compressed.headers['Content-Encoding'],'br');
    assert.deepEqual(brotliDecompressSync(compressed.body),(await http(animation)).body);
    const range = await http(animation,{ ...br,range:'bytes=0-3' });
    assert.equal(range.status,206);
    assert.equal(range.headers['Content-Encoding'],undefined);
    assert.equal(range.body.toString(),'glTF');
  }
});

test('按需动作只读取通用库里实际存在的片段，装配库和任意路径不能借用该接口', {skip:!clean}, async () => {
  const library = catalog.config.animationLibrary;
  const url = (file,name) => modelUrl(file,true)+'&clip='+encodeURIComponent(name);
  const headers = { 'sec-fetch-site':'same-origin', 'accept-encoding':'br' };
  for (const clip of ['../Idle_Loop','','未知动作','Axe_2H_Combo']) {
    assert.equal((await request(url(library.path,clip),'GET',headers)).status,404);
  }
  assert.equal((await request(url(catalog.config.parts[0].path,'Idle_Loop'),'GET',headers)).status,404);
  const idle = url(library.path,'Idle_Loop');
  const response = await request(idle,'GET',headers);
  if (!library.perClip) {
    assert.equal(response.status,404);
    return;
  }
  const { brotliDecompressSync } = await import('node:zlib');
  assert.equal(response.status,200);
  assert.equal(response.headers['Content-Encoding'],'br');
  const {json} = decode(brotliDecompressSync(response.body));
  assert.deepEqual(json.animations.map(a=>a.name),['Idle_Loop']);
  assert.equal(json.meshes,undefined);
  assert.equal((await request(idle)).status,403);
  assert.equal((await request(idle+'&download=1','GET',headers)).status,403);
  assert.equal((await request(idle,'POST',headers)).status,405);
});
