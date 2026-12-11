import assert from 'node:assert/strict';
import { Writable } from 'node:stream';
import test from 'node:test';
import { materialApiPlugin } from '../server/material-api.js';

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
