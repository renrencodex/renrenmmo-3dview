import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { brotliCompressSync } from 'node:zlib';
import { decode, encode } from '../scripts/materials/glb.mjs';
import { splitClips, splitTextures } from '../scripts/materials/lite.mjs';
import { digest } from '../server/extension.js';
import { acceptsBrotli, imageURI, indexLite, liteSource, liteVersion, modelName } from '../server/lite.js';
import { modelUrl } from '../src/lib/assets.js';
import { createPreviewResources, resourceCache } from '../src/lib/previewResources.js';

const output = '道具/灯具/样本.glb';
const image = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA','base64');
const hash = digest(image);
const align = n => Math.ceil(n/4)*4;
function fixture() {
  const chunks = [Buffer.from([12,34,56,78]),image,Buffer.from([1]),Buffer.from([4,3,2,1])];
  let size = 0;
  const bufferViews = chunks.map(bytes => {
    const view = { buffer:0, byteOffset:size, byteLength:bytes.length };
    size += align(bytes.length);
    return view;
  });
  return encode({
    asset:{ version:'2.0' }, buffers:[{ byteLength:size }], bufferViews,
    accessors:[{bufferView:0,sparse:{indices:{bufferView:2},values:{bufferView:3}}}],
    images:[{bufferView:1,mimeType:'image/webp',extras:{note:'保留'}},{bufferView:1,mimeType:'image/webp'}],
    textures:[{source:0,sampler:0},{source:1}], samplers:[{}],
  },chunks,size);
}

test('拆图完整保留非贴图字节、采样器和稀疏索引，原图只需读指定范围', () => {
  const data = fixture();
  const { bytes, images } = splitTextures(output,data);
  assert.equal(images.size,1);
  assert.deepEqual(images.get(hash),image);
  const { json,bin } = decode(bytes);
  assert.deepEqual([...bin],[12,34,56,78,1,0,0,0,4,3,2,1]);
  assert.deepEqual(json.bufferViews.map(v => v.byteOffset),[0,4,8]);
  assert.deepEqual(json.accessors[0],{bufferView:0,sparse:{indices:{bufferView:1},values:{bufferView:2}}});
  assert.equal(json.images[0].extras.note,'保留');
  assert.deepEqual(json.extensionsRequired,['EXT_texture_webp']);
  assert.equal(json.textures[0].sampler,0);
  for (const [i,picture] of json.images.entries()) {
    assert.equal(picture.uri,imageURI(output,hash));
    assert.equal(new URL(picture.uri,'http://local' + modelUrl(output,true)).pathname,'/asset/%40lite/'+hash+'.webp');
    const [offset,length] = picture.extras.atlasRange;
    assert.deepEqual(data.subarray(offset,offset+length),image);
    assert.equal(picture.bufferView,undefined);
    assert.equal(json.textures[i].extensions.EXT_texture_webp.source,i);
    assert.equal(json.textures[i].source,undefined);
  }
  const bare = encode({buffers:[{byteLength:4}]}, [Buffer.alloc(4)],4);
  assert.equal(splitTextures(output,bare).bytes,bare);
  assert.equal(modelUrl('@preview/armor.glb',true),'/asset/%40preview/armor.glb');
});

test('快速预览只认当前原库、已索引模型和引用的两档图，摘要异常或软链接时逐件回退', t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(),'lite-test-'));
  t.after(() => fs.rmSync(root,{recursive:true,force:true}));
  const directory = path.join(root,'lite');
  const data = fixture();
  const entry = { output,sha256:digest(data),size:data.length,stats:{images:2} };
  const fileMap = new Map([[output,{extension:'.glb',size:data.length}]]);
  fs.writeFileSync(path.join(root,'.manifest.json'),JSON.stringify({version:2,entries:[entry]}));
  const {store} = liteSource(root);
  const index = (strict=false) => indexLite(root,fileMap,{directory,strict});
  assert.equal(index().models.size,0);
  fs.mkdirSync(directory);
  const files = {};
  function put(name,bytes) {
    fs.writeFileSync(path.join(directory,name),bytes);
    files[name] = {bytes:bytes.length,sha256:digest(bytes)};
  }
  const name = modelName(entry);
  const lite = splitTextures(output,data).bytes;
  put(name,lite);
  put(name+'.br',brotliCompressSync(lite));
  put(hash+'.1024.webp',image);
  put(hash+'.512.webp',image);
  put('a'.repeat(64)+'.512.webp',image);
  const manifest = value => fs.writeFileSync(path.join(directory,'manifest.json'),JSON.stringify({version:liteVersion,store:value,files}));
  manifest('错误原库');
  assert.equal(index().models.size,0);
  assert.throws(()=>index(true),/不匹配/);
  manifest(store);
  const good = index(true);
  assert.equal(good.models.size,1);
  assert.equal(good.textures.size,1);
  assert.deepEqual([...good.textures.get('@lite/'+hash+'.webp').keys()],[1024,512]);
  assert.equal(indexLite(root,new Map(),{directory}).textures.size,0);
  const small = path.join(directory,hash+'.512.webp');
  fs.writeFileSync(small,Buffer.alloc(image.length));
  assert.throws(()=>index(true),/校验失败/);
  assert.equal(index().models.size,0);
  fs.unlinkSync(small);
  fs.symlinkSync(hash+'.1024.webp',small);
  assert.equal(index().textures.size,0);
  assert.throws(()=>index(true),/大小不符|链接/);
});

test('Brotli 只在请求显式支持且没有禁用时使用', () => {
  for (const header of ['br','gzip, br, zstd','br; q=0.5','BR;Q=1.00']) assert.ok(acceptsBrotli(header));
  for (const header of [undefined,'','br;q=0','br; q=0.000, *','broom','br;q=1.1']) assert.ok(!acceptsBrotli(header));
});

test('同帧重装和多个使用者共享请求，最后一个订阅取消后停止网络传输', async () => {
  const cache = resourceCache(50);
  const a = new AbortController(), b = new AbortController(), c = new AbortController();
  let requests = 0, network;
  const task = Promise.withResolvers();
  const load = signal => { requests++; network = signal; return task.promise; };
  const first = cache.get('x',a.signal,load);
  a.abort();
  const second = cache.get('x',b.signal,load);
  const third = cache.get('x',c.signal,load);
  b.abort();
  await Promise.resolve();
  assert.equal(network.aborted,false);
  assert.equal(requests,1);
  task.resolve(Buffer.from('asset'));
  await assert.rejects(first,{name:'AbortError'});
  await assert.rejects(second,{name:'AbortError'});
  assert.equal((await third).toString(),'asset');
  const pending = cache.get('y',c.signal,signal => new Promise((_,reject) => {
    signal.addEventListener('abort',()=>reject(signal.reason));
  }));
  await Promise.resolve();
  c.abort();
  await assert.rejects(pending,{name:'AbortError'});
});

test('缓存按占用字节和数量淘汰，读取失败、过大资源和销毁后的值不复用', async () => {
  const signal = new AbortController().signal;
  const cache = resourceCache(5,2);
  const calls = [];
  const get = key => cache.get(key,signal,()=>{ calls.push(key); return Buffer.from(key); });
  await cache.get('fail',signal,()=>{ throw Error('网络异常'); }).catch(e=>assert.match(e.message,/网络异常/));
  for (const key of ['a','b','a','c','b','1234','c','abcdef','abcdef','fail']) await get(key);
  cache.clear();
  await get('fail');
  assert.deepEqual(calls,['a','b','c','b','1234','c','abcdef','abcdef','fail','fail']);
});

test('拆分通用动作后骨架与全部关键帧逐项一致，保留绑定矩阵并移除示范网格', async () => {
  const { getMaterialRoot,modelPath } = await import('../server/material-paths.js');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const { bindPose } = await import('../src/lib/retarget.ts');
  const data = fs.readFileSync(modelPath(path.join(getMaterialRoot(),'动作/UAL1.glb'),fs.existsSync));
  const parse = bytes => new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
  const source = await parse(data);
  const poses = bindPose(source.scene);
  assert.ok(poses.size > 0);
  const names = [];
  for (const [name,bytes] of splitClips(data)) {
    const {scene,animations} = await parse(bytes);
    assert.deepEqual(bindPose(scene),poses);
    assert.equal(scene.getObjectsByProperty('isMesh',true).length,0);
    assert.equal(animations.length,1);
    const [actual] = animations;
    const original = source.animations[names.length];
    assert.equal(name,original.name);
    assert.equal(actual.name,name);
    assert.equal(actual.duration,original.duration);
    assert.deepEqual(actual.tracks,original.tracks);
    names.push(name);
  }
  assert.deepEqual(names,source.animations.map(a=>a.name));
});

test('贴图解码失败不保留损坏响应，重试成功后每份材质仍有独立纹理对象', async t => {
  const resources = createPreviewResources(true);
  t.after(()=>resources.clear());
  const original = globalThis.Image;
  t.after(()=>{ if (original) globalThis.Image = original; else delete globalThis.Image; });
  let requests = 0;
  t.mock.method(globalThis,'fetch',async () => { requests++; return new Response(image); });
  globalThis.Image = class {
    width = 1;
    height = 1;
    async decode() { if (requests === 1) throw Error('解码失败'); }
  };
  const loader = resources.gameLoader(new AbortController().signal);
  await assert.rejects(loader.loadAsync('/texture.webp'),/解码失败/);
  const first = await loader.loadAsync('/texture.webp');
  const next = await loader.loadAsync('/texture.webp');
  assert.equal(requests,2);
  assert.notEqual(first,next);
  assert.equal(first.image,next.image);
  first.dispose();
  next.dispose();
});
