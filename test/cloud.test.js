import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createServer } from 'node:http';
import test from 'node:test';
import { cloudService, cloudSettings } from '../server/cloud.js';
import { moveCamera, rendererBridge } from '../src/lib/cloud.js';

const valid = { type:'offer',sdp:'v=0\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n' };
const enabled = cloudSettings({ ATLAS_CLOUD:'1', ATLAS_CLOUD_LIMIT:'1' });

async function serve(t,settings,start) {
  const server = createServer();
  server.on('request',cloudService(server,settings,start));
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const request = (body=valid,headers={},method='POST',action='offer') => fetch(origin+'/api/cloud/'+action,{
    method,headers:{origin,'Content-Type':'application/json',...headers},
    body:method === 'POST' ? JSON.stringify(body) : undefined,
  });
  return {origin,request};
}

test('云端功能默认禁用，渲染端配置限制席位和 ICE 格式', async t => {
  assert.equal(cloudSettings({}),null);
  const {request} = await serve(t,null);
  assert.equal((await request()).status,404);
  assert.equal(cloudSettings({ATLAS_CLOUD:'1'}).limit,2);
  for (const value of ['0','1.5','9','abc']) {
    assert.throws(()=>cloudSettings({ATLAS_CLOUD:'1',ATLAS_CLOUD_LIMIT:value}),/LIMIT/);
  }
  assert.throws(()=>cloudSettings({ATLAS_CLOUD:'1',ATLAS_CLOUD_ICE:'[{"urls":"file:///tmp"}]'}),/ICE/);
  const iceServers = [{urls:['stun:example.test:3478','turns:example.test:5349']}];
  assert.deepEqual(cloudSettings({ATLAS_CLOUD:'1',ATLAS_CLOUD_ICE:JSON.stringify(iceServers)}).iceServers,iceServers);
});

test('只有同源、限制大小的 JSON 视频协商可以启动浏览器', async t => {
  let launches = 0;
  const {request} = await serve(t,enabled,async () => { launches++; throw Error(); });
  assert.equal((await request(valid,{},'GET')).status,405);
  assert.equal((await request(valid,{origin:'https://example.test'})).status,403);
  assert.equal((await request(valid,{'Content-Type':'text/plain'})).status,415);
  for (const body of [{},'无效', { type:'answer',sdp:valid.sdp }, {type:'offer',sdp:'v=0'},
    { ...valid,sdp:valid.sdp + 'x'.repeat(65536) }]) assert.equal((await request(body)).status,400);
  assert.equal(launches,0);
});

test('独立页面仅打开服务自身，客户端无法指定网址，断开归还席位并复用浏览器', async t => {
  let launches = 0, closed = 0;
  const pages = [];
  const start = async () => {
    launches++;
    const browser = new EventEmitter();
    browser.close = async () => {};
    browser.newPage = async () => {
      const page = new EventEmitter();
      pages.push(page);
      page.route = async (_,handler) => { page.intercept = handler; };
      page.exposeFunction = async (name,fn) => { page[name] = fn; };
      page.addInitScript = page.waitForFunction = async () => {};
      page.goto = async url => { page.url = url; };
      page.evaluate = async (_,args) => { page.args = args; return { type:'answer',sdp:'test' }; };
      page.close = async () => { closed++; page.emit('close'); };
      return page;
    };
    return browser;
  };
  const {request,origin} = await serve(t,enabled,start);
  const response = await request({ ...valid,url:'https://example.test',iceServers:[{urls:'turn:example.test'}] });
  assert.equal(response.status,200);
  const {session,...answer} = await response.json();
  assert.deepEqual(answer,{type:'answer',sdp:'test'});
  assert.equal(session.length,36);
  assert.equal(pages[0].url,origin);
  assert.deepEqual(pages[0].args,{offer:valid,iceServers:[]});
  const access = (url,method='GET') => pages[0].intercept({
    request:()=>({ url:()=>url, method:()=>method }), continue:()=>true, abort:()=>false,
  });
  assert.equal(access(origin+'/asset/model.glb'),true);
  assert.equal(access('https://example.test'),false);
  assert.equal(access(origin+'/api/reindex','POST'),false);
  assert.equal((await request()).status,429);
  const end = (session,headers={}) => request({session},headers,'POST','close');
  assert.equal((await end(session,{origin:'https://example.test'})).status,403);
  assert.equal((await end('0'.repeat(36))).status,200);
  assert.equal(closed,0);
  assert.equal((await end(session)).status,200);
  pages[0].atlasDisconnect();
  assert.equal(closed,1);
  assert.equal((await request()).status,200);
  assert.equal(launches,1);
  assert.equal(pages.length,2);
  await end(session);
  assert.equal(closed,1);
  pages[1].emit('crash');
  assert.equal(closed,2);
});

test('云端镜头按视窗相对坐标旋转、平移和缩放，忽略无效输入', () => {
  const calls = [];
  const controls = Object.fromEntries(['pan','rotateLeft','rotateUp','dollyIn'].map(type=>[type,(...args)=>calls.push([type,...args])]));
  const context = { controls,renderer:{domElement:{clientHeight:640}} };
  moveCamera(context,{dx:.5,dy:-.25});
  moveCamera(context,{pan:true,dx:.25,dy:.125});
  moveCamera(context,{zoom:1.25});
  moveCamera(context,{dx:Infinity,dy:1});
  moveCamera(context,{zoom:'NaN'});
  assert.deepEqual(calls,[['rotateLeft',Math.PI],['rotateUp',-Math.PI/2],['pan',160,80],['dollyIn',1.25]]);
});

test('云端通道拥堵时只保留最新镜头，恢复后即使暂停也发送加载结果', () => {
  const received = [];
  const channel = { readyState:'connecting',bufferedAmount:0,send:message=>received.push(JSON.parse(message)) };
  const bridge = rendererBridge();
  bridge.attach(channel);
  const loading = {modelVisible:true,loading:true};
  bridge.status(loading);
  assert.equal(received.length,0);
  channel.readyState = 'open';
  channel.onopen();
  assert.deepEqual(received,[{type:'status',value:loading}]);
  channel.bufferedAmount = 70000;
  const done = {...loading,loading:false};
  bridge.view({time:1});
  bridge.status(done);
  bridge.view({time:2});
  assert.equal(received.length,1);
  channel.bufferedAmount = 0;
  channel.onbufferedamountlow();
  bridge.status(done);
  bridge.view({time:2});
  channel.onbufferedamountlow();
  assert.deepEqual(received.slice(1),[{type:'status',value:done},{type:'view',value:{time:2}}]);
});
