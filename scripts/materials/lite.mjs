import { decode, encode } from './glb.mjs';
import { digest } from '../../server/extension.js';
import { imageURI } from '../../server/lite.js';

// 原样复制非图片视图。部分 Blender 导出把贴图放在几何中间，不能截断 BIN。
// 记录原 GLB 中的字节范围，以便放大检查时单独读取相应的原图。
export function splitTextures(output, data) {
  const { json, bin } = decode(data);
  const images = new Map();
  if (!json.images?.length) return { bytes: data, images };
  if (json.buffers.length !== 1 || json.buffers[0].uri) throw Error('不支持外部缓冲区 ' + output);
  const removed = new Set();
  const start = data.readUInt32LE(12) + 28;
  for (const image of json.images) {
    const view = json.bufferViews[image.bufferView];
    if (!view || view.buffer !== 0 || image.uri) throw Error('贴图没有嵌入模型 ' + output);
    const offset = view.byteOffset || 0;
    const original = bin.subarray(offset, offset + view.byteLength);
    if (!original.length || original.length !== view.byteLength) throw Error('无效的贴图长度 ' + output);
    const hash = digest(original);
    images.set(hash, original);
    image.uri = imageURI(output, hash);
    image.extras = { ...image.extras, atlasRange: [start + offset, original.length] };
    removed.add(image.bufferView);
    delete image.bufferView;
    delete image.mimeType;
  }
  for (const texture of json.textures || []) {
    if (!json.images[texture.source]) throw Error('未知贴图引用 ' + output);
    texture.extensions = { ...texture.extensions, EXT_texture_webp: { source: texture.source } };
    delete texture.source;
  }
  for (const key of ['extensionsUsed','extensionsRequired'])
    json[key] = [...new Set([...(json[key] || []), 'EXT_texture_webp'])];

  const chunks = [], indices = new Map();
  let size = 0;
  json.bufferViews = json.bufferViews.filter((view, index) => {
    if (removed.has(index)) return false;
    const offset = view.byteOffset || 0;
    indices.set(index, chunks.length);
    chunks.push(bin.subarray(offset, offset + view.byteLength));
    view.byteOffset = size;
    size += Math.ceil(view.byteLength / 4) * 4;
    return true;
  });
  for (const a of json.accessors || []) {
    for (const item of [a, a.sparse?.indices, a.sparse?.values]) {
      if (item?.bufferView === undefined) continue;
      if (!indices.has(item.bufferView)) throw Error('模型与贴图共用缓冲区 ' + output);
      item.bufferView = indices.get(item.bufferView);
    }
  }
  json.buffers[0].byteLength = size;
  return { bytes: encode(json, chunks, size), images };
}

// 通用动作库只在重定向时使用骨架和所选片段。去掉示范网格，保留节点次序、
// 蒙皮关节和绑定矩阵，按原样拷贝关键帧，避免一次读取其余 119 段。
export function* splitClips(data) {
  const { json,bin } = decode(data);
  const names = new Set();
  const nodes = json.nodes.map(({mesh,skin,...node}) => node);
  for (const animation of json.animations) {
    if (!animation.name || names.has(animation.name)) throw Error('通用动作名称缺失或重复');
    names.add(animation.name);
    const accessors = [], bufferViews = [], chunks = [], indices = new Map();
    let size = 0;
    function copy(index) {
      if (indices.has(index)) return indices.get(index);
      const accessor = json.accessors[index];
      const view = json.bufferViews[accessor.bufferView];
      if (accessor.sparse || view.buffer !== 0) throw Error('通用动作缓冲区不支持拆分');
      const offset = view.byteOffset || 0;
      const bytes = bin.subarray(offset,offset+view.byteLength);
      if (bytes.length !== view.byteLength) throw Error('通用动作缓冲区不完整');
      const next = accessors.length;
      indices.set(index,next);
      accessors.push({...accessor,bufferView:next});
      bufferViews.push({...view,byteOffset:size});
      chunks.push(bytes);
      size += Math.ceil(bytes.length / 4) * 4;
      return next;
    }
    const skins = json.skins.map(skin => ({...skin,inverseBindMatrices:copy(skin.inverseBindMatrices)}));
    const samplers = animation.samplers.map(s => ({ ...s,input:copy(s.input),output:copy(s.output) }));
    const clip = { asset:json.asset, scene:json.scene, scenes:json.scenes, nodes, skins,
      animations:[{...animation,samplers}],accessors,bufferViews,buffers:[{byteLength:size}] };
    yield [animation.name,encode(clip,chunks,size)];
  }
}
