import assert from 'node:assert/strict';
import test from 'node:test';
import { DirectionalLight, Group, Mesh, MeshStandardMaterial, PerspectiveCamera, Texture } from 'three';
import { applyQuality, createFrameMonitor, filterTextures } from '../src/lib/previewQuality.js';

test('auto quality ignores warm-up, recovers after spikes and requires two slow seconds', () => {
  const sample = createFrameMonitor();
  const second = fps => Array.from({ length: fps }, () => sample(1 / fps)).some(Boolean);
  assert.equal(second(16), false);
  assert.equal(second(16), false);
  assert.equal(second(32), false);
  assert.equal(second(16), false);
  assert.equal(sample(0), false);
  assert.equal(second(16), false);
  assert.equal(second(16), true);
});

test('shared ORM filtering updates once and applies to hidden props', () => {
  const map = new Texture();
  const material = new MeshStandardMaterial({ aoMap: map, roughnessMap: map, metalnessMap: map });
  const mesh = new Mesh(undefined, material);
  mesh.visible = false;
  const version = map.version;
  filterTextures(mesh, 8);
  filterTextures(mesh, 8);
  assert.equal(map.anisotropy, 8);
  assert.equal(map.version, version + 1);
  filterTextures(mesh, 4);
  assert.equal(map.version, version + 2);
});

test('changing quality resizes the live drawing buffer and shadows without replacing the scene or moving the camera', t => {
  globalThis.window = { devicePixelRatio: 3 };
  t.after(() => { delete globalThis.window; });
  const sizes = [];
  const renderer = {
    capabilities: { getMaxAnisotropy: () => 6 },
    setDrawingBufferSize(...args) { sizes.push(args); },
  };
  const camera = new PerspectiveCamera();
  camera.position.set(1, 2, 3);
  const model = new Mesh();
  const shadow = new DirectionalLight().shadow;
  const context = { renderer, camera, lighting: { shadow }, root: new Group().add(model) };
  const host = { clientWidth: 800, clientHeight: 600 };
  applyQuality(context, 'high', host);
  assert.equal(context.anisotropy, 6);
  assert.deepEqual(shadow.mapSize.toArray(), [2048, 2048]);
  applyQuality(context, 'smooth', host);
  assert.equal(context.anisotropy, 4);
  assert.deepEqual(shadow.mapSize.toArray(), [1024, 1024]);
  assert.deepEqual(sizes, [[800, 600, 2], [800, 600, 1.25]]);
  assert.equal(context.root.children[0], model);
  assert.deepEqual(camera.position.toArray(), [1, 2, 3]);
});
