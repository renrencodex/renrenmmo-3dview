// 银狼卫是独立创作的改版，原始骑士装仍来自只读库。分件规则由图鉴统一维护。
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { EXTTextureWebP } from '@gltf-transform/extensions';
import { NodeIO } from '@gltf-transform/core';
import { Matrix3, Vector3 } from 'three';

export const sourceDir = path.resolve(import.meta.dirname,'../generated/wolf-guard');
export const wolfGuard = {
  head:  ['W01','W02'],
  chest: ['01','06','W09','W15'],
  shoulders: ['W03'],
  belt: ['W05'],
  hands: ['03','W10','W14'],
  legs:  ['04','W04','W06','W07','W08','W13'],
  feet:  ['05','W11','W12'],
};
const sourceName = 'male_wolf_guard.glb';
const sha = data => createHash('sha256').update(data).digest('hex');
const inputHash = 'e84e6c54e8b46fe3ce9d8e3c8950a74267316cf247c182e8dd776deaf4cc6d0d';

export function readWolfGuard() {
  const data = fs.readFileSync(path.join(sourceDir,sourceName));
  if (sha(data) !== inputHash) throw Error('银狼卫与确认稿不符，请检查素材库制作源');
  return data;
}

// 确认稿是米制 T 姿势，Y 向上，Z 向前。围绕各段关节收围，保留眼缝高度、手指和鞋底。
function ease(a,b,t) {
  const u = Math.max(0, Math.min(1, (t-a)/(b-a)));
  return u*u*(3-2*u);
}
function fittedPoint(key,side,x,y,z) {
  const a = Math.abs(x);
  if (key === 'W01' || key === 'W02') {
    // 盔壳和护颏在接缝处共用一条轮廓。缩短盔尾，保留面甲前端的鼻梁空间。
    const jaw = 1-ease(1.59,1.67,y);
    const rear = 1-ease(-.135,.04,z);
    const crown = .005*ease(1.69,1.78,y);
    return [x*(.935-.015*jaw),y-crown,z*(.946-.034*rear-.012*jaw)];
  }
  if (key === 'W03') {
    // 叠片顺上臂延伸，压低外拱，不缩短内侧护缘。
    return [x-side*(.009+.009*ease(.14,.35,a)), 1.432+(y-1.438)*.855, -.063+(z+.063)*.866];
  }
  if (key === '03' || key === 'W10' || key === 'W14') {
    const forearm = ease(.315,.45,a)*(1-ease(.625,.705,a));
    const scale = 1-.032*(1-ease(.60,.695,a))-.098*forearm;
    return [x,1.442+(y-1.442)*scale,-.064+(z+.064)*scale];
  }
  if (key === '04' || key === '05' || key === 'W11' || key === 'W12' || key === 'W13') {
    // 同侧膝、胫和靴筒共享轮廓；护膝保留转动间隙，至大腿根逐渐恢复宽度。
    const upper = ease(.545,.747,y);
    const tight = ease(.045,.185,y)*(1-.73*upper);
    const pivot = -.079+.034*ease(.215,.53,y);
    const center = (side || Math.max(-1,Math.min(1,x/.068)))*.091;
    // 大腿内甲藏到护裙的叠片下方，膝部仍以各自的关节为轴。
    const inset = key === '04' ? ease(.65,.812,y)*(1-ease(.96,1.05,y)) : 0;
    return [(center+(x-center)*(1-.135*tight))*(1-.085*inset),y,
      pivot+(z-pivot)*(1-.136*tight-.086*inset)];
  }
  if (key === '06') {
    const lower = 1-ease(1.41,1.53,y);
    const neck = ease(1.446,1.54,y);
    return [x*(1-.055*lower-.073*neck),y-.004*lower,z*(1-.060*lower-.068*neck)];
  }
  if (key === 'W09') {
    const free = 1-ease(1.225,1.51,y);
    // 披风上缘随围领内收，仍压在围巾褶皱下面。
    const nape = ease(1.38,1.515,y);
    return [x*(1-.075*free-.074*nape),y,z+.028*free+.016*nape];
  }
  // 内衬、胸甲、腰带、下摆沿同一截面移动，保持饰条和铆钉的间距。
  const hip = 1-ease(.84,1.065,y);
  const chest = ease(1.10,1.275,y);
  const collar = 1-ease(1.395,1.51,y);
  const width = 1-(.058+.033*hip-.017*chest)*collar;
  const depth = 1-(.111+.024*chest-.024*hip)*collar;
  if (key === 'W08') {
    const free = 1-ease(.74,1.007,y);
    return [x*(width-.028*free),y,-.021+(z+.021)*depth-.014*free];
  }
  return [x*width,y,-.021+(z+.021)*depth];
}

// 让原本只跟随骨盆的披风下摆随脊柱前倾向后扬起，围领仍沿用原来的绑定。
function fitMantle(node,prim) {
  const bones = node.getSkin().listJoints().map(j=>j.getName());
  const pelvis = bones.indexOf('pelvis'), spine = bones.indexOf('spine_02');
  if (pelvis<0 || spine<0) throw Error('银狼卫披风缺少绑定关节');
  const position = prim.getAttribute('POSITION');
  const joints = prim.getAttribute('JOINTS_0'), weights = prim.getAttribute('WEIGHTS_0');
  const p = [], ids = [], w = [];
  for (let i=0; i<position.getCount(); i++) {
    const lift = .78*(1-ease(1.01,1.18,position.getElement(i,p)[1]));
    if (!lift) continue;
    joints.getElement(i,ids);
    weights.getElement(i,w);
    const from = ids.indexOf(pelvis);
    if (from<0 || !w[from]) continue;
    let to = ids.indexOf(spine);
    if (to<0) {
      to = w.indexOf(0);
      if (to<0) throw Error('银狼卫披风顶点没有空余权重');
      ids[to] = spine;
      joints.setElement(i,ids);
    }
    const moved = w[from]*lift;
    w[from] -= moved;
    w[to] += moved;
    weights.setElement(i,w);
  }
}

function localBasis(basis,point,x,y,z,q) {
  const d = .00001;
  const u = point(x+d,y,z), w = point(x,y+d,z), f = point(x,y,z+d);
  basis.set(u[0]-q[0],w[0]-q[0],f[0]-q[0],
    u[1]-q[1],w[1]-q[1],f[1]-q[1],
    u[2]-q[2],w[2]-q[2],f[2]-q[2]).multiplyScalar(1/d);
}

// 沿原有披风生成相对形态键。领口不动，腰后先让出护裙的空间，再让下摆向后扬。
// 两个相差四分之一周期的波形叠加后，褶皱随步伐从上向下传播。
const mantleTargets = ['MantleLift','MantleWaveSin','MantleWaveCos','MantleSway'];
function mantlePoint(index,x,y,z) {
  const fall = Math.max(0,(index===0 ? 1.455 : 1.12)-y);
  const u = fall/(index===0 ? .975 : .635);
  const free = ease(0,.27,u);
  if (index===0) {
    const angle = ease(0,.19,u)*(.35+.105*u);
    // 肘部摆到身后时将两边向内收，在背甲下方让出手臂的摆动空间。
    const elbow = ease(.042,.158,Math.abs(x))*ease(.94,1.205,y)*(1-ease(1.313,1.455,y));
    const s = Math.sin(angle), c = Math.cos(angle);
    const depth = z+.192;
    return [x*(1+.034*u*free-.24*elbow),1.455-fall*c-depth*s,-.192+depth*c-fall*s-.065*elbow];
  }
  if (index===3) {
    const sway = free*u*u;
    return [x+.054*sway,y-.085*x*sway,z-.138*x*sway];
  }
  const phase = 4*u+2.5*x;
  const wave = (index===1 ? Math.cos(phase) : -Math.sin(phase))*u*u*free;
  return [x,y+.048*wave,z-.043*wave];
}
function addMantleTargets(doc,mesh) {
  mesh.setExtras({...mesh.getExtras(),targetNames:mantleTargets});
  mesh.setWeights(mantleTargets.map(()=>0));
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION');
    for (const [index,name] of mantleTargets.entries()) {
      const target = doc.createPrimitiveTarget(name);
      const sculpt = (x,y,z)=>mantlePoint(index,x,y,z);
      const delta = pos.clone().setArray(new Float32Array(pos.getCount()*3));
      const normal = prim.getAttribute('NORMAL');
      const dn = normal.clone().setArray(new Float32Array(pos.getCount()*3));
      const basis = new Matrix3(), v = new Vector3();
      const p = [], n = [];
      for (let i=0; i<pos.getCount(); i++) {
        const [x,y,z] = pos.getElement(i,p);
        if (y>=1.455) continue;
        const q = sculpt(x,y,z);
        delta.setElement(i,[q[0]-x,q[1]-y,q[2]-z]);
        localBasis(basis,sculpt,x,y,z,q);
        v.fromArray(normal.getElement(i,n)).applyMatrix3(basis.invert().transpose()).normalize();
        dn.setElement(i,[v.x-n[0],v.y-n[1],v.z-n[2]]);
      }
      target.setAttribute('POSITION',delta).setAttribute('NORMAL',dn);
      prim.addTarget(target);
    }
  }
}

// 通过局部变换的导数同步修正法线和切线。原 UV、硬边、金属刻纹和切线手性不变。
function fitMesh(node,key) {
  const name = node.getName();
  const side = /(_l| L)$/.test(name) ? 1 : /(_r| R)$/.test(name) ? -1 : 0;
  const point = (x,y,z) => fittedPoint(key,side,x,y,z);
  const basis = new Matrix3(), normalMatrix = new Matrix3();
  const v = new Vector3(), p = [], n = [], t = [];
  for (const prim of node.getMesh().listPrimitives()) {
    if (key==='W09') fitMantle(node,prim);
    const xyz = prim.getAttribute('POSITION'), normal = prim.getAttribute('NORMAL');
    const tangent = prim.getAttribute('TANGENT');
    for (let i=0; i<xyz.getCount(); i++) {
      const [x,y,z] = xyz.getElement(i,p);
      const q = point(x,y,z);
      localBasis(basis,point,x,y,z,q);
      if (!(basis.determinant() > 0)) throw Error('银狼卫收身产生翻面 '+name);
      normalMatrix.copy(basis).invert().transpose();
      xyz.setElement(i,q);
      v.fromArray(normal.getElement(i,n)).applyMatrix3(normalMatrix).normalize();
      normal.setElement(i,v.toArray(n));
      if (tangent) {
        v.fromArray(tangent.getElement(i,t)).applyMatrix3(basis).normalize();
        tangent.setElement(i,v.toArray(t));
      }
    }
  }
}

// 全精度整套试穿时使用相同的贴合处理，保留确认稿的待机动画。
export function fitWolfGuard(doc) {
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh()) continue;
    const key = node.getName().split(' ')[0];
    fitMesh(node,key);
    if (key==='W09') addMantleTargets(doc,node.getMesh());
  }
}

// 分件和游戏合包共用一次贴合处理，保留原骨架和材质引用。
export function partitionWolfGuard(doc, only) {
  const root = doc.getRoot(), scene = root.getDefaultScene() || root.listScenes()[0];
  if (root.listSkins().length !== 1 || root.listSkins()[0].listJoints().length !== 65) throw Error('银狼卫骨架不完整');
  for (const animation of root.listAnimations()) animation.dispose();
  const groups = {};
  const names = new Set();
  for (const [slot,keys] of Object.entries(wolfGuard)) {
    if (only && only !== slot) continue;
    const group = groups[slot] = doc.createNode('Outfit_'+slot);
    scene.addChild(group);
    for (const name of keys) names.add(name);
  }
  for (const node of [...root.listNodes()]) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const key = node.getName().split(' ')[0];
    const matches = Object.keys(wolfGuard).filter(s => wolfGuard[s].includes(key));
    if (matches.length !== 1 || !node.getSkin() || !scene.listChildren().includes(node)) throw Error('未分配的银狼卫部件 '+node.getName());
    const slot = matches[0];
    if (only && only !== slot) {
      for (const p of mesh.listPrimitives()) p.dispose();
      mesh.dispose();
      node.dispose();
    } else {
      names.delete(key);
      scene.removeChild(node);
      groups[slot].addChild(node);
    }
  }
  if (names.size) throw Error('银狼卫缺少部件 '+[...names].join(','));
  fitWolfGuard(doc);
  for (const p of [...root.listMaterials(),...root.listTextures(),...root.listAccessors()]) {
    if (p.listParents().every(parent => parent === root)) p.dispose();
  }
  return groups;
}

async function split(check) {
  const bytes = readWolfGuard(), io = new NodeIO().registerExtensions([EXTTextureWebP]);
  const parts = {};
  const dir = path.resolve(import.meta.dirname,'../.material-work/wolf-guard/parts');
  if (!check) fs.mkdirSync(dir,{recursive:true});
  function publish(name,data) {
    const target = path.join(dir,name);
    if (!check) fs.writeFileSync(target,data);
    else if (!fs.readFileSync(target).equals(data)) throw Error('请重新拆分银狼卫 '+name);
  }
  for (const slot of Object.keys(wolfGuard)) {
    const doc = await io.readBinary(bytes);
    partitionWolfGuard(doc,slot);
    const data = await io.writeBinary(doc);
    const file = 'wolf_guard_'+slot+'.glb';
    parts[slot] = {file,sha256:sha(data),meshes:doc.getRoot().listMeshes().length};
    publish(file,data);
  }
  publish('manifest.json',Buffer.from(JSON.stringify({source:sourceName,sha256:inputHash,parts},null,2)+'\n'));
  console.log(check?'银狼卫分件一致':'银狼卫拆分完成',Object.keys(parts));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await split(process.argv.includes('--check'));
