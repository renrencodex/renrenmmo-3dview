// 银狼卫是独立创作的改版，原始骑士装仍来自只读库。分件规则由图鉴统一维护。
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { EXTTextureWebP } from '@gltf-transform/extensions';
import { NodeIO } from '@gltf-transform/core';

export const sourceDir = path.resolve(import.meta.dirname,'../generated/wolf-guard');
export const wolfGuard = {
  head:  ['W01','W02'],
  chest: ['01','06','W03','W09','W15'],
  hands: ['03','W10','W14'],
  legs:  ['04','W04','W05','W06','W07','W08','W13'],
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

// 骨架只有一套；贴图由同一材质引用。分件与游戏合包走同一映射。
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
