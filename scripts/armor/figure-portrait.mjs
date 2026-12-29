// 眼球和眉睫共用原有头骨、材质及可见性开关。这里始终使用绑定空间的毫米坐标。
import { Vector3 } from 'three';
import { crc32, deflateSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { lid } from './figure-detail.mjs';

const pi=Math.PI;
const clamp=t=>Math.max(0,Math.min(1,t));
const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*clamp(t));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const spot=(x,y,u,v,w,h)=>Math.exp(-(((x-u)/w)**2+((y-v)/h)**2));

// 离线生成两张小尺寸色彩图，像素计算使用 sRGB。文件内嵌，不需要游戏运行额外着色器。
function paint(width,height,shade) {
  function uint(n){const buf=Buffer.alloc(4);buf.writeUInt32BE(n);return buf}
  function chunk(tag,data) {
    const packet=Buffer.concat([Buffer.from(tag),data]);
    return Buffer.concat([uint(data.length),packet,uint(crc32(packet))]);
  }
  const image=Buffer.alloc((1+width*3)*height);
  let cursor=0;
  for(let j=0;j<height;j++){
    cursor++;
    for(let i=0;i<width;i++){
      const rgb=shade((i+.5)/width,(j+.5)/height);
      for(const v of rgb)image[cursor++]=Math.min(255,Math.max(0,Math.round(v)));
    }
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([uint(width),uint(height),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(image,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}

// 两眼在同一光源下，角膜高光朝同一方向。瞳孔中心稍偏内，视线会聚于角色前方。
function iris(u,v) {
  const x=(u-.5)*4.13, y=(v-.5)*4.13, radius=Math.hypot(x,y);
  const a=Math.atan2(y,x);
  let color=mix([204,195,184],[120,80,72],.19*smooth(.8,1.7,radius)+.68*smooth(1.64,2.23,radius));
  const capped=smooth(.13,-.65,y);
  if(radius<1.025) {
    const wave=a+.018*Math.sin(13*a+radius*4)+.008*Math.sin(33*a);
    const streak=.45*Math.sin(73*wave)+.29*Math.sin(164*wave+radius*4)+.26*Math.sin(227*wave-radius*8);
    const ring=.60+.02*Math.sin(17*a)+.018*Math.cos(26*a);
    const amber=.21+.24*Math.sin(a)+.17*Math.cos(3*a)+.22*streak;
    let ink=mix([79,39,22],[185,125,64],amber+.12*smooth(.93,.68,radius));
    ink=mix(ink,[247,175,78],(.33+.21*streak)*smooth(.08,0,Math.abs(radius-ring)));
    ink=mix(ink,[50,25,17],.56*smooth(ring,ring-.09,radius));
    ink=mix(ink,[37,22,19],.94*smooth(.76,.965,radius));
    ink=mix(ink,[24,15,14],smooth(.52,.47,radius+.009*streak));
    color=mix(color,ink,smooth(1.02,.966,radius));
  }
  color=color.map((c,i)=>c*(1-capped*(i===2?.34:.48)));
  color=mix(color,[120,148,163],.32*spot(x,y,-.05,-.45,.75,.34));
  color=mix(color,[252,208,128],.34*spot(x,y,.27,.655,.35,.124));
  // 主光、冷色侧光和下缘的反射，边缘留小过渡以改善缩小时的闪烁。
  return mix(color,[255,254,248],
    .99*smooth(.191,.134,Math.hypot(x+.295,y+.259))+
    .80*smooth(.084,.038,Math.hypot(x+.046,y+.433))+
    .91*spot(x,y,.51,.416,.083,.086));
}

function browPigment(u,v){
  if(v>.855)return [72,64,58];
  const f=(v-.43)/.376;
  const h=u+.106*f+.036*Math.sin(f*1.87+u*9)+.032*Math.cos(u*9-f*1.6)*f;
  const stroke=(Math.sin(h*399)+.78*Math.cos(h*692+u*8)+Math.sin(h*987+f*3));
  const grey=141+smooth(.28,0,u)*82+19*f+stroke*20+17*Math.sin(h*87+f*5);
  return [grey,grey*.938,grey*.896];
}

export function paintPortrait(replace) {
  replace('Eyes',paint(256,256,iris));
  replace('Hair',paint(512,64,browPigment));
}

// 极点和弧线均由一份参数式生成。纹理前部为正面投影，背部收进外侧的暗边。
function eyeballs(out,athletic){
  const cols=28;
  for(const side of [-1,1]){
    const cx=side*34.546,cy=1686.045,cz=athletic?59.124:59.123;
    const rings=[];
    const put=(angle,theta,dist)=>{
      const nx=Math.sin(angle)*Math.cos(theta),ny=Math.sin(angle)*Math.sin(theta);
      const nz=Math.cos(angle),ax=16.51*nx,ay=16.51*ny;
      const lens=smooth(.59,.19,angle);
      return out.point([cx+ax,cy+ay,cz+16.21*nz+.25*lens],
        [.5+Math.cos(theta)*dist+side*.006,.5-Math.sin(theta)*dist-.002]);
    };
    const pole=put(0,0,0);
    const latitudes=[.13,.24,.34,.435,.50,.58,.71,.88,1.07,1.34,1.69,2.11,2.54,2.86];
    for(const [j,angle] of latitudes.entries()){
      const dist=angle<1.1?Math.sin(angle)*.459:.421+.011*(j-9);
      const ids=Array.from({length:cols},(_,k)=>put(angle,2*pi*k/cols,dist));
      rings.push(ids);
      for(let k=0;k<cols;k++){
        const next=(k+1)%cols;
        if(!j)out.tri(pole,ids[k],ids[next]);
        else {
          const row=rings[j-1];
          out.tri(row[k],ids[k],ids[next]);
          out.tri(row[k],ids[next],row[next]);
        }
      }
    }
    const rear=put(pi,0,0);
    const row=rings.at(-1);
    for(let k=0;k<cols;k++)out.tri(rear,row[(k+1)%cols],row[k]);
  }
}

// 直接从修订的面部曲面求眉弓高度，不复制另一份脸部控制点。
function forehead(vertices,groups) {
  const triangles=[];
  for(const ids of groups)for(let i=0;i<ids.length;i+=3){
    const [a,b,c]=ids.slice(i,i+3).map(id=>vertices[id].g.p);
    if(Math.max(a.y,b.y,c.y)<1.697 || Math.min(a.y,b.y,c.y)>1.724 || Math.max(a.z,b.z,c.z)<.035)continue;
    const u=b.clone().sub(a),v=c.clone().sub(a);
    const det=u.x*v.y-v.x*u.y;
    if(det>1e-10)triangles.push({a,u,v,det});
  }
  return (x,y)=>{
    let closest=-Infinity;
    for(const {a,u,v,det} of triangles){
      const dx=x*.001-a.x,dy=y*.001-a.y,t=(dx*v.y-dy*v.x)/det,s=(dy*u.x-dx*u.y)/det;
      if(t>=-1e-6 && s>=-1e-6 && t+s<=1.000001)closest=Math.max(closest,a.z+t*u.z+s*v.z);
    }
    assert(closest>.025,'眉弓没有落在额骨上');
    return closest*1000;
  };
}

// 每根眉毛的横截面沿着眉弓变化，内缘有短斜面，眉峰以后渐细。
function brows(out,surface) {
  const rows=32,cols=10;
  for(const side of [1,-1]){
    const tri=(i,j,k)=>side>0?out.tri(i,j,k):out.tri(i,k,j);
    const grid=[];
    for(let i=0;i<=rows;i++){
      const t=i/rows;
      const x=12.5+49*t;
      const y=1707.18+5.86*smooth(.01,.69,t)-6.4*smooth(.69,1.07,t);
      const half=.24+(2.89+.42*Math.sin(4.1*t))*(1-smooth(.61,1.05,t))*(.64+.36*smooth(0,.083,t));
      const ring=[];
      for(let j=0;j<cols;j++){
        const angle=2*pi*j/cols-pi/2,rad=Math.cos(angle);
        const xx=x+rad*(1-t)**5*1.05;
        const yy=y+half*rad;
        const zz=surface(side*xx,yy)+(.15+1.03*Math.sin(angle))*(.18+.82*smooth(0,2.4,half));
        const u=.01+.98*t,v=.05+.76*j/(cols-1);
        ring.push(out.point([side*xx,yy,zz],[u,v]));
      }
      grid.push(ring);
      if(!i)continue;
      const last=grid[i-1];
      for(let j=0;j<cols;j++){
        const k=(j+1)%cols;
        tri(last[j],last[k],ring[j]);
        tri(last[k],ring[k],ring[j]);
      }
    }
    for(const end of [0,rows]){
      const ring=grid[end];
      const x=side*(end?61.86:11.68),y=end?1707.43:1707.18;
      const center=out.point([x,y,surface(x,y)],[end?.999:.001,.41]);
      for(let j=0;j<cols;j++){
        const k=(j+1)%cols;
        if(end)tri(center,ring[j],ring[k]);
        else tri(center,ring[k],ring[j]);
      }
    }
  }
}

function lashes(out,src,raise) {
  const a=src.attributes;
  const mapped=new Map();
  for(let i=0;i<a.position.count;i++){
    const y=(a.position.getY(i)+raise)*1000;
    if(y>=1696)continue;
    const x=a.position.getX(i)*1000,z=a.position.getZ(i)*1000;
    const r=Math.abs(x),h=lid(r,y,z);
    // 下睫线维持与眼角接触，只柔化上睫毛的厚度和外侧眼尾。
    const top=smooth(1683,1688,y);
    const drop=(y-1689.7)*.20*top;
    const dx=smooth(49,63,r)*1.85;
    mapped.set(i,out.point([x-Math.sign(x)*dx,y+h-drop,z-.28*top+dx*.98],
      [a.uv.getX(i),.86+.128*a.uv.getY(i)]));
  }
  const f=src.index.array;
  for(let i=0;i<f.length;i+=3){
    if(!mapped.has(f[i]))continue;
    out.tri(mapped.get(f[i]),mapped.get(f[i+1]),mapped.get(f[i+2]));
  }
}

// 睫根沿上睑边缘排布，外眼角的几束略长。全封闭小束直接并入眉睫网格。
function plume(out) {
  const profile=[
    // 根部位置 (mm)、横向舒展、抬升、向前长度、根部半宽
    [31.9,1690.6,77.2,1.4,3.65,4.8,.43],
    [35.5,1691.1,77.5,2.0,4.25,5.1,.52],
    [38.8,1691.1,77.3,3.2,4.74,5.3,.63],
    [41.6,1690.9,76.2,3.8,4.65,5.7,.75],
    [44.4,1690.7,75.1,4.4,5.1,5.85,.79],
    [46.8,1690.4,73.2,5.6,5.5,6.1,.88],
    [49.1,1690.2,71.3,6.1,4.9,5.3,.87],
    [51.1,1690.5,69.75,6.6,4.5,5.25,.78],
  ];
  const tufts=profile.slice();
  for(const [i,b] of profile.slice(1).entries()){
    const mid=profile[i].map((a,j)=>a*.48+b[j]*.52);
    mid[3]*=1.14;
    mid[4]*=i%2?.69:.78;
    mid[5]*=.85;
    mid[6]*=.59;
    tufts.push(mid);
  }
  for(const side of [-1,1])for(const [x,y,z,width,height,depth,radius] of tufts) {
    const at=t=>new Vector3(side*(x+width*t), y+.93*height*t*t, z+depth*t*(1.69-.69*t));
    const base=out.point(at(-.13).toArray(),[.48,.87]);
    const tip=out.point(at(1).toArray(),[.48,.987]);
    const n=5;
    let prev;
    for(const t of [0,.24,.48,.69,.86]){
      const center=at(t), tangent=at(t+.01).sub(at(t-.01)).normalize();
      const u=new Vector3(1,0,0).addScaledVector(tangent,-tangent.x).normalize();
      const v=tangent.clone().cross(u);
      const ring=[];
      for(let j=0;j<n;j++){
        const angle=2*pi*j/n+.27,a=Math.cos(angle),b=Math.sin(angle),r=radius*(1-.94*t);
        const p=center.clone().addScaledVector(u,r*a).addScaledVector(v,.57*r*b);
        ring.push(out.point(p.toArray(),[.48+.31*a,.885+.094*t+.007*b]));
      }
      for(let j=0;j<n;j++){
        const k=(j+1)%n;
        if(!prev)out.tri(base,ring[k],ring[j]);
        else {
          out.tri(prev[j],prev[k],ring[j]);
          out.tri(ring[j],prev[k],ring[k]);
        }
        if(t===.86)out.tri(ring[j],ring[k],tip);
      }
      prev=ring;
    }
  }
}

function headPart(d,src,write,build) {
  const part=d.meshes.find(p=>p.name===src.name).primitives[0];
  const a=part.attributes;
  const mesh=src.geometry,skin=mesh.attributes;
  const joint=src.skeleton.bones.findIndex(b=>b.name==='Head');
  assert(joint>=0);
  for(let i=0;i<skin.position.count;i++){
    assert(skin.skinIndex.getX(i)===joint && skin.skinWeight.getX(i)===1);
  }
  const points=[],indices=[],uv=[],bones=[],weights=[],normals=[];
  const out={
    point(p,t){
      const i=points.length;
      points.push(new Vector3(...p));
      uv.push(...t.map(x=>Math.round(65535*clamp(x))));
      normals.push(new Vector3());
      bones.push(joint,0,0,0);weights.push(255,0,0,0);
      return i;
    },
    tri(i,j,k){
      const e=points[j].clone().sub(points[i]),f=points[k].clone().sub(points[i]);
      const n=e.cross(f);
      assert(n.lengthSq()>1e-11,'眉眼存在退化面');
      n.multiplyScalar(1/Math.sqrt(n.length()));
      for(const v of [i,j,k])normals[v].add(n);
      indices.push(i,j,k);
    },
  };
  build(out);
  const positions=points.flatMap(p=>p.multiplyScalar(.001).toArray());
  const normal=normals.flatMap(n=>{
    assert(n.lengthSq()>1e-12);
    return n.normalize().toArray();
  });
  write(a.POSITION,new Float32Array(positions),3,true);
  write(a.NORMAL,new Float32Array(normal),3);
  write(a.WEIGHTS_0,new Uint8Array(weights),4,false,true);
  write(a.JOINTS_0,new Uint8Array(bones),4);
  write(a.TEXCOORD_0,new Uint16Array(uv),2,false,true);
  write(part.indices,new Uint16Array(indices),1);
}

export function detailPortrait(d,meshes,body,write,raise,athletic) {
  const eyes=meshes.find(m=>m.name==='Eyes'),hair=meshes.find(m=>m.name==='Eyebrows');
  headPart(d,eyes,write,out=>eyeballs(out,athletic));
  headPart(d,hair,write,out=>{
    brows(out,forehead(body.vertices,body.indices));
    lashes(out,hair.geometry,raise);
    plume(out);
  });
  const roughness={Hair:.78,Eyes:.36};
  for(const mat of d.materials)if(mat.name in roughness)mat.pbrMetallicRoughness.roughnessFactor=roughness[mat.name];
}
