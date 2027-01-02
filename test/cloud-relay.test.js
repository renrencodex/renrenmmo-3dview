import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { WebSocket } from 'ws';
import { cloudProxy, cloudService, cloudSettings } from '../server/cloud.js';
import { installRelay } from '../server/cloud-relay.js';

async function listen(t,server) {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return 'http://127.0.0.1:' + server.address().port;
}

test('独立云端仅转发固定请求，内部渲染通道和素材路径不经过代理', () => {
  assert.equal(cloudProxy({}),undefined);
  for (const port of ['80','4188/','8080/path','-1','1e4','65536'])
    assert.throws(() => cloudProxy({ATLAS_CLOUD_PROXY_PORT:port}),/PROXY_PORT/);
  assert.throws(() => cloudProxy({ATLAS_CLOUD_PROXY_PORT:'4188',ATLAS_CLOUD:'1'}),/PROXY_PORT/);
  const [[key,settings]] = Object.entries(cloudProxy({ATLAS_CLOUD_PROXY_PORT:'4188'}));
  assert.equal(settings.target,'http://127.0.0.1:4188');
  assert.equal(settings.ws,true);
  for (const url of ['/api/cloud/offer','/api/cloud/access','/api/cloud/relay','/api/cloud/close'])
    assert.match(url,new RegExp(key));
  for (const url of ['/api/cloud/renderer','/asset/test','/api/cloud/relay?url=test','/api/cloud/offer/other'])
    assert.doesNotMatch(url,new RegExp(key));
});

test('受限席位校验访问码、同源和临时凭据，未授权请求不启动浏览器', async t => {
  const directory = mkdtempSync(path.join(tmpdir(),'atlas-test-'));
  t.after(() => rmSync(directory,{recursive:true}));
  const file = path.join(directory,'access');
  const env = {ATLAS_CLOUD:'1',ATLAS_CLOUD_ACCESS_FILE:file,ATLAS_CLOUD_RELAY:'1'};
  assert.throws(() => cloudSettings(env));
  writeFileSync(file,'short');
  assert.throws(() => cloudSettings(env),/ACCESS_FILE/);
  const code = randomUUID();
  writeFileSync(file,code+'\n');
  const server = createServer();
  let starts = 0;
  server.on('request',cloudService(server,cloudSettings(env),async () => { starts++; throw Error(); }));
  const origin = await listen(t,server);
  const post = (action,data,headers={}) => fetch(origin+'/api/cloud/'+action,{
    method:'POST',headers:{origin,'Content-Type':'application/json',...headers},body:JSON.stringify(data),
  });
  const offer = {type:'offer',sdp:'v=0\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n'};
  assert.equal((await post('offer',offer)).status,401);
  assert.equal((await post('close',{session:randomUUID()})).status,401);
  assert.equal((await post('access',{code},{origin:'https://other.example'})).status,403);
  const wrong = await post('access',{code:randomUUID()});
  assert.equal(wrong.headers.get('set-cookie'),null);
  assert.deepEqual(await wrong.json(),{granted:false});
  const login = await post('access',{code});
  assert.deepEqual(await login.json(),{granted:true});
  const value = login.headers.get('set-cookie');
  assert.match(value,/; Path=\/; HttpOnly; Secure; SameSite=Strict/);
  assert.ok(!value.includes(code));
  const cookie = value.split(';')[0];
  assert.equal((await post('offer',offer,{cookie:cookie+'invalid'})).status,401);
  assert.equal((await post('offer',{}, {cookie})).status,400);
  assert.deepEqual(await (await post('access',{}, {cookie})).json(),{granted:true});
  assert.equal(starts,0);
});

test('中继复用原有席位，双向传控制和画面，拒绝无效票据和重复接入', {timeout:6000},async t => {
  const server = createServer();
  const origin = await listen(t,server);
  const relay = installRelay(server,req => req.headers.origin === origin);
  const sockets = new Set();
  const open = async kind => {
    const ws = new WebSocket(origin.replace('http://','ws://')+'/api/cloud/'+kind,{origin});
    sockets.add(ws);
    await once(ws,'open');
    return ws;
  };
  t.after(() => { for (const ws of sockets) ws.terminate(); });
  const id = randomUUID();
  const worker = await open('renderer');
  const ended = Promise.withResolvers();
  relay.add(id,{evaluate:async (_,ticket) => {
    assert.notEqual(ticket,id);
    worker.send(ticket);
  }},() => { relay.remove(id); ended.resolve(); });
  const wrong = await open('relay');
  wrong.send(randomUUID());
  assert.equal((await once(wrong,'close'))[0],1008);
  const client = await open('relay');
  client.send(id);
  assert.equal((await once(client,'message'))[0].toString(),'{"type":"relay"}');
  const duplicate = await open('relay');
  duplicate.send(id);
  assert.equal((await once(duplicate,'close'))[0],1008);
  client.send('{"type":"reset"}');
  const [control,isBinary] = await once(worker,'message');
  assert.equal(isBinary,false);
  assert.equal(control.toString(),'{"type":"reset"}');
  const frame = Buffer.from([1,2,3,4]);
  worker.send(frame);
  assert.deepEqual(await once(client,'message'),[frame,true]);
  client.send(frame);
  await ended.promise;
  assert.equal((await once(client,'close'))[0],1005);
});
