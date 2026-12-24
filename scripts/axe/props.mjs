import fs from 'node:fs';
import path from 'node:path';
import { modelPath } from '../../server/material-paths.js';
import { decode } from '../materials/glb.mjs';
import { NodeIO } from '@gltf-transform/core';
import { Box3, BufferAttribute, BufferGeometry, Group, Mesh, Vector3 } from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

const medieval = 'Medieval Weapons Pack by Quaternius/FBX/';
const fantasy = 'Ultimate RPG Items Pack/FBX/';
const tools = 'Fantasy Props MegaKit[Pro]/Exports/glTF/';
export const props = [
  ['中世纪 · 双刃斧', medieval + 'Axe_Double.glb', 1.01, 0.102],
  ['奇幻 · 双刃斧', fantasy + 'Axe_Double.glb', 0.97, 0.106],
  ['奇幻 · 黄金双刃斧', fantasy + 'Axe_Double_Golden.glb', 0.97, 0.106],
  ['青铜双刃斧', tools + 'Axe_Double_Bronze.glb', 0.94, 0.088],
  ['钢制双刃斧', tools + 'Axe_Double_Steel.glb', 0.94, 0.088],
  ['中世纪 · 双手锤', medieval + 'Hammer_Double.glb', 0.97, 0.11],
  ['奇幻 · 双手锤', fantasy + 'Hammer_Double.glb', 0.97, 0.11],
  ['奇幻 · 黄金双手锤', fantasy + 'Hammer_Double_Golden.glb', 0.97, 0.11],
  ['中世纪 · 双手剑', medieval + 'Claymore.glb', 1.135, 0.07],
  ['青铜矿镐', tools + 'Pickaxe_Bronze.glb', 0.94, 0.098],
  ['钢制矿镐', tools + 'Pickaxe_Steel.glb', 0.94, 0.098],
];

// Load the same geometry as the browser, without requiring WebGL or decoding maps.
export async function readGeometry(file) {
  file = modelPath(file, fs.existsSync);
  if (file.endsWith('.fbx')) {
    const bytes = fs.readFileSync(file);
    return new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
  }
  const bytes = fs.readFileSync(file);
  const { json, bin } = file.endsWith('.glb') ? decode(bytes) : { json: JSON.parse(bytes) };
  const resources = {};
  if (bin) {
    json.buffers[0].uri = 'model.bin';
    resources['model.bin'] = bin;
  } else {
    for (const { uri } of json.buffers) resources[uri] = fs.readFileSync(path.join(path.dirname(file), uri));
  }
  delete json.images;
  delete json.textures;
  delete json.materials;
  for (const mesh of json.meshes) for (const p of mesh.primitives) delete p.material;
  const doc = await new NodeIO().readJSON({ json, resources });
  const group = new Group();
  for (const node of doc.getRoot().listNodes()) {
    for (const primitive of node.getMesh()?.listPrimitives() || []) {
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(primitive.getAttribute('POSITION').getArray(), 3));
      if (primitive.getIndices()) geometry.setIndex(new BufferAttribute(primitive.getIndices().getArray(), 1));
      const mesh = new Mesh(geometry);
      mesh.matrix.fromArray(node.getWorldMatrix());
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
  }
  group.updateMatrixWorld(true);
  return group;
}

// Locate each contact on the geometry, including the offset on curved meshes.
// Cross triangles rather than sampling vertices, as long straight sections have
// no vertices near the points where the fingers close.
export function section(object, y) {
  const box = new Box3();
  object.updateMatrixWorld(true);
  object.traverse(node => {
    if (!node.isMesh) return;
    const { index, attributes: { position } } = node.geometry;
    const vertex = i => new Vector3().fromBufferAttribute(position, index ? index.getX(i) : i)
      .applyMatrix4(node.matrixWorld);
    for (let i = 0; i < (index?.count ?? position.count); i += 3) {
      const triangle = [vertex(i), vertex(i + 1), vertex(i + 2)];
      for (let j = 0; j < 3; j++) {
        const a = triangle[j], b = triangle[(j + 1) % 3];
        if ((a.y > y) !== (b.y > y)) box.expandByPoint(a.clone().lerp(b, (y - a.y) / (b.y - a.y)));
      }
    }
  });
  if (box.isEmpty()) throw new Error('Empty contact section at ' + y);
  return box;
}

export async function measureProp(material, [label, file, length, base], spacing) {
  const object = await readGeometry(path.join(material, file));
  const box = new Box3().setFromObject(object);
  const origin = box.getCenter(new Vector3());
  origin.y = box.min.y;
  const height = box.max.y - box.min.y;
  const contacts = [base, base + spacing / length].map(y => {
    const point = new Vector3();
    let radius = 0;
    // Average across the width of the palm to ignore individual facets.
    for (let k = -2; k <= 2; k++) {
      const slice = section(object, origin.y + height * (y + k * 0.016 / length));
      point.add(slice.getCenter(new Vector3()));
      const size = slice.getSize(new Vector3());
      radius += (size.x + size.z) / 4;
    }
    point.divideScalar(5).sub(origin).divideScalar(height);
    return { point, radius: radius * length / (5 * height) };
  });
  const [left, right] = contacts;
  const axis = right.point.clone().sub(left.point).normalize();
  return { label, path: file, length, origin: left.point.toArray(), axis: axis.toArray(),
    radii: { r: right.radius, l: left.radius } };
}
