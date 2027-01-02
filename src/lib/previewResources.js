import { LoadingManager, Texture } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { assetUrl, modelUrl } from './assets.js';

// 只缓存不可变的响应和图片。每次装配重新解析骨架和索引，避免一次遮盖、换装或
// dispose 改写别的实例。相同请求的最后一个使用者离开时才中断传输。
export function resourceCache(maxBytes, maxEntries = 160) {
  const ready = new Map(), pending = new Map();
  let bytes = 0;
  function discard(key, value) {
    const item = ready.get(key);
    if (!item || (value !== undefined && item.value !== value)) return;
    bytes -= item.cost;
    ready.delete(key);
  }
  function remember(key, value) {
    const cost = value.byteLength ?? value.width * value.height * 4;
    if (!(cost <= maxBytes)) return;
    ready.set(key, { value,cost });
    bytes += cost;
    while (bytes > maxBytes || ready.size > maxEntries) {
      discard(ready.keys().next().value);
    }
  }
  async function get(key, signal, load) {
    signal.throwIfAborted();
    const cached = ready.get(key);
    if (cached) {
      ready.delete(key);
      ready.set(key,cached);
      return cached.value;
    }
    let job = pending.get(key);
    if (!job) {
      const controller = new AbortController();
      job = { controller, users:0 };
      pending.set(key,job);
      job.promise = Promise.resolve().then(() => {
        controller.signal.throwIfAborted();
        return load(controller.signal);
      }).then(value => {
        if (pending.get(key) === job) remember(key,value);
        return value;
      }).finally(() => {
        if (pending.get(key) === job) pending.delete(key);
      });
    }
    job.users++;
    let released = false;
    function release() {
      if (released) return;
      released = true;
      if (--job.users === 0) queueMicrotask(() => {
        // React 严格模式重挂载和同帧换装仍可能立即复用这份请求。
        if (job.users === 0 && pending.get(key) === job) {
          pending.delete(key);
          job.controller.abort();
        }
      });
    }
    signal.addEventListener('abort',release,{once:true});
    try {
      const result = await job.promise;
      signal.throwIfAborted();
      return result;
    } finally {
      signal.removeEventListener('abort',release);
      release();
    }
  }
  function clear() {
    for (const job of pending.values()) job.controller.abort();
    pending.clear();
    ready.clear();
    bytes = 0;
  }
  return { get, clear, discard };
}

const sources = new WeakMap();
export function textureKey(texture) {
  return sources.get(texture.source)?.identity || texture.image;
}

// 先让 GLTFLoader 解析采样器、颜色空间和 UV 变换，选定材质后再取图。
// 同一装配的多个 GLB 可以引用同一张图，其原始字节位置各不相同。
function deferredLoader(model, identities) {
  const manager = new LoadingManager();
  manager.addHandler(/\.(?:png|jpe?g|webp)$/i, {
    load(url, done) {
      const texture = new Texture();
      const key = new URL(url,location.href).href;
      if (!identities.has(key)) identities.set(key,{});
      sources.set(texture.source,{ url:key, model, identity:identities.get(key) });
      done(texture);
    },
  });
  return new GLTFLoader(manager);
}

export function textureSlots(root, entries) {
  const replaced = new Set(entries.filter(e => e.key).map(e => e.material));
  const slots = new Map();
  root.traverse(node => {
    for (const mat of [node.material].flat().filter(Boolean)) {
      for (const texture of Object.values(mat)) {
        if (!texture?.isTexture || !sources.has(texture.source)) continue;
        // 任一仍在显示的材质用到的图都必须保留。
        slots.set(texture, replaced.has(mat) && slots.get(texture) !== false);
      }
    }
  });
  return slots;
}

async function decodeImage(data) {
  const url = URL.createObjectURL(new Blob([data]));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally { URL.revokeObjectURL(url); }
}

export function createPreviewResources(lite) {
  const files = resourceCache(96 * 1024 * 1024);
  const images = resourceCache(48 * 1024 * 1024);
  const animations = new Map();

  function bytes(key, url, signal, range) {
    return files.get(key, signal, async signal => {
      const options = { signal };
      if (range) options.headers = { Range: 'bytes=' + range[0] + '-' + (range[0]+range[1]-1) };
      const response = await fetch(url,options);
      if (!response.ok || (range && response.status !== 206)) {
        await response.body?.cancel();
        throw Error('预览资源读取失败（' + response.status + '）');
      }
      const data = await response.arrayBuffer();
      if (range && data.byteLength !== range[1]) throw Error('原始贴图不完整');
      return data;
    });
  }

  async function gltf(path, signal, { identities,loader,clip } = {}) {
    const url = clip ? modelUrl(path,true) + '&clip=' + encodeURIComponent(clip) : modelUrl(path,lite);
    const data = await bytes(url,url,signal);
    signal.throwIfAborted();
    const parser = loader || (identities && url.includes('?preview=')
      ? deferredLoader(assetUrl(path), identities) : new GLTFLoader());
    try { return await parser.parseAsync(data, new URL('.',new URL(url,location.href)).href); }
    catch (error) { files.discard(url,data); throw error; }
  }

  function image(key, url, signal, range) {
    return images.get(key,signal,async signal => {
      const data = await bytes(key,url,signal,range);
      try { return await decodeImage(data); }
      catch (error) { files.discard(key,data); throw error; }
    });
  }

  // 完整的一组解码成功后再替换，加载途中保留上一档画面和正在播放的姿势。
  async function prepare(slots, game, size, signal) {
    const changes = [];
    for (const [texture,replaced] of slots) {
      if (game && replaced) continue;
      const { url,model } = sources.get(texture.source);
      const range = texture.userData.atlasRange;
      const raw = range && !size;
      const key = range ? url + '?size=' + size : url;
      if (texture.userData.atlasImage === key) continue;
      changes.push(image(key,raw ? model : key,signal,raw ? range : null).then(value => {
        return () => {
          if (texture.image) texture.dispose();
          texture.image = value;
          texture.userData.atlasImage = key;
          texture.needsUpdate = true;
        };
      }));
    }
    const apply = await Promise.all(changes);
    return () => {
      signal.throwIfAborted();
      for (const change of apply) change();
    };
  }

  function gameLoader(signal) {
    return { async loadAsync(url) {
      const map = new Texture(await image(url,url,signal));
      map.needsUpdate = true;
      return map;
    } };
  }
  return { gltf, prepare, gameLoader, animations,
    clear() { files.clear(); images.clear(); animations.clear(); } };
}
