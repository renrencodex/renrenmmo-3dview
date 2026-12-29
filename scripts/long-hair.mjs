// 成年披肩发（long）专用。保留静态原件的分缝、发束、头顶和发梢，离线生成可染色的方向纹理。
import { Vector3, CatmullRomCurve3 } from 'three';
import assert from 'node:assert/strict';

const clamp=t=>Math.min(1,Math.max(0,t));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const bell=(x,c,r)=>Math.exp(-(((x-c)/r)**2));
const edge=(a,b)=>Math.min(a,b)*65536+Math.max(a,b);

// 每个原始贴图岛的两条长边就是发流的导线，按贴图纵坐标排发丝。短小岛保留原始展开。
function comb(vertices,faces) {
  for(const [a,b,c] of faces)for(const [i,j] of [[a,b],[b,c],[c,a]]){
    vertices[i].links.add(j);vertices[j].links.add(i);
  }
  let island=0;
  for(const [start,v] of vertices.entries()){
    if(v.combed)continue;
    const ids=new Set([start]);
    for(const i of ids)for(const j of vertices[i].links)ids.add(j);
    const base=Array.from(ids);
    const [x,y]=[0,1].map(k=>base.map(i=>vertices[i].uv[k]));
    const x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);
    const cross=new Map();
    const panel=(island++*5)%8;
    // 边界点顺着 V 的增量分左右。近发梢处随着宽度收束到中心。
    if(ids.size>12 && y1-y0>(x1-x0)*1.55) {
      const rim=new Map();
      for(const i of ids)for(const j of vertices[i].links){
        const shared=[...vertices[i].links].filter(k=>vertices[j].links.has(k));
        if(shared.length!==1)continue;
        if(!rim.has(i))rim.set(i,[]);
        rim.get(i).push(j);
      }
      const boundary=[...rim.keys()];
      const top=boundary.reduce((i,j)=>vertices[i].uv[1]<vertices[j].uv[1]?i:j);
      const bottom=boundary.reduce((i,j)=>vertices[i].uv[1]>vertices[j].uv[1]?i:j);
      if([...rim.values()].every(a=>a.length===2)){
        const sides=rim.get(top).map(first=>{
          const path=[top,first];
          while(path.at(-1)!==bottom && path.length<=boundary.length){
            const [a,b]=rim.get(path.at(-1));
            path.push(a===path.at(-2)?b:a);
          }
          return path;
        });
        if(sides.every(a=>a.at(-1)===bottom && a.length>4)){
          for(const [sign,path] of sides.entries()){
            for(const [k,id] of path.entries()){
              const range=Math.min(k,path.length-1-k);
              cross.set(id,.5+(sign-.5)*Math.min(1,range*.88));
            }
          }
        }
      }
    }
    for(const i of ids){
      const v=vertices[i],sx=(v.uv[0]-x0)/(x1-x0),sy=(v.uv[1]-y0)/(y1-y0);
      const across=cross.has(i)?.92*cross.get(i)+.08*sx:sx;
      v.uv=[(panel+.034+.932*across)/8,.008+sy*.984];
      v.combed=true;
    }
  }
}

// 两次平滑束内横坐标，边界由原贴图岛固定，减少拐弯处三角面造成的折线。
function fair(vertices,indices) {
  const neighbors=vertices.map(()=>new Map());
  for(let i=0;i<indices.length;i+=3)for(let j=0;j<3;j++){
    const a=indices[i+j],b=indices[i+(j+1)%3];
    for(const [u,v] of [[a,b],[b,a]]){
      const near=neighbors[u];
      near.set(v,(near.get(v)||0)+1);
    }
  }
  const rows=[];
  for(const [i,near] of neighbors.entries()){
    if([...near.values()].some(n=>n!==2))continue;
    const v=vertices[i];
    const ring=Array.from(near.keys(),j=>vertices[j]);
    const weights=ring.map(b=>1/Math.max(.0004,v.g.p.distanceTo(b.g.p)));
    const sum=weights.reduce((a,b)=>a+b,0);
    rows.push({v,ring,weights:weights.map(k=>k/sum)});
  }
  for(let pass=0;pass<2;pass++){
    for(const r of rows){
      const mean=r.ring.reduce((acc,q,i)=>acc+q.uv[0]*r.weights[i],0);
      r.next=r.v.uv[0]*.43+mean*.57;
    }
    for(const r of rows)r.v.uv[0]=r.next;
  }
}

// 八组不同宽度的束内色带。光泽主要由曲面法线与游戏环境计算。
async function fiberMap(codec) {
  const width=1024,height=512;
  const data=Buffer.alloc(width*height*3);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const panel=Math.floor(i/128),v=(j+.5)/height,u=((i%128)+.5)/128;
    const phi=panel*4.56;
    const x=u+.024*Math.cos(8*v+phi)+.017*Math.sin(v*14-phi+u*3.5);
    const grain=Math.cos(x*160+Math.cos(9*v+phi+u*27))*.65+Math.cos(x*268+phi+v*5)*.35;
    const track=(.72*Math.cos(x*37+phi)+.38*Math.cos(x*79-phi+v*3));
    const shadow=bell(u,0,.103)+bell(u,1,.103);
    const groove=bell(x,.27+.086*Math.cos(phi),.023)+bell(x,.75+.055*Math.sin(phi),.014);
    const shine=bell(v,.21+.052*Math.sin(u*5+phi),.048);
    const value=(166+11*Math.sin(phi)+14*grain+12*track-26*shadow-18*groove+
      15*shine+7*bell(v,.57,.21))*(1-.16*bell(v,.02,.16)-.11*bell(v,1,.17));
    const k=(j*width+i)*3;
    data[k]=Math.min(255,Math.round(value));data[k+1]=Math.min(255,Math.round(value*.992));data[k+2]=Math.min(255,Math.round(value*.97));
  }
  return codec(data,{raw:{width,height,channels:3}}).webp({quality:95,effort:5}).toBuffer();
}

// 沿原发型的额前分缝、鬓角与耳后各加几缕渐细的发束。根部埋入原束，末端收圆。
function accents(positions,normals,uv,indices) {
  const guides=[
    [2.82,[0,0,1], [[-12,1739,77],[-25,1739,93],[-42,1724,104],[-55,1696,105],
       [-64,1671,95],[-71,1650,82],[-75,1635,73],[-74,1620,68]]],
    [1.7,[0,0,1], [[-32,1725,92],[-49,1703,108],[-57,1680,100],[-65,1653,85],
       [-70,1630,76],[-69,1613,69]]],
    [2.76,[0,0,1], [[10,1736,70],[31,1733,95],[51,1718,101],[66,1695,94],
       [75,1668,77],[80,1641,56],[84,1621,42],[82,1604,37]]],
    [1.45,[0,0,1],[[36,1729,91],[52,1710,101],[64,1684,88],[73,1661,73],
       [77,1631,55],[79,1614,45],[76,1599,39]]],
  ];
  for(const sign of [-1,1]){
    const mirror=guide=>guide.map(([x,y,z])=>[sign*x,y,z]);
    guides.push(
      [3.5,[sign,0,.1],mirror([[74,1701,-57],[89,1676,-61],[99,1640,-69],
        [110,1607,-80],[119,1574,-70],[121,1544,-54],[115,1523,-41],[104,1511,-33]])],
      [1.65,[sign,0,.3],mirror([[83,1680,-53],[93,1642,-54],[104,1607,-52],
        [115,1573,-53],[122,1546,-49],[117,1526,-39]])],
      [1.7,[sign,0,.15],mirror([[57,1736,29],[78,1726,14],[88,1708,-1],[88,1698,-8],
        [84,1682,-4],[84,1661,6],[82,1641,7]])],
    );
  }
  for(const [id,[width,facing,guide]] of guides.entries()){
    const base=positions.length/3,n=6,steps=24;
    const path=new CatmullRomCurve3(guide.map(p=>new Vector3(...p)));
    for(let i=0;i<=steps;i++){
      const t=i/steps,center=path.getPointAt(t),tangent=path.getTangentAt(t);
      const u=tangent.clone().cross(new Vector3(...facing)).normalize(),v=tangent.clone().cross(u);
      const size=.05+width*(.35+.65*smooth(0,.23,t))*(1-smooth(.29,1,t));
      const point=(i,j)=>base+i*n+(j%n);
      for(let j=0;j<n;j++){
        const angle=2*Math.PI*j/n,a=Math.cos(angle),b=Math.sin(angle);
        const p=center.clone().addScaledVector(u,a*size).addScaledVector(v,b*size*.6);
        positions.push(...p.multiplyScalar(.001).toArray());
        const normal=u.clone().multiplyScalar(a*.6).addScaledVector(v,b);
        // 封口与侧面共用一圈点，给发根和尾端的法线留出沿发流的分量。
        if(i===0||i===steps)normal.addScaledVector(tangent,i===0?-.28:.28);
        normals.push(...normal.normalize().toArray());
        uv.push((id%8+.51+a*.39)/8,.037+.91*t+.0017*b);
        if(i>0){
          const p=point(i-1,j),q=point(i-1,j+1),r=point(i,j),s=point(i,j+1);
          indices.push(p,q,r,q,s,r);
        }
      }
    }
    for(let i=1;i<n-1;i++) {
      const tip=base+steps*n;
      indices.push(base,base+i+1,base+i,tip,tip+i,tip+i+1);
    }
  }
}

export async function finishLongHair(primitive,texture,codec) {
  const pos=primitive.getAttribute('POSITION'),nor=primitive.getAttribute('NORMAL');
  const tex=primitive.getAttribute('TEXCOORD_0'),idx=primitive.getIndices();
  const original=idx.getArray();
  assert(pos.getCount()===3080 && original.length===8718,'披肩发原件拓扑已变更');
  const sites=new Map(),vertices=[],faces=[];
  for(let i=0;i<pos.getCount();i++){
    const p=new Vector3(...pos.getElement(i,[]));
    const key=p.toArray().map(x=>Math.round(x*1e6)).join('/');
    if(!sites.has(key))sites.set(key,{p,id:sites.size,n:new Vector3(),near:new Set()});
    const g=sites.get(key);
    const authored=new Vector3(...nor.getElement(i,[]));
    g.n.add(authored);
    vertices.push({g,authored,uv:tex.getElement(i,[]),links:new Set()});
  }
  for(let i=0;i<original.length;i+=3){
    const a=original[i],b=original[i+1],c=original[i+2];
    faces.push([a,b,c]);
    for(const [j,k] of [[a,b],[b,c],[c,a]]){
      const u=vertices[j].g,v=vertices[k].g;
      if(u!==v){u.near.add(v);v.near.add(u)}
    }
  }
  comb(vertices,faces);
  for(const s of sites.values()){
    s.n.normalize();
    const offset=new Vector3();let total=0;
    for(const q of s.near){
      const k=1/Math.max(.002,q.p.distanceTo(s.p));
      offset.addScaledVector(q.p.clone().sub(s.p),k);total+=k;
    }
    // 宽束棱角略收，发尾单独限幅。发缝两边的轮廓位置保持连续。
    const strength=.13*smooth(1.50,1.54,s.p.y)*smooth(1.777,1.75,s.p.y);
    s.move=offset.multiplyScalar(strength/total).clampLength(0,.00145);
  }
  for(const g of sites.values())g.p.add(g.move);
  const shared=new Map(),local=new Map();
  function split(i,j){
    const k=edge(i,j);
    if(local.has(k))return local.get(k);
    const a=vertices[i],b=vertices[j],s=a.g,t=b.g,key=edge(s.id,t.id);
    if(!shared.has(key)){
      const diff=t.p.clone().sub(s.p);
      const lift=t.n.clone().multiplyScalar(t.n.dot(diff)).addScaledVector(s.n,-s.n.dot(diff));
      const p=s.p.clone().lerp(t.p,.5).add(lift.multiplyScalar(.084).clampLength(0,.00238));
      shared.set(key,{p,n:s.n.clone().add(t.n).normalize()});
    }
    const id=vertices.length;
    vertices.push({g:shared.get(key),authored:a.authored.clone().lerp(b.authored,.5).normalize(),
      uv:a.uv.map((q,l)=>(q+b.uv[l])*.5)});
    local.set(k,id);return id;
  }
  const indices=[];
  for(const [a,b,c] of faces){
    const d=split(a,b),e=split(b,c),f=split(c,a);
    indices.push(a,d,f, d,b,e, f,e,c, d,e,f);
  }
  for(const v of vertices){
    v.g.avg=new Vector3();v.local=new Vector3();
  }
  for(let i=0;i<indices.length;i+=3){
    const [a,b,c]=indices.slice(i,i+3).map(j=>vertices[j]);
    const n=b.g.p.clone().sub(a.g.p).cross(c.g.p.clone().sub(a.g.p));
    assert(n.lengthSq()>1e-21,'发束中存在零面积面');
    n.multiplyScalar(1/Math.sqrt(n.length()));
    for(const v of [a,b,c]){v.local.add(n);v.g.avg.add(n)}
  }
  fair(vertices,indices);
  const positions=[],directions=[],uv=[];
  for(const v of vertices){
    const n=v.local.normalize().lerp(v.authored,.26);
    const across=v.g.avg.normalize();
    if(across.dot(n)>.12)n.lerp(across,.80);
    positions.push(...v.g.p.toArray());
    directions.push(...n.normalize().toArray());
    uv.push(...v.uv);
  }
  accents(positions,directions,uv,indices);
  pos.setArray(new Float32Array(positions));nor.setArray(new Float32Array(directions));
  tex.setArray(new Float32Array(uv));idx.setArray(new Uint16Array(indices));
  texture.setImage(await fiberMap(codec));
}
