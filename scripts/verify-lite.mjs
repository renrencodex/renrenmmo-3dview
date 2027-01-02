// 只测已启动的预览服务，不写素材库，不触发重建索引。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const args = process.argv.slice(2);
const relay = args.includes('--relay');
const cloud = relay || args.includes('--cloud');
const base = args.find(a => !a.startsWith('--')) || 'http://127.0.0.1:4173/';
const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
const page = await browser.newPage({ viewport:{width:1160,height:740} });
page.setDefaultTimeout(45000);
const errors = [], requests = [];
page.on('pageerror',e => errors.push(e.message));
page.on('console',m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('response',r => {
  const url = decodeURIComponent(r.url());
  if (r.status() >= 400) errors.push(r.status() + ' ' + url);
  if (!url.includes('/asset/') || url.includes('/asset/@thumb/')) return;
  requests.push({url,bytes:Number(r.headers()['content-length']),status:r.status(),encoding:r.headers()['content-encoding']});
});
const el = selector => page.locator(selector);
const choose = name => page.getByRole('button',{name,exact:true}).first().click();
const go = params => page.goto(new URL('?' + new URLSearchParams(params),base).href);
const time = async () => Number(await el('[aria-label="动作进度"]').inputValue());
const transferred = () => requests.reduce((sum,r)=>sum+r.bytes,0)/1048576;
const reset = () => { requests.length = 0; };
async function ready() {
  await el(cloud ? '.cloud-video:visible' : '.stage canvas').waitFor();
  await page.waitForTimeout(250);
  await el('.stage-loading').waitFor({state:'hidden'});
  await page.waitForTimeout(180);
  assert.deepEqual(await el('.stage-error').allTextContents(),[]);
  assert.deepEqual(errors,[]);
}

async function local() {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:50,downloadThroughput:1250000,uploadThroughput:625000});
  await page.addInitScript(() => {
    const frame = () => {
      if (!document.querySelector('.timeline:not([disabled])') || document.querySelector('.stage-loading'))
        return requestAnimationFrame(frame);
      window.controlsAt = performance.now();
      requestAnimationFrame(() => { window.paintedAt = performance.now(); });
    };
    requestAnimationFrame(frame);
  });
  await go({render:'local'});
  await page.waitForFunction(()=>window.paintedAt);
  await ready();
  const elapsed = await page.evaluate(() => {
    const files = performance.getEntriesByType('resource').filter(r => r.name.includes('/asset/') && !r.name.includes('thumb'));
    const start = files[0].startTime;
    return [Math.max(...files.map(r=>r.responseEnd)),window.controlsAt,window.paintedAt].map(t=>((t-start)/1000).toFixed(2));
  });
  assert.ok(requests.some(r=>r.url.endsWith('?size=1024')));
  assert.ok(requests.filter(r=>r.url.includes('.glb')).every(r=>r.encoding === 'br'));
  assert.ok(transferred() < 2,'首屏传输超过 2 MiB，请核对快速预览包和代理 Brotli 设置');
  console.log('默认骑士',transferred().toFixed(3),'MiB。10 Mbps 下从首个素材请求到传输结束、控件就绪、下一次刷新分别耗时',elapsed.join(' / '),'秒');
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
  await choose('暂停');
  await page.waitForTimeout(200);
  const at = await time();
  reset();
  await el('button[aria-label^="移除"][aria-label*="围巾"]').click();
  await ready();
  assert.deepEqual(requests,[]);
  await choose('原始精度');
  await ready();
  assert.ok(requests.length > 0 && requests.every(r=>r.status === 206 && r.url.endsWith('.glb')));
  assert.ok(Math.abs(await time()-at)<.01);
  console.log('卸围巾零重复传输，原始精度只读取原图',transferred().toFixed(3),'MiB，暂停位置保持');
  reset();
  await choose('快速预览');
  await ready();
  assert.deepEqual(requests,[]);
  await el('summary[aria-label="视角与显示设置"]').click();
  await el('select[aria-label="画质"]').selectOption('smooth');
  await ready();
  assert.ok(requests.length && requests.every(r=>r.url.endsWith('?size=512')));
  assert.ok(Math.abs(await time()-at)<.01);
  await el('summary[aria-label="视角与显示设置"]').click();
  for (const button of await el('.character-choice').all()) {
    await button.click();
    await ready();
  }
  assert.equal(await el('.character-choice').count(),6);
  console.log('六种体型、流畅画质 512 贴图和暂停切换通过');
  if (await page.getByRole('button',{name:'原始素材',exact:true}).count()) {
    await choose('重置搭配');
    await ready();
    reset();
    await go({game:1});
    await ready();
    assert.ok(requests.some(r=>r.url.includes('@preview/low_T_Knight_BaseColor')));
    assert.ok(!requests.some(r=>r.status === 206 || r.url.endsWith('.png')));
    assert.ok(requests.filter(r=>r.url.includes('@lite/')).length <= 4);
    console.log('直接进入游戏效果只取游戏材质和未替换的原素材贴图');
  }
  reset();
  await go({view:'assets',path:'道具/集市/Stall_Potions.glb'});
  await ready();
  assert.ok(requests.some(r=>r.url.endsWith('Stall_Potions.glb?preview=lite')));
  assert.ok(transferred()<2);
  console.log('集市药水摊',transferred().toFixed(3),'MiB');
  reset();
  await go({motion:'Axe_2H_Combo',loop:1});
  await ready();
  const clips = requests.filter(r=>r.url.includes('UAL1.glb')).map(r=>new URL(r.url).searchParams.get('clip'));
  assert.deepEqual(clips.sort(),['Hit_Chest','Idle_Loop']);
  const prop = el('select[aria-label="持物"]');
  await prop.selectOption({index:3});
  await ready();
  assert.ok(!requests.some(r=>r.url.includes('/@lite/') && !r.url.endsWith('size=512')));
  console.log('陪练只读取待机和受击，切换带贴图的道具沿用当前精度');
}

async function remote() {
  if (process.env.ATLAS_TEST_ACCESS_FILE) {
    const {origin,protocol,hostname} = new URL(base);
    assert.ok(protocol === 'https:' || ['localhost','127.0.0.1','[::1]'].includes(hostname));
    const login = await page.request.post(origin + '/api/cloud/access',{
      headers:{origin},maxRedirects:0,data:{code:readFileSync(process.env.ATLAS_TEST_ACCESS_FILE,'utf8').trim()},
    });
    assert.ok(login.ok() && (await login.json()).granted,'无法获得云端预览席位权限');
  }
  if (relay) await page.addInitScript(() => {
    // 测试浏览器禁用直连且不配置 TURN，真实走同源 WebSocket 中继。
    window.RTCPeerConnection = class extends RTCPeerConnection {
      constructor(options) { super({...options,iceTransportPolicy:'relay'}); }
    };
  });
  await go({render:'cloud'});
  await ready();
  const video = el('.cloud-video:visible');
  const protocol = relay ? 'WebSocket' : 'WebRTC';
  assert.equal(await el('.stream-switch').getAttribute('data-transport'),protocol);
  const [width,height] = await video.evaluate(v=>[v.videoWidth ?? v.width,v.videoHeight ?? v.height]);
  assert.ok(width>0 && height>0);
  assert.equal(await el('.stage canvas').count(),relay ? 1 : 0);
  await choose('暂停');
  await page.waitForTimeout(650);
  const at = await time();
  const box = await video.boundingBox();
  const snapshot = () => video.evaluate(v => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    ctx.drawImage(v,0,0,64,64);
    return Array.from(ctx.getImageData(0,0,64,64).data);
  });
  const before = await snapshot();
  await page.mouse.move(box.x+box.width*.3,box.y+box.height*.5);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width*.62,box.y+box.height*.45,{steps:6});
  await page.mouse.up();
  await page.mouse.wheel(0,-500);
  await page.waitForTimeout(1500);
  const after = await snapshot();
  assert.ok(after.filter((v,i)=>Math.abs(v-before[i])>20).length > 150,'拖动和缩放后画面没有显著变化');
  assert.ok(Math.abs(await time()-at)<.01);
  await choose('后退一帧');
  await page.waitForFunction(at=>Math.abs(Number(document.querySelector('[aria-label="动作进度"]').value)-Math.max(0,at-1/30))<.01,at);
  await choose('重置视角');
  await el('button[aria-label^="移除"][aria-label*="围巾"]').click();
  await ready();
  assert.deepEqual(requests,[]);
  console.log(protocol,width+'×'+height,'旋转、缩放、暂停、逐帧和卸装通过，客户端未取模型或材质');
  await el('summary[aria-label="视角与显示设置"]').click();
  await choose('左面');
  // 镜头与逐帧指令共用有序通道。进度更新后再刷新，避免猜测渲染延迟。
  const previous = await time();
  await choose('前进一帧');
  await page.waitForFunction(t => Number(document.querySelector('[aria-label="动作进度"]').value) > t+.01,previous);
  const paused = await time();
  await page.reload();
  await ready();
  const atPause = () => page.waitForFunction(t =>
    Math.abs(Number(document.querySelector('[aria-label="动作进度"]')?.value)-t)<.01,paused);
  await atPause();
  assert.deepEqual(requests,[]);
  await choose('本地预览');
  await el('.stage canvas').waitFor();
  await el('.stage-loading').waitFor({state:'hidden'});
  await atPause();
  assert.equal(await video.count(),0);
  assert.deepEqual(errors,[]);
  reset();
  await choose('云端预览');
  await ready();
  await atPause();
  const {position,target} = await page.evaluate(() =>
    JSON.parse(sessionStorage.getItem('atlas.v2.camera.character.Regular_Male')));
  assert.ok(position[0] < target[0] && Math.abs(position[2]-target[2])<.01,'切换预览后未保留左侧视角');
  assert.deepEqual(requests,[]);
  await choose('本地预览');
  await el('.stage canvas').waitFor();
  await el('.stage-loading').waitFor({state:'hidden'});
  console.log('刷新云端页面、本地往返切换保留左侧视角和暂停位置');
  reset();
  await go({view:'assets',render:'cloud',path:'道具/集市/Stall_Potions.glb'});
  await ready();
  assert.deepEqual(requests,[]);
  assert.ok(await video.evaluate(v=>(v.videoWidth ?? v.width)>0));
  assert.equal(await el('.stream-switch').getAttribute('data-transport'),protocol);
  console.log('返回本地后重新打开单模型云端链接通过');
}

try {
  if (cloud) await remote();
  else await local();
} finally {
  if (cloud) await page.goto('about:blank').catch(() => {});
  await browser.close();
}
