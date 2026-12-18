// 只读基础库的分类路径是来源标识。矿石、各阶切面和符文共用此表做预览及游戏重建。
const props = '装备/冒险物品/';
const log = '道具/工具/Anvil_Log.glb';
const specs = [
  { id:'wood_log', source:log, tint:0x99582c, wood:'log' },
  { id:'firewood', source:log, tint:0xc1793b, wood:'bundle' },
  { id:'logging_axe', source:'道具/工具/Axe_Bronze.glb', tint:0xac7749, tool:true },
  { id:'iron_ore', source:props+'Mineral.glb', tint:0xe59a4a },
  { id:'forge_ingot', source:props+'Gold_Ingots.glb', tint:0x9caebc },
  { id:'raw_gem', source:props+'Crystal5.glb', tint:0xf3c879 },
  { id:'pickaxe_bronze', source:'道具/工具/Pickaxe_Bronze.glb', tint:0xcf8047, tool:true },
  { id:'pickaxe_steel', source:'道具/工具/Pickaxe_Steel.glb', tint:0xbad9e7, tool:true },
];
for (const [color,tint] of Object.entries({red:0xfa4148,green:0x36e09c,blue:0x419afa})) {
  for (const tier of [1,2,3]) specs.push({ id:'gem_'+color+'_'+tier, tint,
    source:props+'Crystal'+[0,3,1,2][tier]+'.glb' });
}
for (const [kind,tint] of Object.entries({critRate:0xffdf79,critDamage:0xfd7d37,lifesteal:0xff3759,
    thorns:0x52ffb0,threat:0xbf90ff})) {
  for (const tier of [1,2]) specs.push({id:'rune_'+kind+'_'+tier, source:'道具/书卷与药剂/Runes.glb', tint, rune:tier});
}
export const mining = specs.map(spec => ({...spec, output:(spec.tool?'':'item_')+spec.id+'.glb'}));

/** 从木砧保留两端和长侧面，排除铁砧、铁箍和工具。保留原三角面的法线与 UV。
 * 柴堆的三个切面朝向不同，直接烘入顶点，图标与游戏复用相同网格。 */
function timber(doc, bundle) {
  const mesh = doc.getRoot().listMeshes()[0];
  const parts = mesh.listPrimitives();
  if (parts.length!==3) throw Error('木砧原件的分组发生变化');
  const pieces = bundle ? [
    [-.172,0,-.084,1,1.22], [.172,.044,-.084,-1,1.17], [0,.008,.102,1,1.32],
  ] : [[0,0,0,0,1.54]];
  for (const part of parts) {
    const material=part.getMaterial().getName();
    if (material==='MI_Trim_Metal') { mesh.removePrimitive(part); continue; }
    const cap=material==='MI_Trim_Furniture';
    const xyz=part.getAttribute('POSITION'), source=part.getIndices().getArray();
    const keep=[];
    for (let i=0;i<source.length;i+=3) {
      const tri=Array.from(source.slice(i,i+3));
      const heights=tri.map(index=>xyz.getElement(index,[])[1]);
      if (cap || Math.max(...heights)-Math.min(...heights)>.6) keep.push(...tri);
    }
    if (keep.length!==(cap ? 276 : 144)) throw Error('木墩切面或树皮有变化');
    const indices=[], used=[...new Set(keep)], map=new Map(used.map((id,i)=>[id,i]));
    const streams=part.listSemantics().map(key=>({key,accessor:part.getAttribute(key),data:[]}));
    for (const [offset,[dx,dy,dz,flat,long]] of pieces.entries()) {
      for (const index of used) {
        const [x]=xyz.getElement(index,[]);
        const sx=bundle ? (flat*x<0 ? .14 : .41) : .57;
        const sz=bundle ? .31 : .57;
        for (const {key,accessor,data} of streams) {
          const raw=accessor.getElement(index,[]);
          if (key==='POSITION') data.push(dx+raw[0]*sx,dy+raw[1]*long,dz+raw[2]*sz);
          else if (key==='NORMAL') {
            const n=[raw[0]/sx,raw[1]/long,raw[2]/sz], size=Math.hypot(...n);
            data.push(...n.map(v=>v/size));
          } else data.push(...raw);
        }
      }
      indices.push(...keep.map(i=>offset*used.length+map.get(i)));
    }
    part.setIndices(part.getIndices().clone().setArray(Uint16Array.from(indices)));
    for (const {key,accessor,data} of streams)
      part.setAttribute(key,accessor.clone().setArray(Float32Array.from(data)));
  }
}

export function prepareResource(doc, spec) {
  if (spec.wood) timber(doc,spec.wood==='bundle');
  if (spec.id==='logging_axe') {
    // 斧刃与镐刃统一指向工具局部正 X，双手握柄仍沿 Y。
    const node=doc.getRoot().listScenes()[0].listChildren()[0];
    node.setRotation([-Math.SQRT1_2,Math.SQRT1_2,0,0]);
    node.setScale(node.getScale().map(s=>s*1.5));
  }
}
