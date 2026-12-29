// 在经核对的游戏基础骨架上调整成年女版。保留原有动作名、挂点与体型分支。
import { createRequire } from 'node:module'
import * as T from 'three'
import { fitHandPoint, handScale } from './figure-detail.mjs'
import { bakeSkin } from './figure-surface.mjs'
import { detailPortrait, paintPortrait } from './figure-portrait.mjs'
import { figure, byHeight, storeBody } from './figure-sculpt.mjs'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const rd=n=>Math.round(n*10)/10
const files=['characters-v2/human_female_regular','characters-v2/human_female']
function meshes(root){const out=[];root.traverse(n=>{if(n.isSkinnedMesh)out.push(n)});return out}
async function getGLB(bytes){
 const b=bytes
 let len=b.readUInt32LE(12);let d=JSON.parse(b.toString('utf8',20,20+len))
 for(const mat of d.materials||[]){delete mat.pbrMetallicRoughness?.baseColorTexture;delete mat.pbrMetallicRoughness?.metallicRoughnessTexture;delete mat.normalTexture;delete mat.occlusionTexture;delete mat.emissiveTexture;delete mat.extensions}
 delete d.textures;delete d.images;delete d.samplers;
 const j=Buffer.from(JSON.stringify(d),'utf-8'),size=(j.length+3)&~3;const a=Buffer.alloc(b.length-len+size,32);b.copy(a,0,0,20);j.copy(a,20);b.copy(a,20+size,20+len);a.writeUInt32LE(size,12);a.writeUInt32LE(a.length,8)
 const glb=await new GLTFLoader().parseAsync(a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength),'');glb.scene.updateMatrixWorld(true);return glb
}

function glb(b){
 const l=b.readUInt32LE(12),d=JSON.parse(b.toString('utf8',20,20+l)),bin=b.subarray(28+l,28+l+d.buffers[0].byteLength);
 assert.equal(b.readUInt32LE(8),b.length);assert.equal(b.toString('ascii',24+l,27+l),'BIN');return {b,d,bin}
}
function encode(d,chunks){
 const join=Buffer.concat(chunks);d.buffers[0].byteLength=join.length
 const json=Buffer.from(JSON.stringify(d)),jsize=(json.length+3)&~3,bsize=(join.length+3)&~3
 const b=Buffer.alloc(28+jsize+bsize)
 b.write('glTF',0);b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);b.writeUInt32LE(jsize,12);b.write('JSON',16);b.fill(32,20,20+jsize);json.copy(b,20)
 b.writeUInt32LE(bsize,20+jsize);b.write('BIN\0',24+jsize);join.copy(b,28+jsize);return b
}
function shiftRig(d,bin){
 const parents=new Map()
 d.nodes.forEach((n,i)=>(n.children||[]).forEach(c=>parents.set(c,i)))
 const mat0=new Map()
 const orig=i=>{
 if(mat0.has(i))return mat0.get(i)
 let n=d.nodes[i]
 let local=n.matrix?new T.Matrix4().fromArray(n.matrix):new T.Matrix4().compose(new T.Vector3(...(n.translation||[0,0,0])),new T.Quaternion(...(n.rotation||[0,0,0,1])).normalize(),new T.Vector3(...(n.scale||[1,1,1])))
 let g=parents.has(i)?orig(parents.get(i)).clone().multiply(local):local
 mat0.set(i,g);return g
 }
 d.nodes.forEach((_,i)=>orig(i))
 function dy(i){
  if(!parents.has(i))return 0
  const name=d.nodes[i].name
  if(name==='pelvis')return figure.pelvis
  if(name==='spine_01')return byHeight(orig(i).elements[13])
  if(name==='spine_02')return figure.upper
  if(/^calf_[lr]$/.test(name))return figure.knee
  if(/^foot_[lr]$/.test(name))return 0
  return dy(parents.get(i))
 }
 // 掌骨和指骨共用缩小后的手型，挂点不继承缩放。只改指节的静止位置，
 // 不给骨骼加 scale，这样额外装载的武器、动作包和特效仍按原尺寸工作。
 const shifts=d.nodes.map((n,i)=>{
  const shift=new T.Vector3(0,dy(i),0)
  const wrist=/^hand_[lr]$/.test(n.name)
  if(!wrist&&!/^(thumb|index|middle|ring|pinky)_0[1234](_leaf)?_[lr]$/.test(n.name))return shift
  const g=orig(i),point=new T.Vector3().setFromMatrixPosition(g).add(shift)
  const diff=fitHandPoint(point).sub(point)
  // 服装有独立的逆绑定矩阵。以关节局部空间记录手套的缩放及掌心偏移。
  // 指节已平移至新位置，不需要再加偏移。
  const offset=wrist?diff.clone().applyMatrix3(new T.Matrix3().setFromMatrix4(g).invert()):new T.Vector3()
  if(!n.name.includes('_leaf_'))n.extras={...n.extras,gloveFit:[handScale,...offset.toArray()]}
  return wrist?shift:shift.add(diff)
 })
 for(const clip of d.animations)for(const {target} of clip.channels){
  if(d.nodes[target.node].extras?.gloveFit)assert.equal(target.path,'rotation','手部轨道需要重新适配')
 }
 for(let i=0;i<d.nodes.length;i++){
  const p=parents.get(i);if(p==null)continue
  const delta=shifts[i].clone().sub(shifts[p])
  if(delta.lengthSq()<1e-16)continue
  const n=d.nodes[i]
  assert(!n.matrix)
  delta.applyMatrix3(new T.Matrix3().setFromMatrix4(orig(p)).invert())
  n.translation=new T.Vector3(...(n.translation||[0,0,0])).add(delta).toArray()
 }
 const done=new Set()
 for(let sk of d.skins){
 const k=sk.inverseBindMatrices
 if(done.has(k))continue
 done.add(k)
 let a=d.accessors[k],view=d.bufferViews[a.bufferView]
 assert(a.componentType===5126&&a.type==='MAT4')
 for(let j=0;j<a.count;j++){
 const ix=sk.joints[j],s=shifts[ix]
 if(!s.lengthSq())continue
 const off=(view.byteOffset||0)+(a.byteOffset||0)+j*(view.byteStride||64)
 const A=new T.Matrix4().fromArray(Array.from({length:16},(_,l)=>bin.readFloatLE(off+4*l)))
 const G=orig(ix),delta=new T.Matrix4().makeTranslation(-s.x,-s.y,-s.z)
 const B=G.clone().invert().multiply(delta).multiply(G).multiply(A)
 for(let l=0;l<16;l++)bin.writeFloatLE(B.elements[l],off+4*l)
 }
 }
}

// 写入新的顶点流并压紧已用的缓冲区，避免把旧的身体和索引重复带入客户端。
function compact(doc,bytes){
 const used=new Map()
 for(const a of doc.accessors){
  const n=a.bufferView
  if(!used.has(n))used.set(n,[])
  used.get(n).push(a)
 }
 for(const image of doc.images)used.set(image.bufferView,[])
 const views=[],chunks=[],map=new Map()
 let pos=0
 for(const [index,view] of doc.bufferViews.entries()){
  if(!used.has(index))continue
  const owners=used.get(index)
  let length=view.byteLength
  if(owners.length&&owners.every(a=>a.type==='SCALAR'&&a.componentType===5123)&&!view.byteStride){
   length=Math.max(...owners.map(a=>(a.byteOffset||0)+a.count*2))
  }
  const offset=view.byteOffset||0,pad=(4-length%4)%4
  assert(length<=view.byteLength)
  map.set(index,views.length)
  views.push({...view,byteOffset:pos,byteLength:length})
  chunks.push(bytes.subarray(offset,offset+length),Buffer.alloc(pad))
  pos+=length+pad
 }
 for(const entry of [...doc.accessors,...doc.images])entry.bufferView=map.get(entry.bufferView)
 doc.bufferViews=views
 return encode(doc,chunks)
}

// 评估真实的肩部关节变换。局部顶点与上身骨架一起增高，先还原相同的坐标系。
// 左右手的姿势同时用于两肩，避免惯用手影响静态对称性。
function shoulderSamples(model,mesh) {
  const {bones,boneInverses}=mesh.skeleton;
  const mirror=bones.map(b=>bones.findIndex(other=>other.name===b.name.replace(/_[lr]$/,s=>s==='_l'?'_r':'_l')));
  assert(mirror.every(i=>i>=0),'肩部校正需要左右对应的骨架');
  const reflection=new T.Matrix4().makeScale(-1,1,1);
  const result=[];
  const mixer=new T.AnimationMixer(model.scene);
  // 相位均为动作时长的比例，换弹和翻滚时肘部快速跨过中线，单独加密采样。
  const frames=[
    ['Idle_Loop',.12],['GroundSit_Exit',.22],['Jog_Left_Loop',.375],['Hit_Shoulder_L',0],
    ['Punch_Cross',.25],['Pistol_Aim_Up',0],['Pistol_Aim_Down',0],
    ['Pistol_Shoot',.45],['Fixing_Kneeling',.25],['GroundSit_Enter',.3],['Pistol_Reload',.2],
    ['Pistol_Reload',.237],['Pistol_Reload',.255],['Pistol_Reload',.27],
    ['Kick',.35],['Roll',.1],['Roll',.201],['Sword_Attack',.626],['Death02',.4],['Jog_Fwd_Loop',.22],
  ];
  for(const [name,t] of frames){
    const clip=model.animations.find(c=>c.name===name);
    assert(clip,name);
    mixer.clipAction(clip).play();
    mixer.setTime(clip.duration*t);
    model.scene.updateMatrixWorld(true);
    const matrices=bones.map((b,i)=>b.matrixWorld.clone().multiply(boneInverses[i]));
    result.push(matrices,mirror.map(i=>reflection.clone().multiply(matrices[i]).multiply(reflection)));
    mixer.stopAllAction();
  }
  mixer.uncacheRoot(model.scene);
  model.scene.updateMatrixWorld(true);
  const standing=bones.map(b=>{
    if(!/^upperarm_[lr]$/.test(b.name))return new T.Matrix4();
    const p=b.getWorldPosition(new T.Vector3());
    return new T.Matrix4().makeTranslation(p).multiply(new T.Matrix4().makeRotationZ(
      -Math.sign(p.x)*77.7*Math.PI/180)).multiply(new T.Matrix4().makeTranslation(p.negate()));
  });
  return [standing,...result];
}


export async function alter(source,athletic=false,textures={}){
 const {d,bin}=glb(Buffer.from(source))
 const model=await getGLB(source),used=meshes(model.scene)
 const data=[],stream=(id,values,n,bounds=false,normalized=false)=>{
  const old=d.accessors[id],componentType=values instanceof Float32Array?5126:values instanceof Uint16Array?5123:5121
  const count=values.length/n
  assert(Number.isInteger(count)&&count>0)
  const entry={type:old.type,componentType,count,bufferView:d.bufferViews.length}
  if(normalized)entry.normalized=true
  if(bounds){
   entry.min=Array(n).fill(Infinity);entry.max=Array(n).fill(-Infinity)
   for(let i=0;i<values.length;i++){
    const j=i%n,v=values[i];assert(Number.isFinite(v))
    entry.min[j]=Math.min(entry.min[j],v);entry.max[j]=Math.max(entry.max[j],v)
   }
  }
  d.accessors[id]=entry
  const bytes=Buffer.from(values.buffer,values.byteOffset,values.byteLength)
  const pad=Buffer.alloc((4-bytes.length%4)%4)
  d.bufferViews.push({buffer:0,byteOffset:off,byteLength:bytes.length,target:n===1?34963:34962})
  data.push(bytes,pad)
  off+=bytes.length+pad.length
 }
 let off=(bin.length+3)&~3
 const parts=used.filter(m=>m.name.startsWith('Body_'))
 const body=d.meshes.find(m=>m.name==='Body')
 assert(parts.length===7&&body.primitives.length===7)
 const index=parts.map(m=>Array.from(m.geometry.index.array))
 const sample=new T.Vector3()
 for(const m of [parts[0],...used.filter(m=>!parts.includes(m))]){
  // 此基础库采用单位模型矩阵，顶点与骨架使用同一绑定空间。
  const pos=m.geometry.attributes.position
  for(let i=0;i<pos.count;i++){
   const raw=new T.Vector3().fromBufferAttribute(pos,i)
   const world=m.getVertexPosition(i,sample).applyMatrix4(m.matrixWorld)
   assert(raw.distanceToSquared(world)<1e-10,'基础网格的绑定空间已变动')
  }
  assert(m===parts[0]||['Eyebrows','Eyes'].includes(m.name))
 }
 const surface=storeBody(d,body,parts[0],index,stream,athletic,shoulderSamples(model,parts[0]))
 detailPortrait(d,used,surface,stream,figure.upper,athletic)
 function embed(image,bytes){
   image.bufferView=d.bufferViews.length
   d.bufferViews.push({buffer:0,byteOffset:off,byteLength:bytes.length})
   const pad=Buffer.alloc((4-bytes.length%4)%4)
   data.push(bytes,pad);off+=bytes.length+pad.length
 }
 const skin=d.images.find(img=>img.name==='Skin')
 const block=d.bufferViews[skin.bufferView]
 const atlas=bin.subarray(block.byteOffset,block.byteOffset+block.byteLength)
 const {sharp,skinAtlas}=textures
 // 交付工程可选内嵌烘焙稿以便离线复建。素材库由游戏工具链从原贴图重新烘焙。
 assert((typeof sharp==='function')!==Buffer.isBuffer(skinAtlas),'需要 sharp 或已烘焙的身体贴图')
 const baked=skinAtlas??await bakeSkin(sharp,atlas,surface,athletic)
 assert(baked.toString('ascii',0,4)==='RIFF'&&baked.toString('ascii',8,12)==='WEBP')
 embed(skin,baked)
 paintPortrait((name,bytes)=>{
   const i=d.images.findIndex(img=>img.name===name)
   const image=d.images[i]
   const texture=d.textures.find(tex=>tex.extensions?.EXT_texture_webp?.source===i)
   assert(image && texture)
   delete texture.extensions.EXT_texture_webp
   if(!Object.keys(texture.extensions).length)delete texture.extensions
   texture.source=i
   image.mimeType='image/png'
   embed(image,bytes)
 })
 d.asset.extras={...d.asset.extras,figure:figure.name,reference:figure.reference}
 shiftRig(d,bin)
 return compact(d,Buffer.concat([bin,Buffer.alloc((4-bin.length%4)%4),...data]))
}
const fps=60
// 脚底、手掌或背部都可能接地。每帧计算所有身体顶点的世界高度，
// 预存绑定坐标及非零权重，只对每根骨骼求一次世界变换的 Y 行。
function lowMaker(root){
 const parts=meshes(root).filter(m=>m.name.startsWith('Body_'))
 const mesh=parts[0],{bones,boneInverses}=mesh.skeleton
 const a=mesh.geometry.attributes
 assert(parts.every(p=>p.skeleton===mesh.skeleton && p.geometry.attributes.position===a.position))
 const indices=[...new Set(parts.flatMap(p=>Array.from(p.geometry.index.array)))]
 assert(indices.length>5000)
 const pos=new Float64Array(indices.length*3),weights=new Float64Array(indices.length*4)
 const offsets=new Uint16Array(indices.length*4),ends=new Uint32Array(indices.length)
 const v=new T.Vector3(),world=new T.Matrix4(),matrix=new T.Matrix4()
 const rows=new Float64Array(bones.length*4)
 let cursor=0
 for(const [i,id] of indices.entries()){
  v.fromBufferAttribute(a.position,id).applyMatrix4(mesh.bindMatrix).toArray(pos,i*3)
  for(let j=0;j<4;j++){
   const w=a.skinWeight.getComponent(id,j)
   if(!w)continue
   offsets[cursor]=a.skinIndex.getComponent(id,j)*4
   weights[cursor++]=w
  }
  ends[i]=cursor
 }
 return ()=>{
  root.updateMatrixWorld(true)
  world.multiplyMatrices(mesh.matrixWorld,mesh.bindMatrixInverse)
  for(let j=0;j<bones.length;j++){
   const m=matrix.multiplyMatrices(bones[j].matrixWorld,boneInverses[j]).premultiply(world).elements
   for(let c=0;c<4;c++)rows[j*4+c]=m[c*4+1]
  }
  let min=Infinity,k=0
  for(let i=0;i<ends.length;i++){
   const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2]
   let height=0
   for(;k<ends[i];k++){
    const q=offsets[k]
    height+=weights[k]*(x*rows[q]+y*rows[q+1]+z*rows[q+2]+rows[q+3])
   }
   min=Math.min(min,height)
  }
  return min
 }
}
function newClip(root,clip){
 const mixer=new T.AnimationMixer(root);const action=mixer.clipAction(clip)
 action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play()
 return {sample:t=>{action.paused=false;action.enabled=true;mixer.setTime(t)},done:()=>{action.stop();mixer.stopAllAction();mixer.uncacheRoot(root);root.updateMatrixWorld(true)}}
}
// 所有非动作索引均在动作数据之前。只重排实际被引用的采样器，
// 共享时间轴只保存一次，移除已经替换的骨盆平移及废弃的采样时间。
function addTracks(d,bin){
 const start = Math.min(...d.animations.flatMap(a=>a.samplers.flatMap(s=>[s.input,s.output])))
 for(const mesh of d.meshes)for(const p of mesh.primitives){
  assert(!p.targets && [p.indices,...Object.values(p.attributes)].every(i=>i<start))
 }
 assert(d.skins.every(s=>s.inverseBindMatrices<start))
 const next=d.accessors.slice(0,start)
 const extra=new Map(),ids=new Map(),chunks=[]
 const offset=(bin.length+3)&~3
 let length=0
 function store(i){
  if(ids.has(i))return ids.get(i)
  assert(i>=start)
  const a=d.accessors[i]
  let bytes=extra.get(i)
  if(!bytes){
   const view=d.bufferViews[a.bufferView]
   const components={SCALAR:1,VEC3:3,VEC4:4}[a.type]
   assert(components && !view.byteStride && !a.sparse && a.componentType===5126)
   const from=(view.byteOffset||0)+(a.byteOffset||0),size=4*a.count*components
   assert((a.byteOffset||0)+size<=view.byteLength)
   bytes=bin.subarray(from,from+size)
  }
  const id=next.length
  next.push({...a,bufferView:d.bufferViews.length,byteOffset:length})
  ids.set(i,id)
  chunks.push(bytes)
  length+=bytes.length
  return id
 }
 return {
  append(values,n){
   const f=Float32Array.from(values)
   const a={type:n===1?'SCALAR':'VEC3',componentType:5126,count:values.length/n}
   if(n===1){a.min=[f[0]];a.max=[f[f.length-1]]}
   const id=d.accessors.length
   d.accessors.push(a)
   extra.set(id,Buffer.from(f.buffer))
   return id
  },
  done(){
   for(const a of d.animations)for(const sampler of a.samplers){
    sampler.input=store(sampler.input)
    sampler.output=store(sampler.output)
   }
   d.bufferViews.push({buffer:0,byteOffset:offset,byteLength:length})
   d.accessors=next
   return compact(d,Buffer.concat([bin,Buffer.alloc(offset-bin.length),...chunks]))
  },
 }
}
// 按基础动作的最低点修正骨盆曲线，对落地和转折段加密采样。
export async function fitBody(source,athletic=false,textures={}){
 const bytes=await alter(source,athletic,textures)
 const old=await getGLB(source),newer=await getGLB(bytes),{d,bin}=glb(bytes),out=addTracks(d,bin)
 const lowO=lowMaker(old.scene),lowN=lowMaker(newer.scene)
 const restPosition=newer.scene.getObjectByName('pelvis'),orig=old.scene.getObjectByName('pelvis')
 const clips=[]
 for (const clip of old.animations){
  const ca=newClip(old.scene,clip),cb=newClip(newer.scene,clip)
  const a=d.animations.find(m=>m.name===clip.name),idx=a.channels.find(m=>d.nodes[m.target.node].name==='pelvis'&&m.target.path==='translation');assert(idx)
  const sm=a.samplers[idx.sampler];assert(a.channels.filter(z=>z.sampler===idx.sampler).length===1)
  const ts=[],values=[],fixes=[]
  function sample(t){
    const pos=Math.fround(t);ca.sample(pos);cb.sample(pos)
    const lo=lowO(),ln=lowN(),shift=(lo-ln)
    assert(Math.abs(shift)<.08,clip.name+' '+shift)
    const v=new T.Vector3(0,shift,0).applyMatrix3(new T.Matrix3().setFromMatrix4(restPosition.parent.matrixWorld).invert())
    const target=orig.position.clone().add(v)
    return {pos,shift,target}
  }
  const collect=q=>{ts.push(q.pos);values.push(...q.target.toArray());fixes.push(q.shift*1000)}
  const dist=(a,b,m)=>a.target.clone().lerp(b.target,(m.pos-a.pos)/(b.pos-a.pos)).sub(m.target).applyMatrix3(new T.Matrix3().setFromMatrix4(restPosition.parent.matrixWorld)).length()
  const refine=(a,b,dep)=>{
    if(dep<10 && b.pos-a.pos>.000026){
      const mid=sample((a.pos+b.pos)/2)
      // 左右脚交替时最低顶点切换很快，所有动作均检查中点两边的偏差。
      const error=.000065
      if(dist(a,b,mid)>error || [.15,.85,.33,.67].some(u=>dist(a,b,sample(a.pos+(b.pos-a.pos)*u))>error)){
        refine(a,mid,dep+1);refine(mid,b,dep+1);return
      }
    }
    collect(b)
  }
  const keys=Array.from(clip.tracks.find(x=>x.name==='pelvis.position').times)
  if(keys[0]>0)keys.unshift(0)
  if(keys.at(-1)<clip.duration)keys.push(clip.duration)
  const src=keys.slice(1).flatMap((b,i)=>{const a=keys[i],n=Math.ceil((b-a)*fps);return Array.from({length:n},(_,j)=>a+(b-a)*(j+1)/n)})
  let pre=sample(0);collect(pre)
  for(let t of src){
    let cur=sample(t)
    if(cur.pos>pre.pos)refine(pre,cur,0)
    pre=cur
  }
  ca.done();cb.done()
  sm.input=out.append(ts,1);sm.output=out.append(values,3);sm.interpolation='LINEAR'
  clips.push({name:clip.name,frames:ts.length,ms:Math.round(clip.duration*1000),minMM:rd(Math.min(...fixes)),maxMM:rd(Math.max(...fixes))})
 }
 return {bytes:out.done(),clips}
}
export async function fitBodies(game,output){
 const codec=createRequire(path.resolve(game,'tools/models/package.json'))('sharp')
 const result=[]
 for(const name of files) {
   const source=fs.readFileSync(path.resolve(game,'packages/client/public/models',name+'.glb'))
   const {bytes,clips}=await fitBody(source,name==='characters-v2/human_female',{sharp:codec})
   const file=path.basename(name)+'_fit.glb'
   fs.writeFileSync(path.join(output,file),bytes)
   result.push({file,clips:clips.length,keys:clips.reduce((n,c)=>n+c.frames,0)})
 }
 return result
}
