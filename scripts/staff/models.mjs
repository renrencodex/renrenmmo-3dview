import { Document } from '@gltf-transform/core';
import {
  Color, CylinderGeometry, IcosahedronGeometry, Matrix4, OctahedronGeometry,
  Quaternion, TorusGeometry, Vector3,
} from 'three';

export const staffs = [
  { id: 'crystal', label: '星辉 · 水晶长杖', file: 'Staff_Crystal.glb', color: '#9c77ff', tip: 0.88 },
  { id: 'wood', label: '森灵 · 藤木长杖', file: 'Staff_Wood.glb', color: '#54ffb1', tip: 0.84 },
  { id: 'metal', label: '日轮 · 金属长杖', file: 'Staff_Metal.glb', color: '#ffdc76', tip: 0.89 },
];

const V = (...xyz) => new Vector3(...xyz);
const tau = 2 * Math.PI;
const Y = V(0, 1, 0);

// The grip is the origin. Keep the central 20 cm clear of all ornamentation.
export function makeStaff({ id, label, color, tip }) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene(label);
  doc.getRoot().setDefaultScene(scene);
  const mesh = doc.createMesh(label);
  const root = doc.createNode('StaffGrip').setMesh(mesh)
    .setRotation(new Quaternion().setFromAxisAngle(Y, -0.58).toArray());
  scene.addChild(root);
  root.addChild(doc.createNode('StaffTip').setTranslation([0, tip, 0]));
  const batches = new Map();
  function paint(name, hex, metallic = 0, glow = 0) {
    const rgb = new Color(hex).toArray();
    const material = doc.createMaterial(name).setBaseColorFactor([...rgb, 1])
      .setMetallicFactor(metallic).setRoughnessFactor(metallic ? 0.32 : 0.66)
      .setEmissiveFactor(rgb.map(c => c * glow));
    batches.set(material, []);
    return material;
  }
  // Merge the faceted pieces into one primitive per material.
  function piece(geometry, material, at, rotation = new Quaternion()) {
    const transform = new Matrix4().makeRotationFromQuaternion(rotation).setPosition(at);
    const g = (geometry.index ? geometry.toNonIndexed() : geometry).applyMatrix4(transform);
    g.computeVertexNormals();
    batches.get(material).push(g);
  }
  function branch(a, b, r1, r2, mat, sides = 8) {
    const dir = b.clone().sub(a);
    piece(new CylinderGeometry(r2, r1, dir.length(), sides), mat, a.clone().lerp(b, 0.5),
      new Quaternion().setFromUnitVectors(Y, dir.normalize()));
  }
  const shaft = (y0, y1, r0, r1, mat) => branch(V(0, y0, 0), V(0, y1, 0), r0, r1, mat, 10);
  function gem(at, radius, height, mat, angle = 0) {
    piece(new OctahedronGeometry(1).scale(radius, height, radius), mat, at,
      new Quaternion().setFromAxisAngle(V(0, 0, 1), angle));
  }
  function chain(points, mat) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points.slice(i - 1, i + 1);
      branch(V(...a), V(...b), a[3], b[3], mat);
      if (i > 1) piece(new IcosahedronGeometry(a[3]), mat, V(...a));
    }
  }
  const dark = paint('Grip', id === 'wood' ? '#482620' : '#261f38');
  const gold = paint('Filigree', id === 'wood' ? '#e89c42' : '#f4b756', 0.62);
  const core = paint('Core', color, 0.08, 0.65);
  const body = paint('Shaft', { crystal: '#42316a', wood: '#804122', metal: '#8397b2' }[id], id === 'metal' ? 0.66 : 0.14);
  shaft(-0.78, -0.13, 0.017, 0.022, body);
  shaft(-0.14, 0.14, 0.022, 0.022, dark);
  shaft(0.13, 0.58, 0.022, 0.031, body);
  for (const y of [-0.78, -0.17, -0.136, 0.122, 0.156, 0.49, 0.53]) {
    const r = y > 0.2 ? 0.035 : 0.026;
    shaft(y, y + 0.016, r, r + 0.002, gold);
  }
  shaft(-0.86, -0.78, 0.006, 0.027, gold);
  gem(V(0, -0.73, 0), 0.027, 0.052, core);
  const center = V(0, tip, 0);
  if (id === 'crystal') {
    const azure = paint('Enamel', '#383cb0', 0.45);
    shaft(0.55, 0.645, 0.028, 0.064, gold);
    shaft(0.645, 0.72, 0.064, 0.014, azure);
    shaft(0.66, 0.675, 0.055, 0.052, core);
    for (const s of [-1, 1]) {
      chain([[0, 0.59, 0, 0.033], [0.084*s, 0.715, 0, 0.026],
        [0.149*s, 0.835, 0, 0.016], [0.12*s, 0.96, 0, 0.001]], gold);
      gem(V(s*0.14, 0.825, 0), 0.033, 0.096, azure, -0.36*s);
      gem(V(s*0.145, 0.82, 0.027), 0.016, 0.041, core, -0.36*s);
    }
    // Double-ended floating hexagonal crystal, with contrasting cap facets.
    branch(V(0, tip - 0.145, 0), center, 0, 0.083, core, 6);
    branch(center, V(0, tip + 0.045, 0), 0.083, 0.074, azure, 6);
    branch(V(0, tip + 0.045, 0), V(0, tip + 0.19, 0), 0.074, 0, core, 6);
    piece(new TorusGeometry(0.101, 0.005, 5, 24).rotateX(1.12), gold, center);
  } else if (id === 'wood') {
    const vine = paint('Vine', '#374527');
    const jade = paint('Leaves', '#30a35d', 0.1);
    const bark = paint('Heartwood', '#b66b32');
    chain([[0, 0.56, 0, 0.033], [-0.066, 0.68, 0, 0.043], [-0.122, 0.798, 0.024, 0.034],
      [-0.107, 0.93, 0, 0.028], [-0.025, 1.006, -0.025, 0.018], [0.071, 1.01, 0, 0.002]], body);
    chain([[-0.04, 0.637, 0, 0.03], [0.074, 0.693, -0.02, 0.03],
      [0.126, 0.803, 0, 0.024], [0.108, 0.958, 0.03, 0.001]], bark);
    for (const start of [-0.715, 0.18]) {
      chain(Array.from({ length: 32 }, (_, i) => {
        const u = i / 31, a = 3.5 * tau * u, r = start > 0 ? 0.03 : 0.021;
        return [r*Math.sin(a), start + u*0.48, r*Math.cos(a), 0.0065];
      }), vine);
    }
    for (const [x,y,z,a] of [[-0.155,0.745,0,1.2],[-0.174,0.843,0,0.56],
      [0.156,0.785,-0.02,-0.8],[0.115,0.72,0.014,-1.53],[-0.068,0.99,0,0.68]]) {
      piece(new OctahedronGeometry(1).scale(0.041, 0.102, 0.016).rotateY(0.5).rotateZ(a), jade, V(x,y,z));
      gem(V(x,y,z+0.018), 0.006, 0.078, gold, a);
    }
    piece(new IcosahedronGeometry(0.08).scale(1, 1.26, 1), core, center);
    gem(V(0,0.67,0.04), 0.022, 0.048, core);
  } else {
    const silver = paint('Silver', '#cee1f1', 0.72);
    shaft(0.54, 0.64, 0.032, 0.055, silver);
    shaft(0.64, 0.74, 0.055, 0.017, gold);
    for (let i = 0; i < 7; i++) {
      gem(V(0, 0.225+i*0.039, 0.025), 0.007, 0.015, core);
    }
    piece(new TorusGeometry(0.158,0.014,6,32), silver, center);
    piece(new TorusGeometry(0.129,0.006,5,32), gold, center);
    piece(new TorusGeometry(0.104,0.008,6,24).rotateY(1.05).rotateZ(0.6), gold, center);
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12;
      const p = V(Math.sin(a)*0.158, tip+Math.cos(a)*0.158, 0);
      gem(p, i % 3 ? 0.014 : 0.028, i % 3 ? 0.028 : 0.083, gold, -a);
      gem(p.clone().add(V(0,0,0.017)), 0.01, 0.017, core, -a);
    }
    piece(new IcosahedronGeometry(0.064,1), core, center);
  }
  for (const [material, pieces] of batches) {
    const prim = doc.createPrimitive().setMaterial(material);
    for (const attr of ['position','normal']) {
      const values = new Float32Array(pieces.reduce((n,g) => n + g.attributes[attr].array.length, 0));
      let offset = 0;
      for (const g of pieces) {
        values.set(g.attributes[attr].array, offset);
        offset += g.attributes[attr].array.length;
      }
      prim.setAttribute(attr.toUpperCase(),doc.createAccessor().setBuffer(buffer).setType('VEC3').setArray(values));
    }
    mesh.addPrimitive(prim);
  }
  return doc;
}
