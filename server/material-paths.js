import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';

export const defaultRoot = fileURLToPath(new URL('../material-store',import.meta.url));
export const extendRoot = fileURLToPath(new URL('../material-store-extend', import.meta.url));
export const liteRoot = fileURLToPath(new URL('../material-store-lite', import.meta.url));

export function getMaterialRoot(mode = 'production') {
  const project = path.dirname(defaultRoot);
  const { MATERIAL_ROOT } = loadEnv(mode, project, 'MATERIAL_ROOT');
  return path.resolve(project, MATERIAL_ROOT || defaultRoot);
}

// Only path references used by the configurator and the animation build need
// translation. The HTTP asset handler still accepts indexed paths exclusively.
const directories = [
  ['Universal Base Characters[Source]/Base Characters/Exports/Godot - UE/', '人物/体型/'],
  ['Universal Animation Library[Pro]/Unreal-Godot/', '动作/'],
  ['Medieval Weapons Pack by Quaternius/FBX/', '装备/中世纪装备/'],
  ['Ultimate RPG Items Pack/FBX/', '装备/冒险物品/'],
  ['Ultimate Gun Pack/FBX/', '装备/现代装备/'],
  ['Fantasy Props MegaKit[Pro]/Exports/glTF/', '道具/工具/'],
];

function alternatePath(file) {
  // 烘焙器传入本机绝对路径，素材映射表统一使用正斜杠。
  file = file.split(path.sep).join('/');
  for (const [legacy,clean] of directories) {
    if (file.includes(legacy)) return file.replace(legacy,clean);
    if (file.includes(clean)) return file.replace(clean,legacy);
  }
  const parts = 'Modular Character Outfits - Fantasy[Source]/Exports/glTF (Godot-Unreal)/Modular Parts/';
  if (file.includes(parts)) {
    const [gender,style] = path.basename(file).split('_');
    const label = {Knight:'骑士', Wizard:'法师', Ranger:'游侠', Noble:'贵族', Peasant:'平民'}[style];
    return file.replace(parts,'服装/部件/' + (gender === 'Female' ? '女/' : '男/') + label + '/');
  }
}

export function modelPath(relative, exists) {
  const glb = relative.replace(/\.(?:gltf|fbx|obj)$/i,'.glb');
  if (exists(glb)) return glb;
  if (exists(relative)) return relative;
  const alternate = alternatePath(glb);
  if (alternate && exists(alternate)) return alternate;
  for (const name of [glb,alternate]) {
    if (!name) continue;
    const original = name.replace(/\.glb$/i,name.includes('/FBX/') ? '.fbx' : '.gltf');
    if (exists(original)) return original;
  }
  return relative;
}

// Skeleton and clip metadata live in the JSON chunk. Skip embedded 4K textures.
export function readModelJSON(file) {
  const model = modelPath(file,fs.existsSync);
  if (!/\.glb$/i.test(model)) return JSON.parse(fs.readFileSync(model,'utf8'));
  const fd = fs.openSync(model,'r');
  try {
    const header = Buffer.alloc(20);
    fs.readSync(fd,header,0,20,0);
    const length = header.readUInt32LE(12);
    if (header.toString('ascii',0,4) !== 'glTF' || header.toString('ascii',16,20) !== 'JSON' ||
        length > 64 * 1024 * 1024 || length+20 > fs.fstatSync(fd).size) throw Error('Invalid GLB header');
    const data = Buffer.alloc(length);
    fs.readSync(fd,data,0,length,20);
    return JSON.parse(data.toString('utf8'));
  } finally {
    fs.closeSync(fd);
  }
}
