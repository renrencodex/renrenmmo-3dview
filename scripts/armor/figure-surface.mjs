// 按成品网格的三维位置烘焙颜色。原生 UV 的左右岛大小不同，不能直接在贴图上画水平衣边。
// 仅在模型导出时执行，WebP 编解码使用游戏 tools/models 固定版本的 sharp。
import assert from 'node:assert/strict';
import { auricle, toenails } from './figure-detail.mjs';

const size=2048;
const clamp=t=>Math.min(1,Math.max(0,t));
const fade=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
const bell=(x,a,w)=>Math.exp(-(((x-a)/w)**2));
const band=(x,a,r)=>1-fade(r-.48,r+.48,Math.abs(x-a));
const byte=x=>Math.round(clamp(x/255)*255);

function fabric(col,x,y,z,athletic) {
  const upper=y>1200;
  if(upper&&(x>153||y<1282||y>1435) || !upper&&(y<900||y>1124))return;
  const az=Math.atan2(x,z+15)*180/Math.PI;
  // 领口、下摆与腰线分别取截面。保持原画色系，略加宽贴边，覆盖旧版贴肤衣。
  const front=fade(116,67,az);
  const top=upper
    ? 1356+front*(32+35*fade(1,34,az))+8*bell(az,78,23)
    : 1071+43*fade(7,86,az)-(athletic?12:23)*fade(105,180,az);
  const bottom=upper
    ? 1307+front*(22*bell(az,0,17)-(athletic?14:5)*bell(az,35,22)+7*bell(az,73,28))
    : 916+159*(1-Math.exp(-((x/99)**1.56)));
  const left=top-y,right=y-bottom,edge=Math.min(left,right);
  if(edge < -6)return;
  const s=az*(upper?2.15:2.5),t=left/(top-bottom);
  const w=fade(-.93,1,edge);
  const offset=upper?36:29;
  const dart=Math.abs(az-offset-9*t+11*t*t);
  const pleat=.7*bell(dart,0,1.5)+.27*bell(dart,0,4);
  // 织物提花、下沿滚绳、金线回针与细缎带。沿方位角排线，避免跨 UV 岛断开。
  const stitch=fade(-.15,.28,Math.cos(.97*s));
  const rope=band(edge,2.3,1.2)+.67*band(edge,7.2,.86);
  const seam=band(edge,5.2,.68)*stitch;
  const depth=1-.23*bell(edge,0,1.7)-.13*bell(edge,8.95,1.11)
    +.074*bell(edge,3.88,1.39)-.07*pleat+.045*bell(dart,2,1);
  const jacquard=Math.sin(s*.49+.22*y)*Math.sin(s*.49-.22*y);
  const fill=(depth+.021*jacquard)*(.95+.048*Math.cos(az*.06))*(1-.12*bell(t,1,.23));
  const under=1-.13*bell(edge,-.72,2.53);
  const ribbon=fade(11,7,edge),gold=clamp(rope+seam);
  let r=(227-ribbon*112)*fill,g=(222-ribbon*85)*fill,b=(203-ribbon*67)*fill;
  r+=(208*depth-r)*gold;g+=(164*depth-g)*gold;b+=(96*depth-b)*gold;
  // 中心是贴合衣面的菱形锁边，跟随身体一起弯曲。
  if(az<12) {
    const mid=upper?bottom+(top-bottom)*.59:top-13.7;
    const v=Math.abs(y-mid);
    const q=x+v*(upper?.66:.82);
    const ink=fade(9.8,7.65,q);
    r+=(62-r)*ink;g+=(100-g)*ink;b+=(94-b)*ink;
    const rim=clamp(band(q,9.24,1.16)+band(q,4.7,.83)+.83*fade(3.29,.7,q));
    r+=(227-r)*rim;g+=(180-g)*rim;b+=(110-b)*rim;
  }
  col[0]=col[0]*under*(1-w)+w*r;
  col[1]=col[1]*under*(1-w)+w*g;
  col[2]=col[2]*under*(1-w)+w*b;
}

function complexion(col,x,y,z) {
  const lidY=1689.6+1.73*bell(x,38,15)-4.28*bell(x,16,6);
  const eyelid=bell(x,36,15)*bell(y,lidY+4,1.15);
  const eye=bell(y,1685.8,11.4)*bell(x,36,21);
  const low=bell(x,35,16)*bell(y,1674.1+.018*(x-31)**2,4.1);
  const blush=bell(x,49,23)*bell(y,1656,16);
  const lip=bell(x,0,19)*bell(y,1612.8,9);
  const corner=bell(x,22,6)*bell(y,1614.6,3);
  const nose=bell(x,0,3.2)*bell(y,1664,15);
  const warm=fade(33,65,z);
  const arch=bell(x,36,19)*bell(y,1700,3.5);
  // 下眼睑以卧蚕到颧骨的渐变覆盖低分辨率底图的硬边，内眼角略暖。
  const water=1678.22+.014*(x-32)**2;
  const lidBand=warm*fade(9,19,x)*fade(64,50,x)*fade(water-12,water-3.5,y)*fade(water+6,water,y);
  const crease=bell(y,water-5.83,1.23)*bell(x,34,19);
  const line=bell(y,water+.8,1.36);
  const edge=fade(42,60,x)*fade(water-8,water+1,y);
  const tint=25*line+8.5*crease+edge*41;
  const cushion=bell(y,water-2.4,2.9)*bell(x,33,17);
  const highlight=bell(y,water-.94,.55)*bell(x,30,12);
  const fill=9*cushion+16*highlight-tint;
  const inner=bell(x,15,4.8)*bell(y,1683,4.9)*warm;
  col[0]+=.84*lidBand*(175+fill-col[0])+inner*12;
  col[1]+=.84*lidBand*(122+fill-col[1])-inner*1.5;
  col[2]+=.84*lidBand*(94+.86*fill-col[2])+inner*3.5;
  const glint=(nose*9+arch*6+6*bell(y,1607,1.65)*bell(x,0,9)+low*5)*warm;
  const shadow=(.24*eyelid+.048*eye+.17*corner)*warm;
  const contour=1-shadow-.036*bell(x,61,14)*bell(y,1626,16);
  col[0]=col[0]*contour+glint+warm*(6*lip+7*blush+3*low);
  col[1]=col[1]*contour+glint-warm*(14*lip+6*blush-2*low);
  col[2]=col[2]*contour+glint+warm*(2*lip+1*blush+3*low+5*eye);
}

// 甲床是附着在手脚曲面上的色层，避免独立小物件与手指动作错开。
function nail(col,x,y,a,b,m) {
  if(m<=0 || Math.abs(x)>a*.67 || Math.abs(y)>b*.7)return;
  const u=2*x/a,v=2*y/b;
  const d=(Math.abs(u)**3+Math.abs(v)**3)**(1/3);
  const alpha=fade(1.13,.84,d)*m;
  const edge=bell(d,1.08,.12)*m;
  const tip=fade(.62,.92,v);
  const gloss=7*bell(u,-.38,.19)*bell(v,0,.88);
  const lift=tip*7+gloss-20*edge;
  col[0]+=alpha*(206+lift-col[0])*.87;
  col[1]+=alpha*(141+tip*31+lift-col[1])*.87;
  col[2]+=alpha*(125+tip*30+lift-col[2])*.87;
  for(let c=0;c<3;c++)col[c]-=edge*12;
}

const fingertips=[
  [-17.9,811.5,10.7,13.4,1443],[-43.2,829.3,11.5,14.3,1447],
  [-66.6,817,10.9,13.9,1447],[-91,797,9.25,12.3,1446],
];

function manicure(col,x,y,z,athletic) {
  const u=x-(athletic?2.55:0),v=y+(athletic?.8:0);
  if(z>2 && u>687){
    const h=u-709.85,l=v-1395;
    nail(col,.49*h+.87*l,.87*h-.49*l,13.6,16.8,fade(11.5,17.4,z));
  }
  for(const [c,t,a,b,lower] of fingertips){
    nail(col,z-c,u-t+b*.5,a,b,fade(lower,lower+3.8,v));
  }
}

function pedicure(col,x,y,z,athletic) {
  const h=y+(athletic?3.8:0);
  for(const [u,v,a,b,floor] of toenails){
    const shade=bell(x,u-a*.82,2.4)*bell(z,v-b,12)*fade(3,10,h);
    col[0]-=shade*19;col[1]-=shade*24;col[2]-=shade*19;
    nail(col,x-u,z-v+b*.5,a,b,fade(floor,floor+5,h));
  }
}

function tone(col,x,y,z,athletic) {
  if(y>1549){
    if(y<1735&&z>0)complexion(col,x,y,z);
    if(x>62 && z<0){
      const ear=auricle(x,y,z);
      col[0]+=16*ear;col[1]+=19*ear;col[2]+=14*ear;
    }
    return;
  }
  if(x>595){
    const h=x-(athletic?2.5:0);
    const joints=bell(h,710+.12*z,15)+bell(h,765+.15*z,8)+.7*bell(h,798+.18*z,7);
    const warmth=fade(1420,1455,y)*joints;
    col[1]-=9*warmth; col[2]-=5*warmth;
    if(x>680)manicure(col,x,y,z,athletic);
    return;
  }
  if(y>900&&x<210){
    const front=fade(0,67,z);
    const back=fade(-47,-110,z);
    // 按截面转折绘制浅色明暗。分开几何体积与局部色温，仍可使用游戏的肤色乘色。
    const clav=1470+6*bell(x,92,39)-7*bell(x,0,19);
    const pit=bell(y,1147,8)*bell(x,0,4.5);
    const amount=front*(7*bell(y,clav,6)-5.4*bell(y,clav-9,7))*fade(6,25,x)*fade(135,103,x)
      +front*(bell(y,1185,72)*(4.9*bell(x,25,21)-3.2*bell(x,0,8)-4*bell(x,60,13))
       -23*pit+6*bell(y,1137,5.8)*bell(x,0,9))
      +back*(4*bell(x,27,19)-5.15*bell(x,0,11))*bell(y,1258,141);
    col[0]+=amount;col[1]+=amount;col[2]+=amount;
    fabric(col,x,y,z,athletic);
  } else if(y<840){
    if(y<42 && z>54)pedicure(col,x,y,z,athletic);
    const cap=bell(y,569,28)*bell(x,102,29)*fade(-56,0,z);
    const tendon=bell(y,533,9)*bell(x,103,31)*fade(-40,0,z);
    const shin=bell(y,344,133)*bell(x,118,16)*fade(-75,-24,z);
    const amount=cap*5-tendon*4+shin*4;
    col[0]+=amount; col[1]+=amount-cap*3;col[2]+=amount-cap*2;
  }
}

// 原有 UV 岛里的每个样点用重心坐标反求其三维位置，UV 外沿补五圈边色。
export async function bakeSkin(codec,image,{vertices,indices},athletic) {
  const decoded=await codec(image).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const {width,height,channels}=decoded.info;
  assert(width===1024&&height===1024&&channels===3);
  const target=Buffer.alloc(size*size*3);
  const used=new Uint8Array(size*size);
  const uv=vertices.map(({uv})=>uv.map(k=>Math.round(k*65535)*size/65535-.5));
  const points=vertices.map(v=>(v.g.paintPoint??v.g.p).clone().multiplyScalar(1000));
  const col=[0,0,0];
  for(const ids of indices)for(let i=0;i<ids.length;i+=3) {
    const a=ids[i],b=ids[i+1],c=ids[i+2];
    const [x0,y0]=uv[a],[x1,y1]=uv[b],[x2,y2]=uv[c];
    const dx=x1-x0,dy=y1-y0,ex=x2-x0,ey=y2-y0;
    const area=dx*ey-dy*ex;
    assert(Math.abs(area)>1e-9,'贴图三角面退化');
    const p=points[a],q=points[b],r=points[c];
    const minX=Math.ceil(Math.min(x0,x1,x2)),maxX=Math.floor(Math.max(x0,x1,x2));
    const minY=Math.ceil(Math.min(y0,y1,y2)),maxY=Math.floor(Math.max(y0,y1,y2));
    for(let v=minY;v<=maxY;v++)for(let u=minX;u<=maxX;u++){
      const beta=((u-x0)*ey-(v-y0)*ex)/area;
      const gamma=(dx*(v-y0)-dy*(u-x0))/area;
      const alpha=1-beta-gamma;
      if(Math.min(alpha,beta,gamma)<-1e-7)continue;
      const pos=v*size+u;
      if(used[pos])continue;
      used[pos]=1;
      const x=Math.abs(p.x*alpha+q.x*beta+r.x*gamma);
      const y=p.y*alpha+q.y*beta+r.y*gamma;
      const z=p.z*alpha+q.z*beta+r.z*gamma;
      const s=(u+.5)*width/size-.5,t=(v+.5)*height/size-.5;
      const lower=Math.floor(s),row=Math.floor(t),at=(lower+row*width)*3;
      const tx=s-lower,ty=t-row;
      for(let j=0;j<3;j++){
        const m=at+j,n=m+width*3,src=decoded.data;
        col[j]=((1-tx)*src[m]+tx*src[m+3])*(1-ty)+((1-tx)*src[n]+tx*src[n+3])*ty;
      }
      tone(col,x,y,z,athletic);
      for(let j=0;j<3;j++)target[pos*3+j]=byte(col[j]);
    }
  }
  // 岛外填暖中性色，减小低 mip 级别的空白渗色。
  for(let step=1;step<=5;step++){
    for(let i=size+1;i<used.length-size-1;i++){
      if(used[i])continue;
      const j=used[i-1]&&used[i-1]<=step?i-1:used[i+1]&&used[i+1]<=step?i+1:
        used[i-size]&&used[i-size]<=step?i-size:used[i+size]&&used[i+size]<=step?i+size:0;
      if(!j)continue;
      used[i]=step+1;
      for(let k=0;k<3;k++)target[i*3+k]=target[j*3+k];
    }
  }
  for(let i=0;i<used.length;i++)if(!used[i]){
    target[3*i]=176;target[3*i+1]=123;target[3*i+2]=90;
  }
  return codec(target,{raw:{width:size,height:size,channels:3}})
    .webp({quality:94,effort:5,smartSubsample:true}).toBuffer();
}
