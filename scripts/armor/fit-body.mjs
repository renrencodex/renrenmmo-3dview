// 在经核对的游戏基础骨架上调整成年女版。保留原有动作名、挂点与体型分支。
import * as T from 'three'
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

function ease(a,b,x){const f=Math.max(0,Math.min(1,(x-a)/(b-a)));return f*f*(3-2*f)}
// 抬高髋点并延长小腿，靴底与脚踝保持原高度。
function byHeight(y){
 if(y<=.0707)return 0
 if(y<=.5347)return (y-.0707)*.0225/(.5347-.0707)
 if(y<.887)return .0225+.0235*(y-.5347)/(.887-.5347)
 if(y<.945)return .046
 return .046-.016*ease(.945,1.156,y)
}
function shape(p,rate=1){
 const {x,y,z}=p
 const broad=ease(.665,.88,y)*(1-ease(.94,1.08,y))
 const slim=ease(.97,1.146,y)*(1-ease(1.17,1.303,y))
 const lift=ease(.707,.922,y)*(1-ease(.93,1.072,y))
 const rear=ease(.0,.106,-z)
 const wing=ease(.04,.178,Math.abs(x))
 let dx=x*(.096*broad*(.42+.58*wing)-.128*slim)
 let dz=-.0305*lift*rear*(1-.22*wing)-.079*slim*(z-.012)+.002*broad*ease(.015,.085,z)
 // 只在后侧向内收 2 厘米，保留已确定的正面比例。
 const recede=ease(.735,.892,y)*(1-ease(.960,1.065,y))*ease(.001,.112,-z)*(1-.34*ease(.10,.192,Math.abs(x)))
 dz+=.020*recede
 const taper=ease(.206,.387,y)*(1-ease(.705,.855,y))
 const cen=.1114*Math.tanh(x/.032)
 const frontAxis=-.075+.043*ease(.12,.52,y)-.018*ease(.53,.89,y)
 const thigh=ease(.53,.65,y)
 dx-=(x-cen)*taper*(.061+.022*thigh)
 dz-=(z-frontAxis)*taper*(.052+.015*thigh)
 const liftY=byHeight(y)
 return new T.Vector3(x+rate*dx,y+rate*liftY,z+rate*dz)
}
function jac(v){
 let steps=1e-5;let a=new T.Matrix4()
 for(let c=0;c<3;c++){
  let p=v.clone(),q=v.clone();p.setComponent(c,p.getComponent(c)+steps);q.setComponent(c,q.getComponent(c)-steps)
  const r=shape(p).sub(shape(q)).multiplyScalar(.5/steps)
  a.elements[c*4]=r.x;a.elements[c*4+1]=r.y;a.elements[c*4+2]=r.z
 }
 return a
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
function pointMatrix(m,j){
 const A=m.geometry.attributes.skinIndex,W=m.geometry.attributes.skinWeight
 const sum=new T.Matrix4().multiplyScalar(0);let weight=0
 for(let h=0;h<4;h++){
  let w=W.getComponent(j,h)
  if(!w)continue;weight+=w
  let ix=A.getComponent(j,h),mat=m.skeleton.bones[ix].matrixWorld.clone().multiply(m.skeleton.boneInverses[ix])
  for(let k=0;k<16;k++)sum.elements[k]+=mat.elements[k]*w
 }
 assert(Math.abs(weight-1)<.001)
 sum.elements[15]=1
 return m.matrixWorld.clone().multiply(m.bindMatrixInverse).multiply(sum).multiply(m.bindMatrix)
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
  if(name==='pelvis')return .046
  if(name==='spine_01')return byHeight(orig(i).elements[13])
  if(name==='spine_02')return .030
  if(/^calf_[lr]$/.test(name))return .0225
  if(/^foot_[lr]$/.test(name))return 0
  return dy(parents.get(i))
 }
 for(let i=0;i<d.nodes.length;i++){
  const p=parents.get(i);if(p==null)continue
  let delta=dy(i)-dy(p)
  if(Math.abs(delta)<1e-8)continue
  const n=d.nodes[i]
  assert(!n.matrix)
  let v=new T.Vector3(0,delta,0).applyMatrix3(new T.Matrix3().setFromMatrix4(orig(p)).invert())
  n.translation=new T.Vector3(...(n.translation||[0,0,0])).add(v).toArray()
 }
 const done=new Set()
 for(let sk of d.skins){
 const k=sk.inverseBindMatrices
 if(done.has(k))continue
 done.add(k)
 let a=d.accessors[k],view=d.bufferViews[a.bufferView]
 assert(a.componentType===5126&&a.type==='MAT4')
 for(let j=0;j<a.count;j++){
 const ix=sk.joints[j],s=dy(ix)
 if(!s)continue
 const off=(view.byteOffset||0)+(a.byteOffset||0)+j*(view.byteStride||64)
 const A=new T.Matrix4().fromArray(Array.from({length:16},(_,l)=>bin.readFloatLE(off+4*l)))
 const G=orig(ix),delta=new T.Matrix4().makeTranslation(0,-s,0)
 const B=G.clone().invert().multiply(delta).multiply(G).multiply(A)
 for(let l=0;l<16;l++)bin.writeFloatLE(B.elements[l],off+4*l)
 }
 }
}
async function alter(source){
 const {d,bin}=glb(Buffer.from(source))
 const s=await getGLB(source),used=meshes(s.scene)
 const pool=new Map()
 const parts=meshes(s.scene).map(m=>({m,assoc:s.parser.associations.get(m)}))
 for(let m of used){
  const ix=parts.find(e=>e.m.name===m.name)?.assoc
  assert(ix?.meshes!=null,m.name);const p=d.meshes[ix.meshes].primitives[ix.primitives||0],pi=p.attributes.POSITION,ni=p.attributes.NORMAL
  if(pool.has(pi)){assert.equal(pool.get(pi).ni,ni);continue}
  pool.set(pi,{m,pi,ni})
 }
 const chunks=[bin,Buffer.alloc((4-bin.length%4)%4)]
 let nBytes=chunks[0].length+chunks[1].length
 function append(i,arr,bounds){
  const a=d.accessors[i],buf=Buffer.alloc(arr.length*12)
  const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity]
  for(let j=0;j<arr.length;j++)for(let l=0;l<3;l++){const v=Math.fround(arr[j].getComponent(l));assert(Number.isFinite(v));buf.writeFloatLE(v,12*j+4*l);mn[l]=Math.min(mn[l],v);mx[l]=Math.max(mx[l],v)}
  a.bufferView=d.bufferViews.length;a.byteOffset=0;a.componentType=5126;delete a.normalized;delete a.sparse
  if(bounds){a.min=mn;a.max=mx}else{delete a.min;delete a.max}
  d.bufferViews.push({buffer:0,byteOffset:nBytes,byteLength:buf.length,target:34962})
  chunks.push(buf);nBytes+=buf.length
 }
 for (let {m,pi,ni} of pool.values()){
  const pos=m.geometry.attributes.position,nor=m.geometry.attributes.normal
  assert(d.accessors[pi].count===pos.count)
  let pp=[],nn=[]
  for(let j=0;j<pos.count;j++){
   const x=new T.Vector3().fromBufferAttribute(pos,j),n=new T.Vector3().fromBufferAttribute(nor,j)
   const mat=pointMatrix(m,j),inv=mat.clone().invert(),v=x.clone().applyMatrix4(mat)
   const verify=m.getVertexPosition(j,new T.Vector3()).applyMatrix4(m.matrixWorld)
   assert(verify.distanceTo(v)<.00002,m.name+' '+j+' matrix error')
   const dest=shape(v);let changed=dest.distanceTo(v)
   if(changed>1e-9){
    const diff=inv.clone().multiply(jac(v)).multiply(mat)
    n.applyMatrix3(new T.Matrix3().getNormalMatrix(diff)).normalize()
    pp.push(dest.applyMatrix4(inv));nn.push(n)
   }else{pp.push(x);nn.push(n)}
  }
  append(pi,pp,true);append(ni,nn,false)
 }
 shiftRig(d,bin);const result=encode(d,chunks)
 assert(glb(result).bin.subarray(0,bin.length).equals(bin))
 return result
}
const fps=48
function lowMaker(root){
 const baseGroup=meshes(root).filter(m=>m.name.startsWith('Body_'))
 const im=baseGroup[0]
 const list=[...new Set(baseGroup.flatMap(m=>Array.from(m.geometry.index.array)))],v=new T.Vector3()
 assert(im&&list.length>5000)
 return ()=>{
  root.updateMatrixWorld(true)
  let min=Infinity
  for(let i of list){
    const y=im.getVertexPosition(i,v).applyMatrix4(im.matrixWorld).y
    if(y<min)min=y
  }
  return min
 }
}
function newClip(root,clip){
 const mixer=new T.AnimationMixer(root);const action=mixer.clipAction(clip)
 action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play()
 return {sample:t=>{action.paused=false;action.enabled=true;mixer.setTime(t)},done:()=>{action.stop();mixer.stopAllAction();mixer.uncacheRoot(root);root.updateMatrixWorld(true)}}
}
function addTracks(d,bin){
 const chunks=[bin,Buffer.alloc((4-bin.length%4)%4)]
 let off=chunks[0].length+chunks[1].length
 return {append(values,n){
 const f=Float32Array.from(values),buf=Buffer.from(f.buffer),idx=d.accessors.length
 let a={type:n===1?'SCALAR':'VEC3',componentType:5126,count:values.length/n,bufferView:d.bufferViews.length,byteOffset:0}
 if(n===1){a.min=[f[0]];a.max=[f[f.length-1]]}
 d.bufferViews.push({buffer:0,byteOffset:off,byteLength:buf.length});d.accessors.push(a)
 chunks.push(buf);off+=buf.length;return idx
 },done:()=>encode(d,chunks)}
}
// 按基础动作的最低点修正骨盆曲线，对落地和转折段加密采样。
export async function fitBody(source){
 const bytes=await alter(source)
 const old=await getGLB(source),newer=await getGLB(bytes),{d,bin}=glb(bytes),out=addTracks(d,bin)
 const lowO=lowMaker(old.scene),lowN=lowMaker(newer.scene)
 const restPosition=newer.scene.getObjectByName('pelvis'),orig=old.scene.getObjectByName('pelvis')
 const clips=[]
 for (const clip of old.animations){
  const ca=newClip(old.scene,clip),cb=newClip(newer.scene,clip)
  const a=d.animations.find(m=>m.name===clip.name),idx=a.channels.find(m=>d.nodes[m.target.node].name==='pelvis'&&m.target.path==='translation');assert(idx)
  const sm=a.samplers[idx.sampler];assert(a.channels.filter(z=>z.sampler===idx.sampler).length===1)
  const ts=[],values=[],fixes=[]
  const count=Math.max(2,Math.ceil(clip.duration*fps))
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
    if(dep<8 && b.pos-a.pos>.00006){
      const mid=sample((a.pos+b.pos)/2)
      if(dist(a,b,mid)>.00015 || (/GroundSit|Jump_|Death|Roll|Fixing/i.test(clip.name)&&[.17,.37,.63,.83].some(u=>dist(a,b,sample(a.pos+(b.pos-a.pos)*u))>.00018))){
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
 const result=[]
 for(const name of files) {
   const source=fs.readFileSync(path.resolve(game,'packages/client/public/models',name+'.glb'))
   const {bytes,clips}=await fitBody(source)
   const file=path.basename(name)+'_fit.glb'
   fs.writeFileSync(path.join(output,file),bytes)
   result.push({file,clips:clips.length,keys:clips.reduce((n,c)=>n+c.frames,0)})
 }
 return result
}
