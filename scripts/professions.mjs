// 仅返回制作参数。网格、贴图与服装骨骼从只读素材库导入，由游戏离线打包器压缩。
import { getMaterialRoot } from '../server/material-paths.js';
export const root = getMaterialRoot();
export const bows = [
  ['冒险物品/Bow_Wooden', 1.15, [1,.85,.72]],
  ['中世纪装备/Bow_Wooden', 1.24, [.76,.98,.93]],
  ['中世纪装备/Bow_Wooden2', 1.32, [.85,1.12,.83]],
  ['冒险物品/Bow_Golden', 1.36, [1,.86,.68]],
  ['中世纪装备/Bow_Evil', 1.39, [.82,.83,1.24]],
  ['中世纪装备/Bow_Wooden2', 1.44, [.52,1.1,1.25]],
  ['中世纪装备/Bow_Golden', 1.5, [1.14,1,.83]],
];
// 背袋用同包束口皮袋改成长筒。羽尾稍稍错开，箭尖藏在筒内。
export const quiver = [
  ['Pouch', [.42,.37,1.06], [0,-.32,0], 0],
  ['Arrow', [.34,.34,-.49], [-.04,.13,-.035], .09],
  ['Arrow', [.34,.34,-.50], [.03,.11,-.03], -.08],
  ['Arrow_Golden', [.36,.36,-.51], [0,.14,0], 0],
  ['Arrow', [.34,.34,-.49], [-.035,.10,.037], .04],
  ['Arrow', [.34,.34,-.5], [.035,.12,.032], -.12],
];
export function mailParts(female) {
  const base = female ? '女' : '男';
  const name = female ? 'Female' : 'Male';
  const part = (id, type = 'Knight') =>
    `服装/部件/${base}/${type === 'Knight' ? '骑士' : '游侠'}/${name}_${type}_${id}.glb`;
  return {
    head: [part('Head_Hood','Ranger'), part('Acc_Scarf')],
    chest: [part('Body_Cloth')], belt: [part('Body_Cloth')], hands: [part('Arms')],
    legs: [part(female ? 'Legs' : 'Legs_Armor')], feet: [part(female ? 'Feet' : 'Feet_Armor')],
    shoulders: [part(female ? 'Acc_Pauldrons_Round' : 'Acc_Pauldron_Round')],
  };
}
// 两行交错的椭圆钢环，按相反斜向压接。输出切线空间法线、线性粗糙度与金属度。
// 仅写入骑士内衬的独立材质。领巾、护手、肩片和裸露皮肤沿用原始 PBR。
export function weave(size = 512) {
  const pixels = Array.from({length:3},()=>Buffer.alloc(size*size*3));
  const fract = x => x - Math.floor(x);
  function height(x,y) {
    const u=x/size*48, v=y/size*32;
    let h=0;
    for (const sign of [-1,1]) {
      const a=fract(u+sign*.25)-.5, b=fract(v+sign*.25)-.5;
      const d=Math.hypot((a+b*sign*.38)/.415,b/.32);
      h=Math.max(h, Math.sqrt(Math.max(0,1-((d-1)/.27)**2))*(.78+sign*a*.37));
    }
    return h;
  }
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const h=height(x,y), i=3*(y*size+x);
    const dx=height(x-.5,y)-height(x+.5,y), dy=height(x,y+.5)-height(x,y-.5);
    const k=127/Math.hypot(dx,dy,.63);
    pixels[0].set([49+115*h,55+119*h,64+126*h],i);
    pixels[1].set([128+k*dx,128+k*dy,128+k*.63],i);
    pixels[2].set([160+95*h,174-75*h,42+198*h],i);
  }
  return pixels;
}
