// 从基础女体直接重建。坐标为绑定姿势，单位毫米，+Y 向上，+Z 朝前。
// 参考「女性角色-模特比例-腿长修正版.png」，正面 916 × 1716。
// 冠顶、肩线、腰窝、裆点、膝盖、踝部分别约在第 89、338、573、800、1074、1440 行。
// 以左右轮廓的平均值拟合。脚趾受俯视影响，脚底以踝部下方的落脚平面估计。
import { Vector3 } from 'three';
import { fineEdge, fineWeight, finishShape } from './figure-detail.mjs';
import assert from 'node:assert/strict';

export const figure = {
  name:'runway-v3',
  reference:'950c7e4acc48241a5b9915ebcea87c4a0486c53905d9f9ff5415d28cd0f8fcc4',
  knee:.035, pelvis:.046, upper:.030,
};
const clamp = x => Math.max(0, Math.min(1, x));
const mix = (a,b,t) => a+(b-a)*t;
function fade(a,b,x) {
  const t=clamp((x-a)/(b-a));
  return t*t*(3-2*t);
}
function bell(x,center,spread) { return Math.exp(-(((x-center)/spread)**2)); }

// 单调三次插值，防止相邻截面之间出现额外的凹陷或凸起。
function curve(points, col=1) {
  const slope = points.slice(1).map((p,i)=>(p[col]-points[i][col])/(p[0]-points[i][0]));
  const gradient = points.map((_,i)=>{
    const a=slope[i-1],b=slope[i];
    return a*b>0 ? 2*a*b/(a+b) : 0;
  });
  return x=>{
    if(x<=points[0][0])return points[0][col];
    if(x>=points.at(-1)[0])return points.at(-1)[col];
    let i=0;
    while(x>points[i+1][0])i++;
    const width=points[i+1][0]-points[i][0], t=(x-points[i][0])/width;
    return mix(points[i][col],points[i+1][col],t*t*(3-2*t))+
      t*(1-t)*width*((1-t)*gradient[i]-t*gradient[i+1]);
  };
}
const height = curve([[0,0],[82,0],[160,3.2],[260,14],[400,29],[534.7,35],[760,42],
  [880,46],[950,46],[1030,43],[1130,37],[1250,31],[1330,30],[1500,30]]);
export const byHeight = y=>height(y*1000)/1000;

// 高度、常规外缘位移、健壮外缘位移、常规腿内缘位移和健壮腿内缘位移。
// 腰线略向上，骨盆上缘和大腿外侧采用不同截面。膝盖内收，踝骨附近恢复原脚型。
const outline = [
  [70,0,0,0,0], [105,-1,-2,1,1], [132,-4,-4,2,3], [170,-7,-7,4,5],
  [215,-10,-11,6,7], [265,-14,-15,6,7], [315,-14,-14,3,3],
  [365,-11,-11,-2,-2], [404,-6,-6,-6,-5], [450,-5,-4,-1,-1],
  [492,-8,-7,3,3], [535,-11,-10,-3,-3], [570,-14,-13,-3,-4],
  [618,-18,-18,-2,-6], [650,-17,-19,1,-3], [695,-13,-19,4,2],
  [740,-10,-18,4,4], [780,-9,-18,1,3], [816,-7,-16,-4,-3],
  [855,-1,-10,-6,-4], [890,1,-8,-3,-2], [925,1,-7,0,0],
  [965,1.8,-5,0,0], [1005,2.3,-5,0,0], [1038,2.4,-4,0,0],
  [1070,5,0,0,0], [1100,4,1,0,0], [1135,1,-1,0,0],
  [1164,-5,-7,0,0], [1182,-5,-7,0,0], [1215,-3,-5,0,0],
  [1250,0,-2,0,0], [1280,-2,-4,0,0], [1320,1,-5,0,0],
  [1350,0,-7,0,0], [1375,0,-3,0,0], [1400,0,0,0,0],
];
const contours=[1,2,3,4].map(i=>curve(outline,i));
const upperRadius = curve([[135,1],[160,1.04],[185,1.24],[206,1.295],[230,1.245],[276,1.075],
  [315,1.02],[355,.805],[384,.793],[409,.817],[441,.905],[479,1.036],[518,1.055],
  [564,.90],[604,.95],[626,1],[640,1]]);
const shoulderAxis = curve([[140,1418],[200,1417],[250,1412],[320,1411],
  [380,1414],[420,1414],[480,1414],[550,1418],[615,1419]]);
const frontAxis = curve([[120,-84],[350,-85],[475,-52],[535,-49],[680,-35],[805,-20]]);
const depth = curve([[68,1],[130,.94],[190,.91],[280,.87],[375,.93],[445,.97],
  [540,.98],[640,.94],[735,.95],[805,.97],[880,.99],[955,.99],[1050,1],
  [1135,.97],[1165,.965],[1210,.985],[1300,1],[1380,1]]);

// 左右对称的肩带。以绑定姿势的毫米坐标控制上斜方肌、肩峰和三角肌外缘。
// 手臂下垂后，肩峰上方的顶点沿上臂旋转到轮廓外侧，不能等比例缩放整个上臂。
const shoulderLine = [
  [24,0,0],[42,-3,-2],[58,-10,-1.7],[78,-8.5,4.5],[96,-7.8,6.5],
  [113,-6.7,6.3],[129,-4.7,6.7],[144,-2.4,8],[159,2.3,8],
  [170,3.6,6.3],[181,1.6,2.0],[190,-.45,-.6],[200,3.2,-1.2],
  [213,7.7,.2],[226,7.3,2.8],[239,3.6,3.2],[254,.2,.6],[279,0,0],
];
const shoulderHeight=[curve(shoulderLine),curve(shoulderLine,2)];
const raiseArm=curve([[114,0],[133,.025],[146,.133],[161,.293],[177,.524],[193,.765],
  [207,.906],[220,.978],[241,1]]);

function shoulderShape(p,athletic) {
  const x=Math.abs(p.x)*1000, y=p.y*1000, z=p.z*1000;
  const strength=fade(1347,1400,y)*(1-fade(1542,1585,y))*
    (1-fade(267,309,x))*(1-fade(49,81,z))*fade(-158,-115,z);
  if(!strength)return 0;
  // 颈根收窄，肩顶保留渐变的高度差。锁骨两端淡出，避免在中线形成横棱。
  const trap=fade(1455,1500,y);
  const turn=fade(101,174,x);
  let dx=-bell(x,54,29)*bell(y,1534,48)*(athletic?2.1:4.4);
  let dy=shoulderHeight[+athletic](x)*mix(trap,fade(1448,1491,y),turn);
  let dz=0;
  const front=fade(-38,9,z),back=fade(-63,-110,z);
  const line=1470+6*bell(x,88,48)-5*bell(x,0,19);
  const collar=fade(4,25,x)*fade(139,101,x)*front;
  dz+=collar*(4.9*bell(y,line,12)-2*bell(y,line+15,12));
  dz+=fade(-42,8,z)*bell(y,1452,52)*bell(x,120,32)*(athletic?5:9.5);
  dz+=fade(-45,-12,z)*bell(y,1449,39)*bell(x,155,39)*(athletic?7:8.5);
  dz-=back*bell(x,101,57)*bell(y,1457,51)*2.3;
  // 腋窝下方给旋转留出空间。让内臂与胸廓形成连续的前后两条褶线。
  const inside=fade(1454,1403,y)*fade(125,178,x)*fade(301,222,x);
  dy+=inside*(athletic?12:1);
  dy-=fade(-65,-18,z)*bell(x,185,39)*bell(y,1423,26)*(athletic?6:9.5);
  dx+=bell(x,118,32)*bell(y,1390,42)*fade(30,-22,z)*(athletic?7:6.5);
  dz+=bell(x,134,31)*bell(y,1423,34)*fade(-48,-6,z)*(athletic?4.5:8);
  dx+=bell(x,130,22)*bell(y,1414,29)*fade(-38,0,z)*(athletic?3:5);
  // 前腋襞从胸大肌连续过渡到上臂，健壮版略厚。
  dx+=(athletic?15:10)*bell(x,123,26)*bell(y,1403,32)*bell(z,23,43);
  dz+=6.5*bell(x,142,37)*bell(y,1424,24)*bell(z,-1,39);
  dy-=bell(x,208,40)*bell(y,1424,28)*bell(z,-33,51)*(athletic?3:4.6);
  p.x+=Math.sign(p.x)*dx*strength/1000;
  p.y+=dy*strength/1000;
  p.z+=dz*strength/1000;
  return strength;
}

// 在同一几何点上计算权重。腋窝附近的上臂与锁骨权重平滑接回胸廓，保留肘、腕活动范围。
function shoulderWeights(p,bones,names,athletic) {
  const x=Math.abs(p.x)*1000,y=p.y*1000,z=p.z*1000;
  const side=p.x>0?'_l':'_r';
  const arm=names.indexOf('upperarm'+side),clav=names.indexOf('clavicle'+side);
  const a=bones.find(q=>q[0]===arm)?.[1]??0;
  const c=bones.find(q=>q[0]===clav)?.[1]??0;
  if(!a&&!c)return bones;
  const top=fade(1440,1491,y);
  const t=fade(103,170,x)*fade(1341,1400,y)*fade(1482,1440,y)*fade(59,-26,z)*fade(0,165,a+c)*.68;
  const rest=bones.filter(b=>b[0]!==arm&&b[0]!==clav).map(([j,k])=>[j,Math.round(k*(1-t))]);
  if(rest.length>2)return bones;
  const total=255-rest.reduce((s,b)=>s+b[1],0);
  const mask=fade(84,126,x)*fade(255,212,x)*fade(1348,1388,y);
  const line=raiseArm(x+(athletic?5:0));
  const goal=mix(fade(80,227,x+fade(-84,-27,z)*fade(1455,1416,y)*12),line,top);
  const w=Math.round(mix(a,total*goal,mask*.94));
  return [...rest,[arm,w],[clav,total-w]]
    .filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
}

function fitShoulders(vertices,sections,athletic,names) {
  for(const name of ['upperarm_l','upperarm_r','clavicle_l','clavicle_r','spine_03']){
    assert(names.includes(name),'肩部校正缺少骨骼 '+name);
  }
  const chosen=new Map();
  for(const v of vertices){
    const g=v.g;
    if(chosen.has(g)){v.bones=chosen.get(g).bones;continue}
    if(v.bones.some(([j,w])=>names[j]==='Head'&&w>=45))continue;
    const origin=g.p.clone();
    const mask=shoulderShape(g.p,athletic);
    if(!mask)continue;
    const x=Math.abs(origin.x),y=origin.y;
    v.bones=shoulderWeights(origin,v.bones,names,athletic);
    const w=mask*fade(1.346,1.384,y)*(1-fade(1.545,1.584,y));
    g.w=Math.max(g.w,w);
    chosen.set(g,{g,bones:v.bones,ring:new Set(),w:w*fade(.024,.084,x)});
  }
  for(const idx of sections)for(let i=0;i<idx.length;i+=3){
    for(let j=0;j<3;j++){
      const a=vertices[idx[i+j]].g,b=vertices[idx[i+(j+1)%3]].g;
      chosen.get(a)?.ring.add(b);
      chosen.get(b)?.ring.add(a);
    }
  }
  // 按逆边长加权，减小不规则网格带来的局部偏移。
  for(let pass=0;pass<5;pass++){
    for(const item of chosen.values()){
      const {g,w,ring}=item;
      const avg=new Vector3();
      let norm=0;
      for(const n of ring){
        const f=1/Math.max(.001,n.p.distanceTo(g.p));
        avg.addScaledVector(n.p,f);norm+=f;
      }
      item.step=avg.multiplyScalar(1/norm).sub(g.p).multiplyScalar(w*.44);
    }
    for(const item of chosen.values())item.g.p.add(item.step);
  }
  // 曲面平滑后再刻画浅锁骨。
  for(const {g} of chosen.values()){
    const p=g.p,x=Math.abs(p.x)*1000,y=p.y*1000,z=p.z*1000;
    // 上臂自然下垂时留出胸廓位置。以肩峰为轴，绑定姿势的高度对应内臂外移量。
    const medial=fade(1458,1414,y)*fade(151,192,x)*fade(303,260,x);
    const inner=athletic?
      19.1*bell(x,233,42)*bell(z,-61,42)+4*bell(x,210,30)*bell(z,-35,28):
      16.3*bell(x,212,35)*bell(z,-55,36.5);
    p.y+=.001*medial*inner;
    p.x+=Math.sign(p.x)*.001*(athletic?3:9)*bell(x,126,23)*bell(y,1412,23)*bell(z,32,34);
    const line=1470+6*bell(x,92,39)-7*bell(x,0,19);
    const t=fade(-39,-8,z)*fade(5,26,x)*fade(141,102,x);
    const ridge=(10+4.5*fade(43,87,x))*bell(y,line,10)-2.6*bell(y,line+17,11);
    p.z+=.001*t*ridge;
    p.y+=.00048*t*ridge;
  }
}

function sculpt(v,athletic) {
  const x=Math.abs(v.x)*1000,y=v.y*1000,z=v.z*1000,sign=Math.sign(v.x);
  const lift=height(y);
  if(y>=1510||x>=642) return new Vector3(v.x,v.y+.030,v.z);
  if(y<69) return v.clone();
  const arm=fade(134,211,x)*fade(1290,1375,y);
  const leg=1-fade(835,950,y);
  const mid=mix(95,67,fade(560,837,y));
  const outside=contours[athletic?1:0](y);
  const inside=contours[athletic?3:2](y);
  const thigh=mix(inside,outside,fade(mid-22,mid+65,x))*fade(0,27,x);
  const waist=outside*fade(0,mix(102,170,fade(1150,925,y)),x);
  let dx=mix(waist,thigh,leg);
  // 将膝盖和小腿肌腹分开处理。髌骨略前凸，内外踝保留不同高度。
  let dz=(z-frontAxis(y)*(1-fade(805,1000,y)))*(depth(y)-1);
  dz+=fade(-40,10,z)*bell(y,542,39)*bell(x,106,36)*3.5;
  dz-=fade(-92,-122,z)*bell(y,421,52)*bell(x,100,49)*4;
  const glute=fade(-35,-114,z)*mix(1,.42,fade(98,160,x));
  dz+=glute*(bell(y,979,75)*7.2-bell(y,930,39)*3.1+bell(y,862,36)*2.7);
  dz+=fade(-2,61,z)*bell(x,112,65)*bell(y,744,86)*2.3;
  dz-=fade(-53,-90,z)*bell(x,111,61)*bell(y,788,65)*3.5;
  dz+=fade(45,101,z)*bell(y,1124,62)*bell(x,0,85)*1.6;
  // 胸廓、胸下缘和锁骨保留原画上的柔和起伏，和肩窝分开。
  dz+=fade(60,118,z)*bell(x,64,57)*bell(y,1312,49)*(athletic?1.4:4.6);
  dz-=fade(50,103,z)*bell(y,1267,18)*bell(x,65,46)*3.0;
  const collar=bell(y,1449+x*.12,10)*bell(x,70,62);
  dz+=fade(-24,24,z)*collar*2.8;
  let dy=lift;
  dy+=bell(y,880,81)*bell(x,0,63)*7.5;
  dy+=bell(y,1320,76)*fade(25,108,z)*3;
  dy+=bell(y,1107,68)*fade(19,70,z)*bell(x,0,66)*12;
  // 腕关节和指骨不变。三角肌与前臂做局部收放，手套仍能对齐手掌。
  const ay=shoulderAxis(x),az=-54;
  const radial=upperRadius(x)-(athletic ? .055*bell(x,255,108):0);
  const h=fade(112,175,x)*(1-fade(611,642,x))*fade(1290,1370,y);
  const cap=bell(x,164,48)*fade(1420,1476,y)*fade(122,165,x);
  dy=mix(dy,30+(y-ay)*(radial-1),h)+cap*1.7;
  dy-=bell(x,149,28)*bell(y,1468,28)*2.3;
  dx*=1-arm;
  dz=mix(dz,(z-az)*(radial-1)*.85,h);
  return new Vector3(sign*(x+dx)*.001,(y+dy)*.001,(z+dz)*.001);
}


const vec = (attribute,i)=>new Vector3().fromBufferAttribute(attribute,i);
const edgeId = (a,b)=>Math.min(a,b)*65536+Math.max(a,b);
const midpoint=(a,b)=>a.clone().lerp(b,.5);
function weightsAt(a,i){
  const list=[];
  for(let k=0;k<4;k++){
    const strength=Math.round(a.skinWeight.getComponent(i,k)*255);
    if(strength)list.push([a.skinIndex.getComponent(i,k),strength]);
  }
  return list;
}
function blendWeights(a,b){
  const all=new Map();
  for(const [j,w] of [...a,...b])all.set(j,(all.get(j)??0)+w);
  const top=[...all].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,4);
  const sum=top.reduce((s,p)=>s+p[1],0);
  const out=top.map(([j,w])=>[j,Math.round(255*w/sum)]);
  out[0][1]+=255-out.reduce((s,p)=>s+p[1],0);
  return out.filter(row=>row[1]);
}

// 先在焊合后的几何邻接上求曲面，再按原来的 UV 岛拆回。七个分区共用同一组顶点。
export function makeBody(original,parts,athletic,names){
  const n=original.position.count;
  const vertices=[],groups=[],lookup=new Map(),faces=[],midpoints=new Map();
  for(let i=0;i<n;i++){
    const old=vec(original.position,i);
    const key=old.toArray().map(x=>Math.round(1e6*x)).join('/');
    let g=lookup.get(key);
    if(!g){
      const p=sculpt(old,athletic);
      const w=fade(.076,.13,old.y)*(1-fade(1.45,1.51,old.y))*(1-fade(.581,.636,Math.abs(old.x)));
      g={id:groups.length,old,p,neighbors:new Set(),w,normal:new Vector3(),avg:new Vector3()};
      groups.push(g);
      lookup.set(key,g);
    }
    const uv=[original.uv.getX(i),original.uv.getY(i)];
    // 健壮版右嘴角两个控制点的 U 相同。细分前移开 4 个量化单位（1024 图约 1/16 像素）。
    if(athletic && Math.round(uv[0]*65535)===9506 && Math.round(uv[1]*65535)===43018 && old.x>.0241)
      uv[0]+=4/65535;
    vertices.push({g,uv,bones:weightsAt(original,i),normal:vec(original.normal,i)});
  }
  const directions=new Map();
  const marked=new Set();
  for(const [section,indices] of parts.entries()){
    for(let i=0;i<indices.length;i+=3){
      const abc=indices.slice(i,i+3);
      faces.push({section,abc});
      for(let k=0;k<3;k++){
        const a=vertices[abc[k]].g,b=vertices[abc[(k+1)%3]].g;
        if(a===b)continue;
        a.neighbors.add(b);b.neighbors.add(a);
        const key=edgeId(a.id,b.id);
        directions.set(key,(directions.get(key)??0)+1);
        // 近景细分和原躯干细分共用一份邻接表，UV 岛两边同时拆分。
        if(((a.w+b.w)>.48 && a.old.distanceToSquared(b.old)>.000041)||fineEdge(a.old,b.old))marked.add(key);
      }
    }
  }
  for(const g of groups){
    if(!g.w||!g.neighbors.size)continue;
    const avg=new Vector3();
    for(const other of g.neighbors){
      if(directions.get(edgeId(other.id,g.id))!==2)g.w=0;
      avg.add(other.p);
    }
    avg.multiplyScalar(1/g.neighbors.size);
    const delta=avg.sub(g.p);
    const s=g.old;
    const shoulder=bell(Math.abs(s.x),.162,.068)*bell(s.y,1.432,.08);
    g.avg=delta.multiplyScalar(g.w*(.18+shoulder*.20)).clampLength(0,.0033);
  }
  for(const g of groups)g.p.add(g.avg);
  const addNormal=(a,b,c)=>{
    const v=b.p.clone().sub(a.p),u=c.p.clone().sub(a.p);
    const face=v.cross(u);
    if(face.lengthSq()<1e-24)return;
    face.multiplyScalar(1/Math.sqrt(face.length()));
    for(const g of [a,b,c])g.normal.add(face);
  };
  for(const {abc} of faces)addNormal(...abc.map(i=>vertices[i].g));
  for(const g of groups)g.normal.normalize();
  const newGroups=new Map();
  function split(i,j){
    const u=vertices[i],v=vertices[j],a=u.g,b=v.g;
    const geo=edgeId(a.id,b.id);
    if(!marked.has(geo))return -1;
    const id=edgeId(i,j);
    if(midpoints.has(id))return midpoints.get(id);
    const w=Math.max(a.w+b.w,fineWeight(a.old)+fineWeight(b.old))*.5;
    let g=newGroups.get(geo);
    if(!g){
      const dir=b.p.clone().sub(a.p);
      const diff=b.normal.clone().multiplyScalar(dir.dot(b.normal))
        .addScaledVector(a.normal,-dir.dot(a.normal));
      const p=midpoint(a.p,b.p).addScaledVector(diff.clampLength(0,dir.length()*.64),.125*w);
      g={id:groups.length,p,w,normal:new Vector3(),old:midpoint(a.old,b.old)};
      newGroups.set(geo,g);groups.push(g);
    }
    const k=vertices.length;
    vertices.push({g,uv:u.uv.map((x,l)=>(x+v.uv[l])/2),bones:blendWeights(u.bones,v.bones),
      normal:midpoint(u.normal,v.normal).normalize()});
    midpoints.set(id,k);
    return k;
  }
  const result=parts.map(()=>[]);
  for(const {abc,section} of faces){
    const out=result[section];
    const [a,b,c]=abc,ab=split(a,b),bc=split(b,c),ca=split(c,a);
    const mids=[ab,bc,ca];
    const count=mids.filter(x=>x>=0).length;
    if(count===3)out.push(a,ab,ca, ab,b,bc, ca,bc,c, ab,bc,ca);
    else if(count===0)out.push(a,b,c);
    else{
      // 截面交界时拆成两面或三面。两条边细分时选更短的对角线。
      const j=count===1?mids.findIndex(i=>i>=0):(mids.indexOf(-1)+1)%3;
      const first=abc[j],second=abc[(j+1)%3],third=abc[(j+2)%3],q=mids[j],r=mids[(j+1)%3];
      if(count===1)out.push(first,q,third,q,second,third);
      else{
        out.push(q,second,r);
        const len=(i,k)=>vertices[i].g.p.distanceToSquared(vertices[k].g.p);
        if(len(first,r)<len(q,third))out.push(first,q,r,first,r,third);
        else out.push(first,q,third,q,r,third);
      }
    }
  }
  fitShoulders(vertices,result,athletic,names);
  finishShape(groups,vertices,result,athletic);
  for(const g of groups)g.normal.setScalar(0);
  for(const indices of result)for(let i=0;i<indices.length;i+=3)
    addNormal(vertices[indices[i]].g,vertices[indices[i+1]].g,vertices[indices[i+2]].g);
  for(const g of groups)g.normal.normalize();
  for(const v of vertices){
    if(v.g.normal.lengthSq()>.5&&v.g.w>0)v.normal.lerp(v.g.normal,v.g.w).normalize();
    assert(Math.abs(v.normal.length()-1)<.002);
    assert(v.bones.length<=4&&v.bones.reduce((s,p)=>s+p[1],0)===255);
  }
  assert(vertices.length<65536);
  return {vertices,indices:result};
}

// 在多种实际姿势下抑制腋窝翻折。以锁骨为基准，只解上臂和上胸两项
// 权重的小幅变化。遍历 UV 接缝共用的几何点，最后再量化为游戏的八位权重。
function correctSkin(vertices,sections,names,poses) {
  const sites=new Map(),faces=[],active=new Set();
  const spine=names.indexOf('spine_03');
  const byVertex=vertices.map(({g,bones,normal})=>{
    if(sites.has(g))return sites.get(g);
    const p=g.p.clone(),x=Math.abs(p.x),side=p.x>0?'_l':'_r';
    const arm=names.indexOf('upperarm'+side),clav=names.indexOf('clavicle'+side);
    const get=j=>bones.find(q=>q[0]===j)?.[1]??0;
    const a=get(arm),c=get(clav),b=get(spine);
    const other=bones.filter(([j])=>j!==arm&&j!==clav&&j!==spine);
    const reach=fade(.070,.128,x)*fade(.278,.212,x)*fade(1.338,1.389,p.y)*fade(1.526,1.491,p.y);
    const step=a+c>0 && other.length+Number(b>0)<=2 ? .27*reach : 0;
    const chest=step&&other.length<=1 ? .18*reach*fade(.211,.155,x) : 0;
    const site={p,normal,bones,other,arm,clav,a,c,b,step,chest,neighbors:new Set(),u:0,v:0,
      lo:-Math.min(step,a/255),min:-Math.min(chest,b/255)};
    sites.set(g,site);
    return site;
  });
  const x=new Vector3(),y=new Vector3(),z=new Vector3();
  for(const ids of sections)for(let i=0;i<ids.length;i+=3){
    const a=byVertex[ids[i]],b=byVertex[ids[i+1]],c=byVertex[ids[i+2]];
    if(!a.step&&!b.step&&!c.step)continue;
    active.add(a);active.add(b);active.add(c);
    a.neighbors.add(b);a.neighbors.add(c);
    b.neighbors.add(a);b.neighbors.add(c);
    c.neighbors.add(a);c.neighbors.add(b);
    const area=z.crossVectors(x.subVectors(b.p,a.p),y.subVectors(c.p,a.p)).length();
    assert(area>1e-12,'肩部存在退化面');
    faces.push({a,b,c,inv:1/area});
  }
  // 顶点跟随骨骼运动时，对权重的导数就是两根骨骼变换后的位置差。
  function project(site,pose){
    const {arm,clav,p,bones,normal,u,v}=site;
    const q=p.clone();q.y-=figure.upper;
    site.ref=new Vector3();
    site.n=new Vector3();
    function add(j,w){
      site.ref.addScaledVector(x.copy(q).applyMatrix4(pose[j]),w);
      site.n.addScaledVector(x.copy(normal).transformDirection(pose[j]),w);
    }
    for(const [j,k] of bones)add(j,k/255);
    add(arm,u);add(spine,v);add(clav,-u-v);
    site.n.normalize();
    const anchor=x.copy(q).applyMatrix4(pose[clav]);
    site.du=q.clone().applyMatrix4(pose[arm]).sub(anchor);
    site.dv=q.applyMatrix4(pose[spine]).sub(anchor);
  }
  function move(s,u,v){
    s.u=Math.max(s.lo,Math.min(s.step,s.u+u));
    s.v=Math.max(s.min,Math.min(s.chest,s.v+v));
    const excess=s.u+s.v-s.c/255;
    if(excess>0){
      const half=Math.min(s.v-s.min,excess*.5);
      s.u=Math.max(s.lo,s.u-excess+half);
      s.v=s.c/255-s.u;
    }
  }
  // 以绑定时的面积归一化，将姿势下有向面积过小的三角形推回可接受范围。
  for(let pass=0;pass<3;pass++){
    const constraints=[];
    for(const pose of poses){
      for(const site of active)project(site,pose);
      for(const {a,b,c,inv} of faces){
        const n=new Vector3().copy(a.n).add(b.n).add(c.n).normalize();
        const area=n.dot(z.crossVectors(x.subVectors(b.ref,a.ref),y.subVectors(c.ref,a.ref)))*inv;
        if(area>1.65)continue;
        const grad=(t,r,d)=>n.dot(z.crossVectors(x.subVectors(r.ref,t.ref),d))*inv;
        const au=a.step?grad(b,c,a.du):0,av=a.chest?grad(b,c,a.dv):0;
        const bu=b.step?grad(c,a,b.du):0,bv=b.chest?grad(c,a,b.dv):0;
        const cu=c.step?grad(a,b,c.du):0,cv=c.chest?grad(a,b,c.dv):0;
        const norm=au*au+av*av+bu*bu+bv*bv+cu*cu+cv*cv;
        if(norm<1e-9)continue;
        const need=.21-area+au*a.u+av*a.v+bu*b.u+bv*b.v+cu*c.u+cv*c.v;
        constraints.push({a,b,c,au,av,bu,bv,cu,cv,f:.7/norm,need});
      }
    }
    for(let step=0;step<36;step++){
      for(const s of active){
        let u=0,v=0,norm=0;
        for(const o of s.neighbors){
          const w=1/Math.max(.002,s.p.distanceTo(o.p));
          u+=w*(o.u-s.u);v+=w*(o.v-s.v);norm+=w;
        }
        s.su=(.11*u/norm-.003*s.u)/(pass+1);
        s.sv=(.14*v/norm-.005*s.v)/(pass+1);
      }
      for(const s of active)move(s,s.su,s.sv);
      for(const {a,b,c,au,av,bu,bv,cu,cv,f,need} of constraints){
        const r=(need-au*a.u-av*a.v-bu*b.u-bv*b.v-cu*c.u-cv*c.v)*f;
        if(r<=0)continue;
        move(a,au*r,av*r);move(b,bu*r,bv*r);move(c,cu*r,cv*r);
      }
    }
  }
  for(const vertex of vertices){
    const {u,v,other,a,b,c,arm,clav}=sites.get(vertex.g);
    const du=Math.round(u*255),dv=Math.min(c-du,Math.round(v*255));
    if(!du&&!dv)continue;
    vertex.bones=[...other,[arm,a+du],[clav,c-du-dv],[spine,b+dv]]
      .filter(([,k])=>k>0).sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
    assert(vertex.bones.length<=4&&vertex.bones.reduce((s,p)=>s+p[1],0)===255);
  }
}


export function storeBody(d,body,mesh,sections,write,athletic,poses){
  const parts=body.primitives;
  const ids=parts[0].attributes;
  for(const part of parts)assert.deepEqual(part.attributes,ids);
  const a=mesh.geometry.attributes;
  const {vertices,indices}=makeBody(a,sections,athletic,mesh.skeleton.bones.map(b=>b.name));
  correctSkin(vertices,indices,mesh.skeleton.bones.map(b=>b.name),poses);
  const xyz=[],normal=[],uv=[],joint=[],weight=[];
  for(const {g,normal:n,uv:t,bones} of vertices){
    xyz.push(...g.p.toArray());normal.push(...n.toArray());
    uv.push(...t.map(k=>Math.round(clamp(k)*65535)));
    for(let i=0;i<4;i++){
      joint.push(bones[i]?.[0]??0);
      weight.push(bones[i]?.[1]??0);
    }
  }
  write(ids.POSITION,new Float32Array(xyz),3,true);
  write(ids.NORMAL,new Float32Array(normal),3);
  write(ids.TEXCOORD_0,new Uint16Array(uv),2,false,true);
  write(ids.JOINTS_0,new Uint8Array(joint),4);
  write(ids.WEIGHTS_0,new Uint8Array(weight),4,false,true);
  const skin=d.materials.find(m=>m.name==='Skin').pbrMetallicRoughness;
  assert(Number.isInteger(skin.baseColorTexture.index));
  for(const [k,part] of parts.entries()){
    write(part.indices,new Uint16Array(indices[k]),1);
    // 单独在 Blender 或标准 glTF 查看器中打开也使用原始贴肤衣纹理。
    d.materials[part.material].pbrMetallicRoughness={...skin};
  }
  return {vertices,indices};
}
