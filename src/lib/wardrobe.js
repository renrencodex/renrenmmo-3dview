import { assetRole, createPreset, displayName, SLOT_LABELS, STYLE_LABELS } from './assets.js';

export function itemName(item) {
  return item?.label || item?.names?.[0]?.replace(/（.*?）/g,'') || (item?.variant && STYLE_LABELS[item.style] + ' · ' + item.variant)
    || displayName(item?.name || item?.path?.split('/').at(-1) || '');
}
export function supports(config, id, animation) {
  return config.animationLibrary?.clips.includes(animation) || config.humanLibrary?.some(c => c.name === animation) ||
    (config.axeLibrary?.rigs[id] && config.axeLibrary.clips.some(c => c.name === animation)) ||
    (config.staffLibrary?.rigs[id] && config.staffLibrary.actions.some(c => c.name === animation));
}
export function newLook(config, body = config.characters[0], style = 'Knight') {
  const idle = config.humanLibrary?.find(c => c.game === 'Idle_Loop');
  return { id: body.id, selection:createPreset(config, body.gender, style), animation:idle?.name || 'Idle_Loop',
    staffPath:'', axePath:'', loop:null, opponent:true, effects:true, stump:true };
}

// 只从当前索引恢复路径。跨性别按套系、部位和款式配对，少年发型必须用对应版本。
export function fitBody(config, look, body) {
  const previous = look.selection || {};
  const removed = [];
  const parts = config.parts.filter(item => item.gender === body.gender);
  function part(path, slot) {
    if (!path) return '';
    const old = config.parts.find(item => item.path === path && item.slot === slot);
    const compatible = old && parts.filter(item => item.style === old.style && item.slot === slot);
    const next = compatible?.find(item => item.variant.replace('Pauldrons','Pauldron') === old.variant.replace('Pauldrons','Pauldron'))
      || (slot !== 'Acc' && compatible?.[0]);
    if (!next) removed.push(SLOT_LABELS[slot]);
    return next?.path || '';
  }
  const slots = {};
  for (const slot of Object.keys(SLOT_LABELS)) if (slot !== 'Acc' && previous.slots?.[slot]) {
    const path = part(previous.slots[slot], slot);
    if (path) slots[slot] = path;
  }
  const accessories = Array.isArray(previous.accessories)
    ? [...new Set(previous.accessories.map(path => part(path,'Acc')).filter(Boolean))] : [];
  const oldHair = config.hair.find(item => item.path === previous.hair);
  const hair = oldHair && config.hair.find(item => item.gender === body.gender && item.teen === body.teen &&
    item.name.replace(/_Teen$/,'') === oldHair.name.replace(/_Teen$/,''))?.path;
  if (previous.hair && !hair) removed.push('发型');
  const hands = {};
  for (const key of ['rightHand','leftHand']) {
    hands[key] = config.handItems.find(item => item.path === previous[key] && !item.bowTier && !item.dedicated && item.shield === (key === 'leftHand'))?.path || '';
    if (!hands[key] && previous[key]) removed.push('手持物');
  }
  const animation = supports(config,body.id,look.animation) ? look.animation : 'Idle_Loop';
  if (animation !== look.animation) removed.push('动作');
  const selection = { slots, accessories, hair:hair || '', ...hands, style:Object.hasOwn(STYLE_LABELS,previous.style) ? previous.style : '' };
  const result = { ...newLook(config,body), selection, animation, loop: animation === look.animation && typeof look.loop === 'boolean' ? look.loop : null };
  for (const key of ['effects','stump','opponent']) if (typeof look[key] === 'boolean') result[key] = look[key];
  for (const key of ['axe','staff']) {
    result[key + 'Path'] = config[key + 'Library']?.variants.find(v => v.path === look[key + 'Path'])?.path || '';
  }
  return { look:{ ...result, id:body.id }, removed:[...new Set(removed)] };
}

export function equip(config, look, path) {
  const role = assetRole({ path },config);
  if (!role) return look;
  const { value, type } = role;
  if (value.bowTier) return look;
  if (value.dedicated) return { ...look, axePath:path, animation:'Axe_2H_Idle', loop:null };
  const current = config.characters.find(c => c.id === look.id);
  let target = current;
  if (type === 'character') target = value;
  else if (value.gender) {
    // 服装按性别共用，发型另分少年与成人。优先沿用当前骨架和同系列体型。
    const teen = type === 'hair' ? value.teen : current.teen;
    const matches = config.characters.filter(c => c.gender === value.gender && c.teen === teen);
    const sameBuild = current.id.replace(/_[^_]+$/, '_' + value.gender);
    target = matches.find(c => c.id === sameBuild) || matches[0];
    if (!target) return look;
  }
  const result = current !== target ? fitBody(config,look,target).look : look;
  const selection = { ...result.selection };
  if (type === 'outfit') {
    const { style, slots, accessories } = createPreset(config,value.gender,value.style,value.variant);
    Object.assign(selection,{ style, slots, accessories });
  }
  if (type === 'hair') selection.hair = path;
  if (type === 'part') {
    if (value.slot === 'Acc') selection.accessories = [...new Set([...selection.accessories,path])];
    else selection.slots = { ...selection.slots, [value.slot]:path };
    selection.style = '';
  }
  if (type === 'hand' || type === 'shield') {
    selection[type === 'shield' ? 'leftHand' : 'rightHand'] = path;
    if (value.itemId && config.equipment?.items.find(i => i.id === value.itemId)?.kind === 'pistol')
      return { ...result, selection, animation:'Pistol_Idle_Loop', loop:null };
    if (/^(Staff|Axe|Pistol)_/.test(result.animation)) return { ...result, selection, animation:'Idle_Loop', loop:null };
  }
  return { ...result, selection };
}

export function actionList(config, id) {
  const { animationLibrary, axeLibrary, staffLibrary } = config;
  return [
    ...(staffLibrary?.rigs[id] ? staffLibrary.actions.map(clip => ({ ...clip, group:'法师' })) : []),
    ...(axeLibrary?.rigs[id] ? axeLibrary.clips.map(clip => ({ ...clip, group: clip.name.includes('_1H_') ? '单手' : '双手' })) : []),
    ...(config.humanLibrary || []).map(clip => ({ ...clip, group:'人物动作' })),
    ...(animationLibrary?.clips || []).map(name => ({ name, label:animationLibrary.labels?.[name] || displayName(name),
      duration: animationLibrary.durations?.[name], loop:name.endsWith('_Loop'),
      group: /walk|sprint|jog|jump|run|roll|swim|crawl|strafe|climb|crouch|turn|dodge/i.test(name) ? '移动'
        : /attack|punch|kick|hit|sword|shoot|block|spell|gun|death/i.test(name) ? '战斗' : '日常' })),
  ];
}

// 选跑姿时给出匹配的演示武器，随后仍可手动切换道具对照握点。
export function runProp(config, name, selected) {
  const type = name?.split('_1H_Run');
  if (type?.length !== 2) return selected;
  const match = { Blade:'Claymore', Hammer:'Hammer', Axe:'Axe_Double' }[type[0]];
  if (!match || selected?.includes(match)) return selected;
  return config.axeLibrary?.variants.find(v => v.path.includes(match))?.path || selected;
}

export function currentMotion(config, look) {
  const { id, animation, selection } = look;
  const axeLibrary = config.axeLibrary?.rigs[id] ? config.axeLibrary : null;
  const staffLibrary = config.staffLibrary?.rigs[id] ? config.staffLibrary : null;
  const human = config.humanLibrary?.find(c => c.name === animation);
  const spell = staffLibrary?.actions.find(item => item.name === animation);
  const clip = spell || axeLibrary?.clips.find(item => item.name === animation);
  const kind = spell ? 'staff' : clip ? 'axe' : null;
  const library = spell ? staffLibrary : axeLibrary;
  const path = spell ? look.staffPath : look.axePath || selection.rightHand;
  return {
    ...look, human, axeLibrary, staffLibrary, library, clip, kind, rig:library?.rigs[id],
    variant:library?.variants.find(item => item.path === path) || library?.variants[0],
    loop:look.loop ?? human?.loop ?? (clip ? !!clip.loop : animation.endsWith('_Loop')),
    opponentPath:config.animationLibrary?.clips.includes('Hit_Chest') && config.animationLibrary.clips.includes('Idle_Loop')
      && config.outfits.find(o => o.gender === 'Male' && o.style === 'Knight' && o.variant === 'Cloth')?.path,
  };
}

export function characterStageProps(config,look,motion,playback,gameView) {
  const character = config.characters.find(c => c.id === look.id);
  const { style, slots } = look.selection;
  const variant = style === 'Knight' && slots.Body?.includes('Body_Cloth') ? 'Cloth' : '';
  const poster = config.outfits.find(item => item.gender === character.gender &&
    item.style === style && item.variant === variant)?.thumbnail || character.thumbnail;
  return {
    mode:'character', gameView, character, poster, lite:config.litePreview, equipment:config.equipment,
    handItems:config.handItems, selection:look.selection, animationLibrary:motion.human || config.animationLibrary,
    materialMaps:config.materialMaps, groundPreview:config.groundPreview,
    motion:{ ...motion, replay:playback.replayId, finish:playback.finishId },
    playback:{ ...playback, animation:look.animation, finish:motion.clip?.hold ? playback.release : null },
  };
}
