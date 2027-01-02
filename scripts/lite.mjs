// 独立制作或只读核对快速预览包。运行图鉴无需安装 Chromium。
import fs from 'node:fs';
import path from 'node:path';
import { brotliCompressSync, brotliDecompressSync, constants } from 'node:zlib';
import { validateBytes } from 'gltf-validator';
import { checkSeparateOutput, project, safePath, source, work } from './materials/catalog.mjs';
import { splitClips, splitTextures } from './materials/lite.mjs';
import { checkFormat, digest, gameDirectory, readExtension, readFile } from '../server/extension.js';
import { liteRoot } from '../server/material-paths.js';
import { indexLite, liteSource, liteVersion, modelName, motionLibrary, motionName, sizes } from '../server/lite.js';
import { walk } from '../server/material-files.js';

const verify = process.argv.includes('--check');
if (process.argv.slice(2).some(p => p !== '--check')) throw Error('仅支持 --check');
checkSeparateOutput(liteRoot);
checkSeparateOutput(work);
const root = fs.realpathSync(source);
const { store, models } = liteSource(root);
const files = [];
walk(root,files);
const fileMap = new Map(files.map(file => [file.path,file]));
const original = fs.existsSync(liteRoot);
if (original && (!fs.lstatSync(liteRoot).isDirectory() ||
    fs.readdirSync(liteRoot,{withFileTypes:true}).some(f => !f.isFile() ||
      !/^(?:manifest\.json|[a-f0-9]{64}\.(?:glb(?:\.br)?|(?:512|1024)\.webp))$/.test(f.name))))
  throw Error('快速预览目录包含非预览文件或链接，停止覆盖');

let temp, browser, page, current;
const textures = new Set(), records = new Map();
let target = liteRoot;
if (!verify) {
  fs.mkdirSync(work,{ recursive:true });
  temp = fs.mkdtempSync(path.join(work,'lite-'));
  target = path.join(temp,'next');
  fs.mkdirSync(target);
}

async function webp(data) {
  if (!browser) {
    const { chromium } = await import('playwright');
    browser = await chromium.launch();
    page = await browser.newPage({ serviceWorkers:'block' });
    await page.route('**/*',route => {
      const url = route.request().url();
      if (url === 'http://lite.local/') return route.fulfill({ contentType:'text/html',body:'<!doctype html>' });
      if (url === 'http://lite.local/input') return route.fulfill({ contentType:'application/octet-stream',body:current });
      return route.abort();
    });
    await page.goto('http://lite.local/');
  }
  current = data;
  const encoded = await page.evaluate(async sizes => {
    const source = await createImageBitmap(await (await fetch('/input')).blob(), { colorSpaceConversion:'none' });
    try {
      return await Promise.all(sizes.map(async size => {
        const scale = Math.min(1, size / Math.max(source.width, source.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1,Math.round(source.width * scale));
        canvas.height = Math.max(1,Math.round(source.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(source,0,0,canvas.width,canvas.height);
        return canvas.toDataURL('image/webp', .85).split(',')[1];
      }));
    } finally { source.close(); }
  }, sizes);
  current = null;
  return encoded.map(base64 => Buffer.from(base64,'base64'));
}

function put(name, data) {
  if (records.has(name)) return;
  const file = path.join(target, name);
  if (verify) {
    const actual = readFile(file);
    if (name.endsWith('.br') ? !brotliDecompressSync(actual, { maxOutputLength:data.length }).equals(data)
      : data && !actual.equals(data)) throw Error('回读不一致 ' + name);
    data = actual;
  } else {
    if (name.endsWith('.br')) data = brotliCompressSync(data, { params:{ [constants.BROTLI_PARAM_QUALITY]:5 } });
    fs.writeFileSync(file,data,{flag:'wx'});
  }
  checkFormat(name,data);
  records.set(name, { bytes:data.length, sha256:digest(data) });
}

function extra(file) {
  const data = readFile(file);
  put(digest(data) + '.glb.br',data);
}

async function processModel(entry) {
  const file = fileMap.get(entry.output);
  if (!file || file.size !== entry.size) throw Error('原库模型缺失或大小不符 ' + entry.output);
  const original = readFile(safePath(root, entry.output));
  if (digest(original) !== entry.sha256) throw Error('原库模型摘要不符 ' + entry.output);
  const { bytes, images } = splitTextures(entry.output, original);
  const name = modelName(entry);
  if (images.size) put(name,bytes);
  put(name + '.br',bytes);
  if (entry.output === motionLibrary) {
    for (const [clip,bytes] of splitClips(original)) {
      const filename = motionName(entry,clip);
      put(filename,bytes);
      put(filename+'.br',bytes);
      if (verify) await validateGLB(clip,bytes);
    }
  }
  for (const [hash,image] of images) {
    if (textures.has(hash)) continue;
    const variants = verify ? [] : await webp(image);
    sizes.forEach((size,i) => put(hash + '.' + size + '.webp', variants[i]));
    textures.add(hash);
  }
  if (verify && images.size) await validateGLB(entry.output,bytes,images);
}

async function validateGLB(label, bytes, images) {
  const report = await validateBytes(bytes,{ maxIssues:0, externalResourceFunction:async uri => {
    const hash = /([a-f0-9]{64})\.webp$/.exec(uri)?.[1];
    if (!images?.has(hash)) throw Error('未知图片');
    return readFile(path.join(target,hash+'.1024.webp'));
  } });
  if (report.issues.numErrors) throw Error(label + ' 校验失败 ' +
    report.issues.messages.find(issue => issue.severity === 0)?.message);
}

try {
  let count = 0;
  for (const entry of models.values()) {
    await processModel(entry);
    if (++count % 100 === 0) console.log('已处理模型',count,'独立贴图',textures.size);
  }
  const animationRoot = path.join(project,'generated/animations');
  for (const file of fs.readdirSync(animationRoot,{ recursive:true }))
    if (file.endsWith('.glb')) extra(safePath(animationRoot,file));
  for (const name of readExtension(root).game.keys())
    if (name.endsWith('.glb')) extra(safePath(gameDirectory,name));

  const manifest = { version:liteVersion, store, files:Object.fromEntries([...records].sort(([a],[b])=>a.localeCompare(b))) };
  const index = path.join(target,'manifest.json');
  if (verify) {
    const actual = JSON.parse(readFile(index));
    if (actual.store !== store || actual.version !== liteVersion || Object.keys(actual.files).length !== records.size ||
        fs.readdirSync(target).length !== records.size+1 ||
        [...records].some(([name,record])=>actual.files[name]?.bytes !== record.bytes || actual.files[name].sha256 !== record.sha256))
      throw Error('快速预览清单与当前原库、动作库或游戏成品不符，请重新生成');
  } else fs.writeFileSync(index, JSON.stringify(manifest,null,2)+'\n', {flag:'wx'});
  indexLite(root,fileMap,{ directory:target,strict:true });
  if (!verify) {
    const old = path.join(temp,'previous');
    if (original) fs.renameSync(liteRoot,old);
    try { fs.renameSync(target,liteRoot); }
    catch (error) {
      if (original) fs.renameSync(old,liteRoot);
      throw error;
    }
    if (original) fs.rmSync(old,{recursive:true});
  }
  const size = [...records.values()].reduce((sum,file)=>sum+file.bytes,0);
  console.log(verify ? '快速预览校验通过' : '快速预览生成完成',models.size,'个模型，',textures.size,'组贴图，',(size/1048576).toFixed(2),'MiB');
} finally {
  await browser?.close();
  if (temp && !fs.existsSync(path.join(temp,'previous'))) fs.rmSync(temp,{recursive:true,force:true});
}
