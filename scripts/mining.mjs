// 只读基础库的分类路径是来源标识。矿石、各阶切面和符文共用此表做预览及游戏重建。
const props = '装备/冒险物品/';
const specs = [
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
