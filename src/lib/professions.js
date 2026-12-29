import { BOW_SHOTS } from './professionPose.ts';
import { CLIP_IDLE, CLIP_IDLE_VARIANTS } from './armorMotion.ts';

export const professions = { bow: '游侠', shield: '骑士', mail: '战士', staff: '法师' };
export const bowNames = ['白蜡短弓', '绿荫猎弓', '风语长弓', '暮影猎弓', '苍鹰之翼', '龙牙战弓', '裂隙追风弓'];
export const skills = {
  bow: { attack:'站立射击', powerShot:'强力射击', multiShot:'多重射击', flurry:'疾风连射', arrowRain:'箭雨', backstep:'后跃' },
  shield: { shieldBash: '盾击', taunt: '群体嘲讽', bastion: '神圣壁垒' },
};
export const sounds = {
  bow: ['bowString'], shield: ['shield', 'taunt', 'guard', 'block', 'shieldBreak'],
  mail: ['slash', 'heavy', 'battleFury', 'slam'], staff: ['spellCast', 'fireCast', 'iceCast', 'channel', 'burst'],
};
export function professionUrl(kind, extra = {}) {
  return '?' + new URLSearchParams({ view: 'professions', kind, ...extra });
}

export const classIds = { mail:'adventurer', shield:'knight', staff:'mage', bow:'archer' };
export const slots = { mainHand:'主手', offHand:'副手', head:'头部', shoulders:'肩部', chest:'胸部', hands:'手部', belt:'腰带', legs:'腿部', feet:'足部' };
export const qualities = { common:'普通', fine:'精良', rare:'稀有', legendary:'传说' };
export const skillSeconds = { arrowRain:.85, backstep:.4, shieldBash:.52, taunt:.63, bastion:1.15 };
const runningShots = [
  ['runShot','前跑射击','Jog_Fwd_Loop'], ['backShot','后退射击','Jog_Bwd_Loop'],
  ['leftShot','左移射击','Jog_Left_Loop'], ['rightShot','右移射击','Jog_Right_Loop'],
];

export function professionActions(config, body, gear) {
  const main = gear.mainHand?.kind;
  const staff = main === 'staff', warrior = gear.mainHand?.motion && !staff;
  const library = staff ? config.staffLibrary : warrior ? config.axeLibrary : null;
  const rig = library?.rigs[body.id];
  if (rig) return (staff ? library.actions : library.clips).filter(clip =>
    !clip.name.includes('_1H_Run') || clip.name.startsWith(({blade:'Blade', hammer:'Hammer'})[main] || 'Axe')
  ).map(clip => ({
    id:clip.name, label:staff ? clip.label : clip.label.replace('持斧','持械'),
    sequence:clip.sequence || [clip.name], rig,
  }));
  const base = main === 'pistol' ? {
    Pistol_Idle_Loop:'持枪待机', Pistol_Aim_Neutral:'平视瞄准', Pistol_Aim_Up:'向上瞄准',
    Pistol_Aim_Down:'向下瞄准', Pistol_Shoot:'射击', Pistol_Reload:'装填',
  } : main === 'bow' ? { Idle_Loop:'持弓待机', Jog_Fwd_Loop:'持弓跑动' }
    : main && !staff ? { Sword_Idle:gear.offHand ? '剑盾待机' : '持械待机', Sword_Attack:'挥击' } : { Idle_Loop:'待机' };
  const poses = main === 'bow' ? skills.bow : gear.offHand ? skills.shield : {};
  const movement = main === 'bow' ? {} : { Jog_Fwd_Loop:gear.offHand ? '持盾移动' : '跑步' };
  const actions = Object.entries({ ...base, ...movement, ...poses, Jog_Left_Loop:'向左横移', Jog_Right_Loop:'向右横移' })
    .map(([id,label]) => ({ id, label, sequence:[poses[id] ? 'Idle_Loop' : id], pose:poses[id] && id }));
  if (main === 'bow') {
    for (const [id,label,clip] of runningShots) actions.push({ id, label, sequence:[clip], pose:'attack' });
    for (const action of actions) action.shot = BOW_SHOTS[action.pose];
  }
  // 保留旧链接的动作 ID，普通前跑与游戏一样使用新步态。旧扩展包仍可加载。
  if (body.clips.includes('Jog_Free_Loop')) for (const action of actions) {
    if (action.sequence[0] === 'Jog_Fwd_Loop') action.sequence = ['Jog_Free_Loop'];
  }
  if (body.fit && main !== 'pistol' && body.clips.includes(CLIP_IDLE)) {
    const labels = { Idle_LookAround_Loop:'背包环顾', Idle_Tired_Loop:'背包低头' };
    for (const id of CLIP_IDLE_VARIANTS) actions.push({ id, label:labels[id], sequence:[id], bagIdle:true });
  }
  return actions.filter(action => body.clips.includes(action.sequence[0]));
}

export function professionLook(config, kind, state = {}) {
  const { equipment } = config;
  const role = equipment.classes.find(c => c.id === classIds[kind]);
  const items = equipment.items.filter(i => i.classes.includes(role.id));
  const body = equipment.bodies.find(b => b.id === state.body) ||
    equipment.bodies.find(b => b.type === 'regular' && b.sex === (state.sex === 'female' ? 'female' : 'male'));
  const defaults = { ...role.series[0].items };
  for (const id of role.start) defaults[items.find(i => i.id === id).slot] = id;
  if (kind === 'bow' && /^[1-7]$/.test(state.tier)) defaults.mainHand = 'bow_' + state.tier;
  if (kind === 'mail' && state.prop) {
    const variant = config.axeLibrary?.variants.find(v => v.path === state.prop);
    if (variant && !variant.path.includes('Pickaxe')) defaults.mainHand = variant.path.includes('Hammer') ? 'hammer_2' :
      variant.path.includes('Claymore') ? 'blade_4' : 'axe_3';
  }
  const gear = {}, ids = {};
  for (const slot of Object.keys(slots)) {
    if (!items.some(i => i.slot === slot)) continue;
    const id = state.gear?.[slot];
    const selected = id === '' ? null : items.find(i => i.id === id && i.slot === slot) || items.find(i => i.id === defaults[slot]);
    ids[slot] = selected?.id || '';
    if (selected) gear[slot] = selected;
  }
  if (gear.mainHand?.twoHanded) delete gear.offHand;
  const actions = professionActions(config,body,gear);
  if (config.miningPreview && body.clips.includes('Idle_Loop')) {
    for (const [id,label] of [['pickaxe_bronze','青铜镐采矿'],['pickaxe_steel','钢镐采矿']])
      actions.push({ id, label, sequence:['Idle_Loop'], tool:id+'.glb' });
  }
  if (config.forestPreview && body.clips.includes('Idle_Loop')) {
    actions.push({id:'logging_axe',label:'挥斧伐木',sequence:['Idle_Loop'],tool:'logging_axe.glb'});
    actions.push({id:'split_wood',label:'木墩劈柴',sequence:['Idle_Loop'],tool:'logging_axe.glb'});
  }
  const action = actions.find(a => a.id === state.skill) || actions[0];
  const slot = Object.hasOwn(ids,state.slot) ? state.slot : 'mainHand';
  return { role, body, gear, ids, items, actions, action, slot };
}

export function professionState(saved, query) {
  const requested = query.get('kind') || saved.kind;
  const kind = Object.hasOwn(classIds,requested) ? requested : 'mail';
  const state = { ...saved, kind };
  const fields = ['sex','body','tier','prop','skill',...Object.keys(slots)];
  if (fields.some(key => query.has(key))) {
    const value = key => query.get(key);
    state[kind] = { body:value('body'), sex:value('sex'), tier:value('tier'), prop:value('prop'), skill:value('skill'),
      gear:Object.fromEntries(Object.keys(slots).filter(key => query.has(key)).map(key => [key,value(key)])) };
  }
  return state;
}
