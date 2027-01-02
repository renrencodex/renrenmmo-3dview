import fs from 'node:fs';
import path from 'node:path';
import { validateBytes } from 'gltf-validator';

const align = n => Math.ceil(n / 4) * 4;

export function decode(bytes) {
  if (bytes.toString('ascii',0,4) !== 'glTF' || bytes.readUInt32LE(4) !== 2 ||
      bytes.readUInt32LE(8) !== bytes.length || bytes.toString('ascii',16,20) !== 'JSON') {
    throw Error('Invalid GLB header');
  }
  const end = 20 + bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString('utf8', 20, end));
  if (bytes.toString('ascii', end+4, end+8) !== 'BIN\0') throw Error('Missing binary chunk');
  return { json, bin:bytes.subarray(end + 8, end + 8 + json.buffers[0].byteLength) };
}

export function encode(json, chunks, size) {
  const text = Buffer.from(JSON.stringify(json));
  const end = 20 + align(text.length);
  const bytes = Buffer.alloc(end + 8 + align(size));
  bytes.write('glTF');
  bytes.writeUInt32LE(2, 4);
  bytes.writeUInt32LE(bytes.length, 8);
  bytes.writeUInt32LE(end-20, 12);
  bytes.write('JSON', 16);
  text.copy(bytes,20);
  bytes.fill(32, 20+text.length, end);
  bytes.writeUInt32LE(align(size), end);
  bytes.write('BIN\0', end+4);
  let offset = end+8;
  for (const chunk of chunks) {
    chunk.copy(bytes, offset);
    offset += align(chunk.length);
  }
  return bytes;
}

// Some source exports have tiny overshoots in linear colors or obsolete bounds.
function repairAttributes(json, bin) {
  const done = new Set();
  for (const mesh of json.meshes) for (const p of mesh.primitives) {
    for (const [name, index] of Object.entries(p.attributes)) {
      if (done.has(index) || !(name === 'POSITION' || name.startsWith('COLOR_'))) continue;
      const a = json.accessors[index];
      if (a.componentType !== 5126 || a.sparse) continue;
      done.add(index);
      const view = json.bufferViews[a.bufferView];
      const count = Number(a.type.at(-1));
      const stride = view.byteStride || count*4;
      const min = Array(count).fill(Infinity), max = Array(count).fill(-Infinity);
      let start = (view.byteOffset || 0) + (a.byteOffset || 0);
      for (let i=0; i<a.count; i++, start+=stride) for (let k=0; k<count; k++) {
        const pos = start + k*4;
        let n = bin.readFloatLE(pos);
        if (name !== 'POSITION' && (n > 1 || n < 0)) {
          n = Math.max(0, Math.min(1,n));
          bin.writeFloatLE(n,pos);
        }
        min[k] = Math.min(min[k], n);
        max[k] = Math.max(max[k], n);
      }
      if (name === 'POSITION' || a.min) a.min = min;
      if (name === 'POSITION' || a.max) a.max = max;
    }
  }
}

function dataUri(uri) {
  if (!/^data:[^,]*;base64,/i.test(uri)) throw Error('Invalid data URI');
  return Buffer.from(uri.slice(uri.indexOf(',')+1),'base64');
}

// Append image views after the original buffer. Node and joint indices, channels,
// morph targets, extras and material extensions are left in their original order.
export function pack(file, bytes, resolve, legacy=false) {
  const external = uri => resolve(path.posix.join(path.posix.dirname(file.path), decodeURIComponent(uri)));
  const { json, bin } = file.extension === '.gltf' ? (() => {
    const json = JSON.parse(bytes);
    const uri = json.buffers[0].uri;
    const bin = uri.startsWith('data:') ? dataUri(uri) : fs.readFileSync(external(uri).absolute);
    return { json, bin };
  })() : decode(bytes);
  if (json.buffers.length !== 1 || !json.meshes?.length && !json.animations?.length) throw Error('Unexpected model structure');
  if (bin.length !== json.buffers[0].byteLength) throw Error('Buffer size mismatch');
  delete json.buffers[0].uri;
  repairAttributes(json,bin);
  const chunks = [bin];
  let size = bin.length;
  // Modular outfits share several large maps. Serve a small optional copy
  // referencing the store's PNGs so Three can cache each map across pieces.
  let preview;
  if (!file.archive && file.extension === '.gltf' && /^(Universal Base Characters|Modular Character Outfits)/.test(file.pack)
      && json.images?.length && json.images.every(i=>i.uri && !i.uri.startsWith('data:'))) {
    for (const image of json.images) {
      const ref = external(image.uri);
      image.uri = path.posix.relative(path.posix.dirname(file.path),ref.path).split('/').map(encodeURIComponent).join('/');
    }
    preview = encode(json, chunks, size);
  }
  for (const image of json.images || []) {
    if (image.bufferView != null) continue;
    const {uri} = image;
    const embedded = uri.startsWith('data:');
    const ref = embedded ? null : legacy ? resolve(uri) : external(uri);
    const data = embedded ? dataUri(uri) : fs.readFileSync(ref.absolute);
    const mimeType = data[0] === 137 ? 'image/png' : data[0] === 255 ? 'image/jpeg' : null;
    if (!mimeType) throw Error('Unknown texture type: ' + uri.slice(0,100));
    if (ref) image.name ||= ref.name;
    delete image.uri;
    image.mimeType = mimeType;
    image.bufferView = json.bufferViews.length;
    json.bufferViews.push({ buffer:0, byteOffset:align(size), byteLength:data.length });
    chunks.push(data);
    size = align(size) + data.length;
  }
  json.buffers[0].byteLength = size;
  return { bytes: encode(json,chunks,size), preview };
}

export async function validate(bytes) {
  const {json} = decode(bytes);
  if (json.buffers.some(b => b.uri != null) || json.images?.some(i => i.uri != null || i.bufferView == null)) {
    throw Error('External dependencies in GLB');
  }
  const report = await validateBytes(bytes.byteOffset ? new Uint8Array(bytes) : bytes, {maxIssues:0});
  const {numErrors, numWarnings, messages} = report.issues;
  if (numErrors) throw Error(JSON.stringify(messages.filter(i=>i.severity===0).slice(0,3)));
  return { meshes:json.meshes?.length || 0, skins:json.skins?.length || 0,
    animations:json.animations?.length || 0, images:json.images?.length || 0, warnings:numWarnings,
    warningCodes:[...new Set(messages.filter(i=>i.severity===1).map(i=>i.code))] };
}

// Shared outfit previews use the same geometry but point at the selected copy
// of each texture. Resolve against the public model URL, not the cache folder.
export function relocatePreview(bytes, before, after, paths) {
  const { json, bin } = decode(bytes);
  for (const image of json.images || []) {
    const prior = path.posix.join(path.posix.dirname(before),decodeURIComponent(image.uri));
    const target = paths.get(prior);
    if (!target) throw Error('No texture for '+prior);
    image.uri = path.posix.relative(path.posix.dirname(after),target).split('/').map(encodeURIComponent).join('/');
  }
  return encode(json,[bin],bin.length);
}
