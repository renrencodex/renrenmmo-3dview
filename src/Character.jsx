import { useEffect, useState } from 'react';
import { Check, Search, X } from './icons.jsx';
import { professionUrl } from './lib/professions.js';
import { SLOT_LABELS, STYLE_LABELS } from './lib/assets.js';
import { actionList, currentMotion, equip, fitBody, itemName, newLook, runProp } from './lib/wardrobe.js';
import { parameters, recent, shareUrl, useKey, useMemory, useScroll } from './lib/workspace.js';
import { usePlayback } from './usePlayback.js';
import { Copy, Studio, Thumb } from './Studio.jsx';
import ViewerStage from './ViewerStage.jsx';

const tabs = ['人物','服装','装备','动作'];
const favorites = ['Human_Idle_A','Human_Jog','Human_Mining','Human_Chop_Tree','Human_Chop_Wood','Idle_Loop','Walk_Loop','Jog_Fwd_Loop','Sprint_Loop','Sword_Attack','Dance_Loop','Staff_Run','Staff_Fireball','Axe_2H_Combo'];
const workSkills = { Human_Mining:'pickaxe_steel', Human_Chop_Tree:'logging_axe', Human_Chop_Wood:'split_wood' };
const blank = { style:'', slots:{}, accessories:[], hair:'', rightHand:'', leftHand:'' };

function initial(config, saved) {
  const query = parameters();
  const fresh = newLook(config);
  const name = query.get('motion');
  const requested = config.characters.find(c => c.id === query.get('body')) || config.characters[0];
  const base = name ? newLook(config, requested, name.startsWith('Staff_') ? 'Wizard' : 'Knight') : saved.look || fresh;
  if (name?.startsWith('Staff_')) base.selection.hair = config.hair.find(h => h.name === 'Hair_SlickBack')?.path || '';
  let look = base;
  try { if (query.has('look')) look = JSON.parse(query.get('look')) || base; } catch { /* 链接无效时使用默认搭配 */ }
  const body = config.characters.find(c => c.id === look.id) || config.characters[0];
  const staff = config.staffLibrary?.variants.find(v => v.id === query.get('staff'));
  const clean = fitBody(config, { ...look, animation:name || look.animation,
    axePath:look.axePath || runProp(config,name),
    staffPath:staff?.path || look.staffPath, loop:query.has('loop') ? query.get('loop') === '1' : look.loop }, body).look;
  const applied = query.get('equip') ? equip(config,clean,query.get('equip')) : clean;
  return { look:applied, past:applied === clean ? [] : [clean], future:[] };
}

export function MotionOptions({ motion, change }) {
  const staff = motion.kind === 'staff';
  return <div className="motion-options">
    <label>{staff ? '法杖' : '持物'}
      <select aria-label={staff ? '法杖' : '持物'} value={motion.variant.path}
        onChange={e => change({ [staff ? 'staffPath' : 'axePath']:e.target.value })}>
        {motion.library.variants.map(item => <option key={item.path} value={item.path}>{item.label}</option>)}
      </select>
    </label>
    <div className="checks">
      {!!motion.clip.contact && <label><input type="checkbox" checked={motion.stump}
        onChange={e => change({ stump:e.target.checked })}/>木桩</label>}
      {(staff || motion.clip.impactFrames) && <label><input type="checkbox" checked={motion.effects}
        onChange={e => change({ effects:e.target.checked })}/>特效</label>}
      {(motion.clip.target || motion.clip.impactFrames) && motion.opponentPath && <label>
        <input type="checkbox" checked={motion.opponent} onChange={e => change({ opponent:e.target.checked })}/>目标</label>}
    </div>
  </div>;
}

export function CharacterStage({ config, look, motion, playback, gameView, cameraKey }) {
  const character = config.characters.find(c => c.id === look.id);
  return <ViewerStage mode="character" {...{ gameView, character, cameraKey }}
    equipment={config.equipment} handItems={config.handItems} selection={look.selection} animationLibrary={motion.human || config.animationLibrary} materialMaps={config.materialMaps}
    groundPreview={config.groundPreview} motion={{ ...motion, replay:playback.replayId, finish:playback.finishId }}
    playback={{ ...playback, animation:look.animation, finish:motion.clip?.hold ? playback.release : null }}/>;
}

export default function Character({ config, reload, busy }) {
  const query = parameters();
  const [{ look, past, future }, set] = useMemory('wardrobe', saved => initial(config,saved));
  const [tab, choose] = useMemory('tab', saved => query.has('motion') ? '动作' : tabs.includes(saved) ? saved : '人物');
  const [slot, setSlot] = useMemory('slot','套装');
  const [hand, setHand] = useMemory('hand','右手');
  const [group, setGroup] = useMemory('group', saved => query.get('motion')?.startsWith('Human_') ? '人物动作' : query.has('motion') ? '全部' : typeof saved === 'string' ? saved : '常用');
  const [history, setHistory] = useMemory('actions', []);
  const [search, setSearch] = useMemory('character.search', saved => query.has('motion') || typeof saved !== 'string' ? '' : saved);
  const [notice, notify] = useState(null);
  const [game, setGame] = useMemory('game', saved => query.has('game') ? query.get('game') === '1' : saved === true);
  const gameView = game && config.gamePreview;
  const { id, selection, animation } = look;
  const character = config.characters.find(c => c.id === id);
  const motion = currentMotion(config,look);
  const all = actionList(config,id);
  const selected = all.find(a => a.name === animation);
  const playback = usePlayback('character',motion.loop,loop => change({ loop }));
  useScroll('choices', [tab,slot,hand,group,search].join('.'));
  useEffect(() => {
    const bow = config.handItems.find(item => item.path === query.get('equip') && item.bowTier);
    if (bow) location.replace(professionUrl('bow',{ tier:bow.bowTier, body:id }));
    else if (query.size) window.history.replaceState(null,'',location.pathname);
  }, []);
  function change(patch, undoable = false) {
    const updated = { ...look, ...patch };
    set({ look:updated, past:undoable ? [...past,look].slice(-20) : past, future:undoable ? [] : future });
  }
  function undo() {
    if (past.length) set({ look:past.at(-1), past:past.slice(0,-1), future:[look, ...future] });
  }
  function redo() {
    if (future.length) set({ look:future[0], past:[...past,look], future:future.slice(1) });
  }
  function open(name) { choose(name); setSearch(''); }
  useKey((key,e) => {
    if (!(e.ctrlKey || e.metaKey) || key !== 'z') return false;
    e.shiftKey ? redo() : undo();
    return true;
  });
  const match = item => search.trim().toLowerCase().split(/\s+/).every(term =>
    [item.label, item.name, item.group, item.pack, ...(item.names || []), ...(item.keys || [])].join(' ').toLowerCase().includes(term));
  const filtered = all.filter(a => match(a) && (group === '全部' || (group === '常用' ? favorites.includes(a.name)
    : group === '最近' ? history.includes(a.name) : a.group === group)));
  if (group === '最近') filtered.sort((a,b) => history.indexOf(a.name) - history.indexOf(b.name));
  function play(name) {
    change({ animation:name, axePath:runProp(config,name,look.axePath), loop:null });
    setHistory(recent(history,name));
    playback.replay();
  }
  playback.label = selected?.label || animation;
  playback.next = delta => {
    const list = tab === '动作' && filtered.some(a => a.name === animation) ? filtered : all;
    if (list.length) play(list[(list.findIndex(a => a.name === animation)+list.length+delta)%list.length].name);
  };
  function updateSelection(patch) { change({ selection:{ ...selection,...patch } }, true); }
  function wear(item) {
    if (item.bowTier) {
      location.assign(professionUrl('bow', { tier:item.bowTier, body:id }));
      return;
    }
    if (item.id && item.full) {
      if (item.id === id) return;
      const result = fitBody(config,look,item);
      change(result.look,true);
      if (result.removed.length) notify({ text:'已移除不兼容的' + result.removed.join('、') + '，可撤销' });
    } else if (motion.staffLibrary?.variants.includes(item) || motion.axeLibrary?.variants.includes(item)) {
      const staff = motion.staffLibrary?.variants.includes(item);
      const same = motion.kind === (staff ? 'staff' : 'axe');
      change({ [staff ? 'staffPath' : 'axePath']:item.path, ...(same ? {} : {
        animation:staff ? 'Staff_Idle' : 'Axe_2H_Idle', loop:null }) }, true);
      if (!same) playback.replay();
    } else if (selection.accessories.includes(item.path)) remove('Acc',item.path);
    else change(equip(config,look,item.path),true);
  }
  function remove(key,path) {
    if (key === 'Acc') updateSelection({ accessories:selection.accessories.filter(p => p !== path) });
    else if (key in SLOT_LABELS) updateSelection({ slots:{ ...selection.slots,[key]:'' }, style:'' });
    else updateSelection({ [key]:'' });
  }
  const worn = [['hair',selection.hair],...Object.entries(selection.slots),...selection.accessories.map(p => ['Acc',p]),
    ['rightHand',selection.rightHand], ['leftHand',selection.leftHand]].filter(([,path]) => path);
  const items = [...config.parts,...config.hair,...config.handItems];
  const female = item => item.gender === character.gender;
  const outfits = config.outfits.filter(female).map(item => ({ ...item, label:STYLE_LABELS[item.style] + (item.variant ? ' · 布甲' : '') }));
  const hands = hand === '法杖' ? motion.staffLibrary?.variants : hand === '持斧' ? motion.axeLibrary?.variants.filter(v => !/\/Pickaxe_/.test(v.path)) :
    config.handItems.filter(item => !item.dedicated && item.shield === (hand === '左手'));
  const grid = choices => <div className="choices-grid">
    {choices.map(item => {
      const path = item.full || item.path;
      const name = itemName(item);
      const active = item.full ? id === item.id : worn.some(([,p]) => p === path)
        || (motion.kind && motion.variant.path === path) || (item.style && !item.slot &&
          selection.style === item.style && (selection.slots.Body?.includes('Body_Cloth') || false) === !!item.variant);
      return <div className="pick" key={path}>
        <button className={item.full ? 'character-choice' : ''} title={name + ' · ' + path}
          aria-pressed={!!active} onClick={() => wear(item)}>
          <Thumb item={item.thumbnail ? item : items.find(i => i.path === path) || item}/>
          <span>{name}{item.bowTier ? ' · 游侠 ↗' : ''}</span>{active && <Check size={13}/>}
        </button>
        {!path.startsWith('@') && <a className="standalone" aria-label={'单独预览' + name} title="单独预览"
          href={'?view=assets&path=' + encodeURIComponent(path)}>↗</a>}
      </div>;
    })}
    {!choices.length && <p>没有匹配的素材</p>}
  </div>;
  const searchBox = <label className="search"><Search size={15}/><input type="search" value={search}
    placeholder={tab === '装备' ? '搜索装备或物品 ID' : '搜索动作名称或 ID'} onChange={e => {
      setSearch(e.target.value);
      if (tab === '动作' && e.target.value) setGroup('全部');
    }}/></label>;
  const left = <>
    <div className="panel-tabs">{tabs.map(name => <button key={name} aria-pressed={tab === name} onClick={() => open(name)}>{name}</button>)}</div>
    {['装备','动作'].includes(tab) && <div className="filter-search">{searchBox}</div>}
    <div className="panel-scroll" data-scroll="choices">
      {tab === '人物' && <>
        <h3>人物体型</h3>{grid(config.characters)}
        <h3>发型与胡须<button onClick={() => updateSelection({ hair:'' })}>移除</button></h3>
        {grid(config.hair.filter(item => female(item) && item.teen === character.teen))}
      </>}
      {tab === '服装' && <>
        <div className="chips">{['套装',...Object.keys(SLOT_LABELS)].map(key =>
          <button key={key} aria-pressed={slot === key} onClick={() => setSlot(key)}>{SLOT_LABELS[key] || key}</button>)}</div>
        <h3>{slot === '套装' ? '一键换装' : slot === 'Acc' ? '配饰可叠加' : SLOT_LABELS[slot]}</h3>
        {grid(slot === '套装' ? outfits : config.parts.filter(item => female(item) && item.slot === slot))}
      </>}
      {tab === '装备' && <>
        <div className="chips">{['右手','左手',...(motion.staffLibrary ? ['法杖'] : []),...(motion.axeLibrary ? ['持斧'] : [])].map(name =>
          <button key={name} aria-pressed={hand === name} onClick={() => { setHand(name); setSearch(''); }}>{name}</button>)}</div>
        {grid((hands || []).filter(match))}
      </>}
      {tab === '动作' && <>
        <div className="chips">{['全部','常用','最近',...new Set(all.map(a => a.group))].map(name =>
          <button key={name} aria-pressed={group === name} onClick={() => setGroup(name)}>{name === '人物动作' ? name+' '+config.humanLibrary.length : name}</button>)}
          <a href="?view=professions&kind=bow">游侠 ↗</a><a href="?view=professions&kind=shield">骑士 ↗</a>
        </div>
        <div className="action-list">{filtered.map(a => <button key={a.name} onClick={() => play(a.name)} aria-pressed={a.name === animation}>
          <strong>{a.label}</strong><small>{a.loop ? '循环' : '单次'} · {a.duration?.toFixed(2)} s</small>
          <code>{a.name}</code>
        </button>)}{!filtered.length && <p>暂无动作，试试其他分类。</p>}</div>
      </>}
    </div>
  </>;
  const work = workSkills[animation];
  const right = <>
    <div className="panel-title"><strong>当前搭配</strong>
      <button disabled={!past.length} onClick={undo}>撤销</button><button disabled={!future.length} onClick={redo}>重做</button></div>
    <div className="panel-scroll">
      {work && config.equipment && (work === 'pickaxe_steel' ? config.miningPreview : config.forestPreview) &&
        <section className="special">
          <h3>{selected.label}</h3>
          <p>这里播放原始动作。游戏会按工具大小和目标位置调整双手。</p>
          <a href={professionUrl('mail',{ body:id, skill:work })}>查看游戏中的持工具动作 ↗</a>
        </section>}
      {motion.clip && <section className="special">
        <h3>{motion.clip.label}<button onClick={() => play('Idle_Loop')}>恢复原装备</button></h3>
        <MotionOptions motion={motion} change={patch => change(patch,true)}/>
        <p>专用动作暂时替换双手装备。</p>
      </section>}
      {worn.map(([key,path]) => {
        const item = items.find(i => i.path === path);
        const label = SLOT_LABELS[key] || { hair:'发型', rightHand:'右手', leftHand:'左手' }[key];
        return <div className="worn" key={path}>
          <button onClick={() => {
            window.dispatchEvent(new Event('atlas-edit'));
            if (SLOT_LABELS[key]) { setSlot(key); open('服装'); }
            else if (key === 'hair') open('人物');
            else { setHand(label); open('装备'); }
          }} title={'更换' + label}><Thumb item={item}/><span><small>{label}</small>{itemName(item)}</span></button>
          <button aria-label={'移除' + itemName(item)} title="移除" onClick={() => remove(key,path)}><X size={15}/></button>
        </div>;
      })}
      {!worn.length && <p>尚未穿戴装备</p>}
      <div className="actions">
        <button onClick={() => change({ selection:blank, animation:'Idle_Loop', loop:null },true)}>清空搭配</button>
        <button onClick={() => change(newLook(config,character),true)}>重置搭配</button>
      </div>
      <Copy text={animation}>复制动作 ID</Copy>
    </div>
  </>;
  return <Studio {...{ left, right, reload, busy, notice }} title={character.label} subtitle={STYLE_LABELS[selection.style] || '自选搭配'}
    onSearch={() => { if (!['动作','装备'].includes(tab)) open('动作'); }}
    leftTitle="搭配" rightTitle="已穿戴" link={shareUrl({ look:JSON.stringify(look), game:Number(gameView) })}
    tools={config.gamePreview && <button aria-pressed={gameView} onClick={() => setGame(!gameView)}>{gameView ? '游戏效果' : '原始素材'}</button>}>
    <CharacterStage {...{ config, look, motion, playback, gameView }}/>
  </Studio>;
}
