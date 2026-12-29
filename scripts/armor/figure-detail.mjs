// 近景细节按绑定空间的毫米坐标定义。只做离线计算，沿用原来的骨骼和七个可换装分区。
import { Vector3 } from 'three';

const bell = (x,a,w) => Math.exp(-(((x-a)/w)**2));
const smooth = (a,b,x) => {
  const t = Math.min(1, Math.max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
};

// 输入为基础女体的绑定坐标，尚未加上身高度。分界线上的边由两个三角面共用。
export function fineEdge(a,b) {
  const x=Math.abs(a.x+b.x)*500, y=(a.y+b.y)*500, z=(a.z+b.z)*500;
  let spacing;
  if(y>1515) {
    // 脸颊、口鼻及耳廓。保留发型下的后脑和头顶。
    if(z<-50 || y>1734)return false;
    spacing=z>39 && y<1698 ? 2.7 : x>58 && y<1686 ? 4.2 : 11;
  } else if(x>622) {
    spacing=x>686 ? 4.3 : 8;
  } else if(y<106) {
    spacing=z>55 ? 5 : 10;
  } else return false;
  return a.distanceToSquared(b)>spacing**2*1e-6;
}

export function fineWeight(p) {
  const x=Math.abs(p.x)*1000,y=p.y*1000,z=p.z*1000;
  if(y>1510)return smooth(1510,1541,y)*smooth(1750,1700,y)*smooth(-62,-10,z);
  if(x>608)return smooth(608,655,x);
  return smooth(122,78,y)*smooth(1,15,y);
}

// 上睑与睫毛共用同一条抬升曲线。内外眼角固定，眼球中心不跟随眼睑移动。
export function lid(x,y,z) {
  return smooth(56,69,z)*bell(x,34,14)*bell(y,1689.7,6.2)*smooth(1681,1687,y)*1.21;
}

// 在耳壳的斜平面上分开耳轮、对耳轮和耳甲腔，末端在耳垂上方淡出。
export function auricle(x,y,z) {
  const v=(y-1675)/24;
  const u=(z+26+6.3*v)/15.5;
  const r=Math.sqrt(v*v+u*u);
  const outer=bell(r,.87,.16)*smooth(-1,-.44,v);
  const inner=bell(u,-.21-.23*v,.17)*bell(v,.15,.65);
  const cup=bell(u,.15,.38)*bell(v,-.12,.44);
  const a=smooth(64,72,x)*smooth(63,73,x+(z+17)*.35)*smooth(1.29,.94,r);
  return a*(outer*1.54+inner*.93-cup*1.42);
}

export const toenails=[
  // 横向中心、前缘位置、甲床宽、甲床长、受光侧下界
  [85.5,125,18.1,15.7,19],[114,116,11.5,10.6,11],[135.2,103,9.7,9.8,8],
  [151,95,8.5,9.4,8],[164,83,7.4,8,7],
];

function foot(x,y,z,athletic) {
  const h=y+(athletic?3.8:0);
  let top=0;
  for(const [u,v,a,b,floor] of toenails){
    const on=smooth(floor,floor+6,h);
    top+=on*bell(x,u,a*.47)*(.87*bell(z,v-b*.6,b*.5)
      -.7*bell(z,v-b-2,2)+.68*bell(z,v-b-8,5));
  }
  // 脚背的肌腱只在脚掌着地面以上起伏。
  top+=smooth(23,46,h)*bell(z,26,37)*
    (.95*bell(x,100-.23*z,6)+.71*bell(x,123-.09*z,5)+.42*bell(x,141,6));
  return [0,top*smooth(5,21,y),0];
}

function face(x,y,z) {
  const front=smooth(9,58,z);
  // 下颌从耳前过渡到颏部，弱化面中部的横折线。避开眼眶深处和口腔。
  let dx=-1.75*bell(x,54,16)*bell(y,1623,24)*smooth(-6,46,z);
  dx+=1.24*bell(x,32,14)*bell(y,1591,17)*front;
  dx-=.97*bell(x,13,8)*bell(y,1642,9)*smooth(83,101,z);
  let dy=lid(x,y,z);
  dy+=1.01*bell(x,25,9.5)*bell(y,1611,8)*smooth(60,79,z);
  dy+=.68*bell(x,0,3.3)*bell(y,1620,4.8)*smooth(86,94,z);
  // 保持双唇轻合，侧视时避免唇峰和下唇之间形成大缺口。
  dy-=.27*(y-1614.4)*bell(y,1614,6)*bell(x,0,18)*smooth(68,89,z);
  let dz=1.6*bell(x,43,21)*bell(y,1654,15)*front;
  dz+=.95*bell(x,28,16)*bell(y,1669,6)*smooth(56,71,z);
  dz-=.72*bell(x,39,18)*bell(y,1696,2.7)*smooth(58,75,z);
  dz+=.83*bell(x,41,19)*bell(y,1702,5.5)*front;
  // 鼻尖、鼻梁、鼻小柱及人中，不把鼻翼捏成尖角。
  dz-=2.1*bell(x,0,12)*bell(y,1644,9)*smooth(92,107,z);
  dz+=.68*bell(x,0,4.6)*bell(y,1668,13)*smooth(80,96,z);
  dz-=.85*bell(x,0,3.4)*bell(y,1628,5.3)*smooth(86,98,z);
  dz-=.84*bell(x,7,6)*bell(y,1617,3.8)*smooth(84,93,z);
  dz+=1.87*bell(x,0,15)*bell(y,1606,4.5)*smooth(74,88,z);
  dz-=.95*bell(x,0,14)*bell(y,1598,4.5)*smooth(71,81,z);
  dz+=.63*bell(x,0,16)*bell(y,1583,10)*smooth(53,73,z);
  const ear=auricle(x,y,z);
  return [dx+ear,dy,dz+.44*ear];
}

function torso(x,y,z,athletic) {
  const front=smooth(0,61,z),back=smooth(-20,-72,z);
  const center=smooth(114,76,x);
  const medial=bell(x,0,7.5);
  // 胸骨切迹和胸锁乳突肌。斜向的凹凸随颈部宽度收束。
  const side=23+.39*(y-1498);
  let dz=smooth(-26,21,z)*(
    (1.32*bell(x,side,8)-.78*bell(x,side-9,8))*bell(y,1520,37)
    -1.75*bell(x,0,10)*bell(y,1474,10)
    +1.38*bell(x,0,27)*bell(y,1455,24));
  // 肩胛内缘、背部中沟与脊柱两侧。动作时跟随原来的上胸权重。
  dz+=back*((2.12*bell(x,0,12)-1.05*bell(x,24,18))*bell(y,1296,169)
    +1.75*bell(x,46+.19*(y-1385),12)*bell(y,1393,69)
    -2.18*bell(x,74,29)*bell(y,1412,63)
    +1.4*bell(x,49,14)*bell(y,1096,18));
  // 柔和腹白线、腹直肌外缘及肋弓，不改变腰胯外缘。
  const band=bell(y,1200,98);
  dz+=front*center*(athletic?1.18:1)*(
    (1.82*bell(x,31,21)-1.5*medial-1.32*bell(x,57+.10*(y-1173),10))*band
    -.95*bell(x,33,33)*bell(y,1222-x*.22,8)
    +1.09*bell(x,53,39)*bell(y,1269-.39*x,15)
    +1.35*bell(x,35,49)*bell(y,1112,36)
    -.93*bell(x,0,6)*bell(y,1146,8)
    -1.3*bell(x,72,22)*bell(y,1062+.55*x,12));
  return [0,0,dz];
}

function leg(x,y,z) {
  const front=smooth(-52,-8,z),back=smooth(-55,-100,z);
  const kneecap=bell(x,102,27)*bell(y,569,29);
  // 髌骨、两侧髁与内侧肌腹。仅改正反面的纵深，保留左右轮廓。
  let dz=front*(3.9*kneecap
    -1.62*bell(x,103,27)*bell(y,537,9)
    -1.25*bell(x,103,25)*bell(y,600,10)
    +2.73*bell(x,74,19)*bell(y,619,37)
    +1.47*bell(x,129,30)*bell(y,682,70)
    +1.42*bell(x,114+.024*(465-y),15)*bell(y,451,98));
  dz+=back*(2.27*bell(x,111,32)*bell(y,559,13)
    -1.71*bell(x,93,26)*bell(y,421,61)
    -1.56*bell(x,141,23)*bell(y,449,59)
    -1.81*bell(x,121,11)*bell(y,178,65));
  return [0,0,dz*smooth(75,121,y)];
}

// 两款成年女体共用同一握姿。略靠掌心取缩放中心，减小收指后握点的偏移。
// 坐标单位为米，Y 已含上身增高量。腕骨和武器挂点仍留在原位。
export const handScale = .895;
export function fitHandPoint(p) {
  const x=Math.abs(p.x);
  return new Vector3(Math.sign(p.x)*.692,1.431,-.0516).lerp(p,handScale);
}

function refineHand(g) {
  const x=Math.abs(g.p.x);
  if(x<=.555)return;
  // 贴图在原曲面上采样，指甲和关节阴影随 UV 一起收拢。
  g.paintPoint=g.p.clone();
  g.p.lerp(fitHandPoint(g.p),smooth(.555,.660,x));
}

const fingers=[
  // 掌指关节、近端指间关节、远端指间关节、指尖、掌骨横向位置
  [714,757,786,814,-17.6],[721,767,796,832,-42.8],
  [712,759,784,820,-65],[701,744,771,800,-89]
];
function hand(x,y,z,athletic) {
  const t=x-(athletic?2.55:0),top=smooth(1441,1456,y);
  let dy=0;
  for(const [knuckle,pip,dip,tip,center] of fingers){
    const track=center+(-55-center)*smooth(731,597,t)*.62;
    dy+=top*bell(z,track,6.5)*(
      .98*bell(t,knuckle,10)+.63*bell(t,pip,6)+.51*bell(t,dip,5)
      +.71*bell(t,677,28)-.29*bell(t,tip-10,5));
  }
  return [0,dy,0];
}

// 细节在基础轮廓和权重确定之后加入。小三角面的自然折线保留较多，
// 平坦区域沿邻域重心方向平滑轮廓，防止纹理沿局部网格漂移。
export function finishShape(groups,vertices,sections,athletic) {
  const active=new Map();
  for(const g of groups) {
    const w=fineWeight(g.old);
    if(w>0)active.set(g,{w,ring:new Set()});
  }
  for(const ids of sections)for(let i=0;i<ids.length;i+=3){
    for(let j=0;j<3;j++){
      const a=vertices[ids[i+j]].g,b=vertices[ids[i+(j+1)%3]].g;
      active.get(a)?.ring.add(b);active.get(b)?.ring.add(a);
    }
  }
  // 先在焊合曲面上抑制折角，对眼裂、唇缝和趾间狭缝减小平滑量。
  for(let k=0;k<3;k++) {
    for(const [g,item] of active) {
      const {p}=g,x=Math.abs(p.x)*1000,y=p.y*1000,z=p.z*1000;
      let s=y>1550?.64:x>610?.53:.51;
      if(y>1550&&z>43){
        s*=1-.78*bell(x,35,25)*bell(y,1685,12);
        s*=1-.98*bell(x,0,36)*bell(y,1614,10);
        s*=1-.62*bell(x,8,12)*bell(y,1638,11);
      }
      const d=new Vector3();let total=0;
      for(const g2 of item.ring){
        const delta=g2.p.clone().sub(p);
        const weight=1/Math.max(.0001,delta.length());
        d.addScaledVector(delta,weight);total+=weight;
      }
      item.delta=d.multiplyScalar(s*item.w/total).clampLength(0,.00091);
    }
    for(const [g,item] of active)g.p.add(item.delta);
  }
  for(const g of groups){
    const p=g.p,x=Math.abs(p.x)*1000,y=p.y*1000,z=p.z*1000;
    const [a,b,c]=y>=1553 ? face(x,y,z) : x>610 ? hand(x,y,z,athletic)
      : y<99 ? foot(x,y,z,athletic) : y<870 ? leg(x,y,z) : x<163 ? torso(x,y,z,athletic) : [0,0,0];
    p.x+=Math.sign(p.x)*a*.001;
    p.y+=b*.001;
    p.z+=c*.001;
    g.w=Math.max(g.w,fineWeight(g.old));
    refineHand(g);
  }
}
