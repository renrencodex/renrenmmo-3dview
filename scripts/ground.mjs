// 仅离线运行。原始模型与树叶由素材库提供，颜色底图和 WebP 编码器由游戏导入工具提供。
import { NodeIO } from '@gltf-transform/core';
import { Vector3 } from 'three';
import { sole } from '../src/lib/groundSurface.js';

export const groundSources = [
  '人物/体型/Regular_Male_FullBody.glb',
  '服装/部件/男/游侠/Male_Ranger_Feet_Boots.glb',
  '贴图/自然/Leaves_NormalTree.png',
];

const clamp = value => Math.min(1, Math.max(0, value));
const byte = level => Math.round(255 * clamp(level));

// 从下向上取左脚每个像素最低的三角形，足弓和鞋底凹位按离地高度减弱。
async function soleDepth(glb, width, height) {
  const doc = await new NodeIO().readBinary(glb);
  const foot = doc.getRoot().listNodes().find(node => node.getName() === 'foot_l');
  const center = foot.getWorldTranslation()[0];
  const depth = new Float32Array(width * height).fill(Infinity);
  let floor = Infinity;
  for (const node of doc.getRoot().listNodes()) {
    for (const part of node.getMesh()?.listPrimitives() ?? []) {
      const pos = part.getAttribute('POSITION'), indices = part.getIndices();
      const matrix = { elements: node.getWorldMatrix() };
      const points = Array.from({ length: pos.getCount() }, (_, i) => {
        const p = new Vector3(...pos.getElement(i, [])).applyMatrix4(matrix);
        return { x: ((p.x - center) / sole.width + .5) * width, y: (.5 - p.z / sole.length) * height, h: p.y };
      });
      const at = i => points[indices ? indices.getScalar(i) : i];
      for (let i = 0; i < (indices ?? pos).getCount(); i += 3) {
        const a = at(i), b = at(i+1), c = at(i+2);
        if (Math.min(a.h, b.h, c.h) > .052) continue;
        const det = (b.x-a.x)*(c.y-a.y) - (c.x-a.x)*(b.y-a.y);
        if (Math.abs(det) < 1e-7) continue;
        const x0 = Math.max(0, Math.floor(Math.min(a.x,b.x,c.x)));
        const y0 = Math.max(0, Math.floor(Math.min(a.y,b.y,c.y)));
        const x1 = Math.min(width, Math.ceil(Math.max(a.x,b.x,c.x)));
        const y1 = Math.min(height, Math.ceil(Math.max(a.y,b.y,c.y)));
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
          const u = ((x+.5-a.x)*(c.y-a.y) - (y+.5-a.y)*(c.x-a.x)) / det;
          const v = ((y+.5-a.y)*(b.x-a.x) - (x+.5-a.x)*(b.y-a.y)) / det;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const h = a.h + (b.h-a.h)*u + (c.h-a.h)*v;
          const index = y*width+x;
          depth[index] = Math.min(depth[index], h);
          floor = Math.min(floor, h);
        }
      }
    }
  }
  if (!Number.isFinite(floor) || Math.abs(floor) > .025) throw Error('脚底超出绑定地面，请检查模型坐标系');
  return depth.map(h => Math.pow(clamp(1 - (h - floor) / .033), .67));
}

export async function bakeSoles(body, boots) {
  const width = 96, height = 192;
  const result = Buffer.alloc(width * 2 * height * 3);
  for (const [slot, glb] of [body, boots].entries()) {
    const depth = await soleDepth(glb, width, height);
    for (let i = 0; i < depth.length; i++) {
      const offset = (Math.floor(i / width) * width * 2 + i % width + width * slot) * 3;
      result[offset] = byte(depth[i]);
      result[offset+1] = byte((depth[i - width*3 + 2] || 0) - depth[i]);
    }
  }
  return { data: result, width: width*2, height };
}

// 同一张无缝底图取两种尺度的差分，行索引向下，游戏 UV 的 z 轴向上。
export function bakeGround({ grass, dirt, stone, leaves }, size) {
  const field = Buffer.alloc(size*size*3), slabs = Buffer.alloc(field.length);
  const at = (x, y) => ((y+size)%size)*size + (x+size)%size;
  const soil = grass.map((value, i) => Math.round(value * .58 + dirt[i] * .42));
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = at(x,y);
    for (const [map, dest, gain] of [[soil, field, .021], [stone, slabs, .0055]]) {
      dest[i*3] = byte(.5 + gain * (map[at(x-2,y)] - map[at(x+2,y)]));
      dest[i*3+1] = byte(.5 + gain * (map[at(x,y+2)] - map[at(x,y-2)]));
    }
    let average = 0;
    for (const dx of [-4, 0, 4]) for (const dy of [-4, 0, 4]) average += soil[at(x+dx,y+dy)];
    field[i*3+2] = byte(.5 + (average / 9 - 133) * .058);
    // 林下保留稀疏的小簇落叶，来自原树冠透明通道。交错旋转，留出间距。
    const cell = size / 4, u = x % cell, v = y % cell;
    const index = Math.floor(x/cell) + 4*Math.floor(y/cell);
    if ((0xa52d >> index & 1) && u < cell*.66 && v < cell*.66) {
      const lx = Math.floor(u*4/.66), ly = Math.floor(v*4/.66);
      const [s, t] = index % 2 ? [lx, ly] : [ly, lx];
      slabs[i*3+2] = leaves[at(s, index % 3 ? t : size-1-t)];
    }
  }
  return { field, slabs };
}
