// 在独立、断网的 Chromium 中渲染 GLB。仅允许读取 Three.js 模块及本次选中的模型。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { walk } from '../server/material-files.js';
import { getMaterialRoot } from '../server/material-paths.js';
import { thumbnailDir, thumbnailName } from '../server/thumbnails.js';

const root = getMaterialRoot();
const three = fileURLToPath(new URL('../node_modules/three/', import.meta.url));
const files = [];
walk(root, files);
fs.mkdirSync(thumbnailDir, { recursive: true });
if (fs.realpathSync(thumbnailDir) !== thumbnailDir) throw Error('缩略图目录不允许使用软链接');
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
let count = 0;
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  let current;
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://atlas.local') return route.abort();
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body:
      '<script type="importmap">{"imports":{"three":"/build/three.module.js"}}</script>' });
    if (url.pathname === '/model') return route.fulfill({ path: current, contentType: 'model/gltf-binary' });
    const module = path.resolve(three, '.' + url.pathname);
    if (module.startsWith(three) && module.endsWith('.js')) return route.fulfill({ path: module, contentType: 'text/javascript' });
    return route.abort();
  });
  await page.goto('http://atlas.local/');
  await page.evaluate(async () => {
    const T = await import('three');
    const { GLTFLoader } = await import('/examples/jsm/loaders/GLTFLoader.js');
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(160, 160);
    const scene = new T.Scene();
    const light = new T.DirectionalLight(0xfff1d5, 2.6);
    light.position.set(2, 5, 3);
    scene.add(new T.HemisphereLight(0xfff9eb, 0xc5dcff, 2), light);
    const camera = new T.OrthographicCamera(-1,1,1,-1,.01,10);
    camera.position.set(2,1.35,4);
    camera.lookAt(0,0,0);
    const loader = new GLTFLoader();
    window.render = async () => {
      const { scene: model } = await loader.loadAsync('/model');
      const holder = new T.Group();
      holder.add(model);
      scene.add(holder);
      try {
        const box = new T.Box3().setFromObject(model, true);
        const radius = box.getBoundingSphere(new T.Sphere()).radius;
        if (!radius || !Number.isFinite(radius)) return null;
        holder.scale.setScalar(1 / radius);
        holder.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-1 / radius);
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/webp', .87).split(',')[1];
      } finally {
        scene.remove(holder);
        model.traverse(node => {
          node.geometry?.dispose();
          node.skeleton?.dispose();
          for (const mat of [node.material].flat().filter(Boolean)) {
            for (const value of Object.values(mat)) if (value?.isTexture) {
              value.dispose();
              value.image?.close?.();
            }
            mat.dispose();
          }
        });
      }
    };
  });
  // 优先生成可以直接试穿、手持的条目。
  const priority = file => ['人物','装备','服装'].includes(file.pack) ? 1 : 0;
  files.sort((a,b) => priority(b) - priority(a));
  for (const file of files) {
    if (file.extension !== '.glb' || file.pack === '动作' || file.size > 64 * 1024 * 1024) continue;
    current = path.join(root, file.path);
    const output = path.join(thumbnailDir, thumbnailName(root, file));
    if (fs.existsSync(output) && !process.argv.includes('--force')) continue;
    try {
      const image = await page.evaluate(() => window.render());
      if (!image) continue;
      fs.writeFileSync(output + '.tmp', Buffer.from(image, 'base64'));
      fs.renameSync(output + '.tmp', output);
      if (++count % 100 === 0) console.log('已渲染', count);
    } catch (error) {
      if (page.isClosed() || !browser.isConnected()) throw error;
      console.warn(file.path, error.message);
      process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
}
console.log('本次生成', count, '张缩略图');
