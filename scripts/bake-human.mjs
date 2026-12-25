// 两套原件只在离线生成时读取。共享相同关键帧，保留男女各自的绑定方向。
import { Document, NodeIO } from '@gltf-transform/core';
import { Matrix4, Quaternion, Vector3 } from 'three';
import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { workCurves, workPhases } from './work-motion.mjs';
import labels from './human-actions.json' with { type:'json' };

const io = new NodeIO();
const input = process.argv[2];
if (!input || input.startsWith('--')) throw Error('请指定包含男性人物动作.glb、女性人物动作.glb 的目录');
const directory = new URL('../generated/animations/Human/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const jointName = n => n.getName() === 'head' ? 'Head' : n.getName();

// 场景节点可能停在导出时的任意帧，必须用蒙皮逆绑定矩阵还原 T 姿。
async function readSource(file) {
  const bytes = fs.readFileSync(path.join(input,file));
  const doc = await io.readBinary(bytes);
  const skin = doc.getRoot().listSkins()[0];
  const joints = skin.listJoints();
  const inverse = skin.getInverseBindMatrices().getArray();
  const poses = new Map();
  for (const [i,node] of joints.entries()) {
    const parent = joints.indexOf(node.getParentNode());
    const local = new Matrix4().fromArray(inverse,i*16).invert();
    if (parent >= 0) local.premultiply(new Matrix4().fromArray(inverse,parent*16));
    const t = new Vector3(), r = new Quaternion(), scale = new Vector3();
    local.decompose(t,r,scale);
    if (scale.distanceTo(new Vector3(1,1,1)) > .001) throw Error(file+' 存在非单位骨骼缩放');
    poses.set(jointName(node), { parent:parent >= 0 ? jointName(joints[parent]) : null,
      t:t.toArray(), q:r.normalize().toArray() });
  }
  const clips = new Map();
  for (const animation of doc.getRoot().listAnimations()) {
    const name = animation.getName();
    const tracks = new Map();
    for (const channel of animation.listChannels()) {
      const bone = jointName(channel.getTargetNode());
      const property = channel.getTargetPath();
      const sampler = channel.getSampler();
      const times = sampler.getInput().getArray(), values = sampler.getOutput().getArray();
      const interpolation = sampler.getInterpolation();
      if (!poses.has(bone) || !['STEP','LINEAR'].includes(interpolation) ||
          !(property === 'rotation' || property === 'translation' && ['root','pelvis'].includes(bone)) ||
          !times.every((t,i) => Number.isFinite(t) && (i === 0 ? t >= 0 : t > times[i-1])) ||
          !values.every(Number.isFinite)) throw Error('无效轨道 '+name+'/'+bone);
      tracks.set(bone+'.'+property,{ bone, property, times, values, interpolation });
    }
    if (!Object.hasOwn(labels,name) || clips.has(name) || tracks.size !== animation.listChannels().length ||
        !tracks.has('pelvis.translation') || [...poses.keys()].some(b => !tracks.has(b+'.rotation')))
      throw Error('动作重名、未登记或缺少轨道 '+name);
    clips.set(name,tracks);
  }
  if (poses.size !== 66 || clips.size !== 250) throw Error(file+' 骨骼或动作数量不符');
  return { origin:{ file, sha256:sha(bytes) }, poses, clips };
}

const male = await readSource('男性人物动作.glb');
const female = await readSource('女性人物动作.glb');
for (const [name,tracks] of male.clips) {
  if (!isDeepStrictEqual(tracks,female.clips.get(name))) throw Error(name+' 男女关键帧不同，不能共用');
}

// 游戏复用现有事件名和时长，不在客户端请求整套图鉴动作。
const game = {
  Idle_A:'Idle_Loop', Idle_Talking:'Idle_Talking_Loop', Idle_ShakeOff:'Idle_Tired_Loop',
  Jog:'Jog_Free_Loop', Hit_Chest:'Hit_Chest', Hit_Head:'Hit_Head',
  Punch_Jab:'Punch_Jab', Punch_Cross:'Punch_Cross', Idle_Sword:'Sword_Idle', Sword_Attack:'Sword_Attack',
  Interact:'Interact', Chest_Open:'Chest_Open', Fixing_Kneeling:'Fixing_Kneeling',
  Roll:'Roll', Jump_Start:'Jump_Start', Jump_air:'Jump_Loop', Jump_Land:'Jump_Land', Kick_Front:'Kick',
};
const work = Object.keys(workPhases);
function packFor(name) {
  if (game[name] || work.includes(name)) return 'player';
  if (/^(Walk|Run|Jump|Climb|Crawl|Crouch|Dodge|Flying|Swim|Slide|Strafe|Turn|Rope|Ledge|Sprint|Roll|Ladder|Pipe|Wall|Ninja)/.test(name)) return 'movement';
  if (/^(Pistol|Rifle|Sword|Spell|Shield|Spear|Weapon|Bow_|Dagger|Dual|Staff|Two|Polearm|One_Hand)/.test(name)) return 'weapons';
  if (/^(Zombie|Attack|Kick|Melee|Death|Hit|Punch|Fighting|Defense|Defend|Dizzy|Power|Throw|Grenade|Knife|Levitate|Overhand|Spin)/.test(name)) return 'combat';
  return 'daily';
}
const cyclic = /(^Idle_|_Idle($|_)|^Walk($|_)|^Jog$|^Sprint$|^Dance_|^Crawl$|^Strafe_|^Climb_(Ladder|Wall)$|^Crouch_Walk$|^Run_(Anime|Female|Stealth)$|^Swim_|^Zombie_(Walk|Run)|_(Run|Walk)$|^Jump_air$|^Freefall$|^Flying_|^Mining$|^Chop_|^Hammering$|^Clapping$|^Shivering$|^Meditate$|^Drumming$|^Guitar_Playing$|^Sleeping$|^Moonwalk$)/;
const manifest = { sources:[male.origin,female.origin], packs:{}, clips:[] };
const files = new Map();
for (const pack of ['player','movement','weapons','combat','daily']) {
  const doc = new Document(), scene = doc.createScene(), buffer = doc.createBuffer();
  const nodes = new Map(), samples = new Map();
  for (const [name,pose] of male.poses) {
    const other = female.poses.get(name);
    if (!other || pose.parent !== other.parent) throw Error('男女层级不符 '+name);
    if (name === 'head_leaf') continue;
    // 两个文件的骨盆轨道均以同一套动画骨长为单位，不能用女模网格的髋高二次缩放。
    const t = pose.parent ? pose.t : [0,0,0];
    nodes.set(name,doc.createNode(name).setTranslation(t).setRotation(pose.q).setExtras({ femaleRotation:other.q }));
  }
  for (const [name,node] of nodes) (nodes.get(male.poses.get(name).parent) || scene).addChild(node);
  function accessor(type,values) {
    const key = type+sha(values);
    if (!samples.has(key)) samples.set(key,doc.createAccessor().setType(type).setArray(values).setBuffer(buffer));
    return samples.get(key);
  }
  for (const [id,tracks] of male.clips) {
    if (packFor(id) !== pack) continue;
    const name = 'Human_'+id;
    const animation = doc.createAnimation(name);
    let duration = 0;
    for (const {bone,property,times,values,interpolation} of tracks.values()) {
      if (bone === 'head_leaf') continue;
      // 来源中部分压缩四元数不是单位长度，直接插值会使足骨和挂点发生微小缩放。
      if (property === 'rotation') {
        const q = new Quaternion();
        for (let i=0; i<values.length; i+=4) {
          q.fromArray(values,i);
          if (Math.abs(q.length()-1) > .002) throw Error('无效旋转 '+name+'/'+bone);
          q.normalize().toArray(values,i);
        }
      }
      const sampler = doc.createAnimationSampler().setInput(accessor('SCALAR',times))
        .setOutput(accessor(property === 'rotation' ? 'VEC4' : 'VEC3',values)).setInterpolation(interpolation);
      animation.addSampler(sampler).addChannel(doc.createAnimationChannel()
        .setTargetNode(nodes.get(bone)).setTargetPath(property).setSampler(sampler));
      duration = Math.max(duration,times.at(-1));
    }
    manifest.clips.push({ name, label:labels[id], pack, duration, loop:cyclic.test(id), game:game[id] });
  }
  const bytes = await io.writeBinary(doc);
  files.set(pack+'.glb',bytes);
  manifest.packs[pack] = sha(bytes);
}
files.set('../../../src/lib/workMotion.json',JSON.stringify(await workCurves(files.get('player.glb')))+'\n');
files.set('manifest.json',JSON.stringify(manifest,null,2)+'\n');
const check = process.argv.includes('--check');
if (!check) fs.mkdirSync(directory,{recursive:true});
for (const [file,data] of files) {
  const url = new URL(file,directory);
  if (check) {
    const actual = typeof data === 'string' ? fs.readFileSync(url,'utf8').replaceAll('\r\n','\n') : fs.readFileSync(url);
    if (sha(actual) !== sha(data)) throw Error(file+' 与动作源不符');
  } else fs.writeFileSync(url,data);
}
console.log(check ? '已验证' : '已生成',manifest.clips.length,'个人物动作，男女双绑定，5 个按需加载包');
