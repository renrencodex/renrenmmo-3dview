import { useEffect, useMemo, useState } from 'react';
import {
  Archive, Box, Check, ChevronLeft, ChevronRight,
  CircleHelp, File, FileCode2, FolderOpen, ImageIcon, Layers3,
  Menu, Package, RefreshCw, RotateCcw, Search, SlidersHorizontal, Sparkles, X,
} from './icons.jsx';
import ViewerStage from './ViewerStage.jsx';
import {
  assetRole, assetUrl, createPreset, displayName, formatSize,
  KIND_LABELS, PACK_LABELS, SLOT_LABELS, STYLE_LABELS,
} from './lib/assets.js';

const scopes = [
  { value: 'model', label: '模型' },
  { value: 'all', label: '全部' },
  { value: 'image', label: '贴图' },
  { value: 'source', label: '源文件' },
];
const slots = ['Body', 'Arms', 'Legs', 'Feet', 'Head'];
const styles = ['Knight', 'Ranger', 'Wizard', 'Noble', 'Peasant'];
const featuredActions = ['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Sword_Attack', 'Dance_Loop', 'Celebration', 'BackFlip', 'Spell_Simple_Shoot', 'Jump_Loop'];
const actionLabels = {
  Idle_Loop: '待机', Walk_Loop: '行走', Jog_Fwd_Loop: '慢跑', Sprint_Loop: '冲刺',
  Sword_Attack: '挥剑攻击', Dance_Loop: '跳舞', Celebration: '庆祝', BackFlip: '后空翻',
  Spell_Simple_Shoot: '施法', Jump_Loop: '跳跃',
};

function actionLabel(name) {
  return actionLabels[name] ? `${actionLabels[name]} · ${name}` : name.replaceAll('_', ' ');
}

function FileGlyph({ kind, size = 20 }) {
  if (kind === 'image') return <ImageIcon size={size} strokeWidth={1.7} />;
  if (kind === 'source') return <FileCode2 size={size} strokeWidth={1.7} />;
  if (kind === 'archive') return <Archive size={size} strokeWidth={1.7} />;
  if (kind === 'model') return <Box size={size} strokeWidth={1.7} />;
  return <File size={size} strokeWidth={1.7} />;
}

function SectionHeading({ index, title, action }) {
  return <div className="section-heading"><span className="section-index">{index}</span><h3>{title}</h3>{action}</div>;
}

function DocumentPreview({ asset }) {
  const [content, setContent] = useState('');
  useEffect(() => {
    if (!asset || asset.kind !== 'document' || asset.size > 1024 * 1024) return;
    const controller = new AbortController();
    fetch(assetUrl(asset.path), { signal: controller.signal }).then(res => res.text()).then(setContent).catch(() => {});
    return () => controller.abort();
  }, [asset]);
  if (asset?.kind !== 'document') return null;
  return <div className="document-overlay"><pre>{content || '正在读取文档…'}</pre></div>;
}

function MotionPicker({ library, motion, playback }) {
  const { animation, chooseAnimation, paused, setPaused, speed, setSpeed, setOptions, replay } = playback;
  const all = library?.clips || [];
  const featured = featuredActions.filter(name => all.includes(name));
  const custom = motion.axeLibrary?.clips || [];
  const spells = motion.staffLibrary?.actions || [];
  const staff = motion.kind === 'staff';
  const change = update => setOptions(previous => ({ ...previous, ...update }));
  return <section className="panel-section">
    <SectionHeading index="03" title="动作预览" />
    <div className="motion-picker">
      {!!(custom.length || spells.length) && <div className="motion-shortcuts">
        {custom.length > 0 && <button className="axe-shortcut" onClick={() => chooseAnimation(motion.kind === 'axe' ? 'Idle_Loop' : 'Axe_2H_Combo')}>
          {motion.kind === 'axe' ? '退出双手持物' : '双手持物 · ' + custom.length}
        </button>}
        {spells.length > 0 && <button className="staff-shortcut" onClick={() => chooseAnimation(staff ? 'Idle_Loop' : 'Staff_Fireball')}>
          <Sparkles size={13} />{staff ? '退出施法' : '法师施法 · ' + spells.length}
        </button>}
      </div>}
      <select value={animation} onChange={event => chooseAnimation(event.target.value)} aria-label="选择人物动作">
        {custom.length > 0 && <optgroup label="双手斧 / 锤 / 镐">{custom.map(item =>
          <option key={item.name} value={item.name}>{item.label} · {item.duration.toFixed(2).replace(/0$/, '')} 秒</option>)}</optgroup>}
        {spells.length > 0 && <optgroup label="法师施法">{spells.map(item =>
          <option key={item.name} value={item.name}>{item.label} · {Number(item.duration.toFixed(2))} 秒</option>)}</optgroup>}
        <optgroup label="常用动作">{featured.map(name => <option key={name} value={name}>{actionLabel(name)}</option>)}</optgroup>
        <optgroup label="其他动作">{all.filter(name => !featured.includes(name)).map(name => <option key={name} value={name}>{actionLabel(name)}</option>)}</optgroup>
      </select>
      {motion.clip && <div className="axe-settings">
        <label className="slot-row"><span className="slot-label">{staff ? '法杖' : '双手道具'}</span>
          <select value={motion.variant.path} onChange={e => change({ [staff ? 'staffPath' : 'axePath']: e.target.value })}>
            {motion.library.variants.map(item => <option key={item.path} value={item.path}>{item.label}</option>)}
          </select>
        </label>
        <div className="axe-toggles">
          <div role="group" aria-label="播放模式">
            <button aria-pressed={!motion.loop} onClick={() => change({ loop: false })}>单次</button>
            <button aria-pressed={motion.loop} onClick={() => change({ loop: true })}>{motion.clip.hold ? '持续' : '循环'}</button>
          </div>
          {motion.clip.contact && <label><input type="checkbox" checked={motion.stump}
            onChange={e => change({ stump: e.target.checked })} /> 显示木桩</label>}
          {motion.clip.hold && <button className="finish-cast" onClick={playback.finish}>收势</button>}
          {staff && <label><input type="checkbox" checked={motion.effects}
            onChange={e => change({ effects: e.target.checked })} /> 魔法特效</label>}
          {staff && motion.clip.target && motion.opponentPath && <label><input type="checkbox" checked={motion.opponent}
            onChange={e => change({ opponent: e.target.checked })} /> 目标</label>}
          {motion.clip.impactFrames && <>
            {motion.opponentPath && <label><input type="checkbox" checked={motion.opponent}
              onChange={e => change({ opponent: e.target.checked })} /> 显示对手</label>}
            <label><input type="checkbox" checked={motion.effects}
              onChange={e => change({ effects: e.target.checked })} /> 挥击光效</label>
          </>}
        </div>
      </div>}
      <div className="motion-controls">
        <button onClick={() => setPaused(!paused)}>{paused ? '▶ 继续播放' : 'Ⅱ 暂停动作'}</button>
        {motion.clip && <button className="replay" onClick={replay} aria-label="重新播放" title="重新播放"><RotateCcw size={15} /></button>}
        <label>速度 <select value={speed} onChange={event => setSpeed(Number(event.target.value))}>
          {[0.5, 1, 1.5, 2].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
        </select></label>
      </div>
    </div>
    <p className="section-note">{all.length + custom.length + spells.length} 个动作 · {motion.clip ? '退出后恢复原有装备。' : '首次播放需加载动作资源。'}</p>
  </section>;
}

function CharacterPanel({ config, character, selection, onCharacter, onSelection, motion, playback }) {
  const gender = character?.gender || 'Male';
  const teen = character?.teen || false;
  const style = selection.style;
  const availableParts = config.parts.filter(part => part.gender === gender);
  const availableHair = config.hair.filter(item => item.gender === gender && item.teen === teen);
  const accessories = availableParts.filter(part => part.slot === 'Acc');
  const groupedHandItems = useMemo(() => {
    const groups = new Map();
    for (const item of config.handItems.filter(item => !item.shield)) {
      if (!groups.has(item.pack)) groups.set(item.pack, []);
      groups.get(item.pack).push(item);
    }
    return [...groups];
  }, [config]);

  function chooseCharacter(next) {
    onCharacter(next.id);
    onSelection(previous => ({
      ...createPreset(config, next.gender, previous.style),
      rightHand: previous.rightHand,
      leftHand: previous.leftHand,
    }));
  }
  function chooseStyle(next) {
    onSelection(previous => ({
      ...createPreset(config, gender, next),
      hair: previous.hair,
      rightHand: previous.rightHand,
      leftHand: previous.leftHand,
    }));
  }
  function chooseSlot(slot, path) {
    onSelection(previous => ({ ...previous, slots: { ...previous.slots, [slot]: path } }));
  }
  function addAccessory(path) {
    if (!path) return;
    onSelection(previous => ({ ...previous, accessories: [...new Set([...previous.accessories, path])] }));
  }
  function removeAccessory(path) {
    onSelection(previous => ({ ...previous, accessories: previous.accessories.filter(item => item !== path) }));
  }

  return <div className="panel-body">
    <div className="panel-intro">
      <div className="eyebrow"><Sparkles size={13} /> CHARACTER STUDIO</div>
      <h2>自由搭配</h2>
      <p>从人物、服装部件到手持装备，实时拼出你的角色。</p>
    </div>

    <section className="panel-section">
      <SectionHeading index="01" title="选择人物" />
      <div className="character-grid">
        {config.characters.map(item => <button key={item.id} className={`character-choice ${item.id === character?.id ? 'selected' : ''}`} onClick={() => chooseCharacter(item)}>
          <span className="character-figure"><span className={item.gender === 'Female' ? 'figure-female' : ''}>♟</span></span>
          <span>{item.label}</span>
          {item.id === character?.id && <Check size={14} />}
        </button>)}
      </div>
    </section>

    <section className="panel-section">
      <SectionHeading index="02" title="服装套系" action={<button className="text-button" onClick={() => onSelection(previous => ({ ...previous, slots: {}, accessories: [], style: '' }))}>清空服装</button>} />
      <div className="style-grid">
        {styles.map(item => <button key={item} className={`style-choice ${style === item ? 'selected' : ''}`} onClick={() => chooseStyle(item)}>
          <span className="style-mark">{({ Knight: '✦', Ranger: '⌁', Wizard: '✳', Noble: '◆', Peasant: '◇' })[item]}</span>
          {STYLE_LABELS[item]}
        </button>)}
      </div>
      <p className="section-note">套系会填入一组部件，下方每个位置都可单独更换。</p>
    </section>

    <MotionPicker library={config.animationLibrary} motion={motion} playback={playback} />

    <section className="panel-section">
      <SectionHeading index="04" title="分件混搭" />
      <div className="slot-list">
        {slots.map(slot => <label className="slot-row" key={slot}>
          <span className="slot-label">{SLOT_LABELS[slot]}</span>
          <select value={selection.slots?.[slot] || ''} onChange={event => chooseSlot(slot, event.target.value)}>
            <option value="">不装备</option>
            {availableParts.filter(part => part.slot === slot).map(part => <option key={part.path} value={part.path}>{STYLE_LABELS[part.style]} · {part.variant.replace(new RegExp(`^${slot}_?`), '').replaceAll('_', ' ') || '基础款'}</option>)}
          </select>
        </label>)}
      </div>
      <div className="accessory-block">
        <div className="minor-label">配饰 <span>可叠加</span></div>
        <select value="" onChange={event => addAccessory(event.target.value)}>
          <option value="">+ 添加肩甲 / 围巾 / 护颈…</option>
          {accessories.filter(item => !selection.accessories.includes(item.path)).map(item => <option key={item.path} value={item.path}>{STYLE_LABELS[item.style]} · {item.variant.replace('Acc_', '').replaceAll('_', ' ')}</option>)}
        </select>
        {selection.accessories.length > 0 && <div className="tag-list">{selection.accessories.map(path => {
          const item = accessories.find(part => part.path === path);
          return <button key={path} className="accessory-tag" onClick={() => removeAccessory(path)}>{item ? STYLE_LABELS[item.style] + ' · ' + item.variant.replace('Acc_', '').replaceAll('_', ' ') : displayName(path.split('/').pop())}<X size={12} /></button>;
        })}</div>}
      </div>
    </section>

    <section className="panel-section">
      <SectionHeading index="05" title="发型与装备" />
      <div className="slot-list">
        <label className="slot-row"><span className="slot-label">发型</span><select value={selection.hair || ''} onChange={event => onSelection(previous => ({ ...previous, hair: event.target.value }))}>
          <option value="">不装备</option>
          {availableHair.map(item => <option key={item.path} value={item.path}>{displayName(item.name.replace('Hair_', ''))}</option>)}
        </select></label>
        {motion.clip ? <div className="axe-slot">{motion.kind === 'staff' ? '右手' : '双手'} · {motion.variant.label}
          <button className="text-button" onClick={() => playback.chooseAnimation('Idle_Loop')}>恢复原装备</button>
        </div> : <>
        <label className="slot-row"><span className="slot-label">右手</span><select value={selection.rightHand || ''} onChange={event => playback.chooseHand(event.target.value)}>
          <option value="">不装备</option>
          {motion.staffLibrary && <optgroup label="法杖">{motion.staffLibrary.variants.map(v =>
            <option key={v.id} value={v.path}>{v.label}</option>)}</optgroup>}
          {groupedHandItems.map(([pack, items]) => <optgroup key={pack} label={PACK_LABELS[pack] || pack}>{items.map(item => <option key={item.path} value={item.path}>{displayName(item.name)}</option>)}</optgroup>)}
        </select></label>
        <label className="slot-row"><span className="slot-label">左手</span><select value={selection.leftHand || ''} onChange={event => onSelection(previous => ({ ...previous, leftHand: event.target.value }))}>
          <option value="">不装备</option>
          {config.handItems.filter(item => item.shield).map(item => <option key={item.path} value={item.path}>{displayName(item.name)}</option>)}
        </select></label>
        </>}
      </div>
      <p className="section-note">服装与人物共用骨骼定位；手持物会跟随手部位置摆放。</p>
    </section>
  </div>;
}

function AssetPanel({ asset, config, onEquip }) {
  if (!asset) return null;
  const role = assetRole(asset, config);
  return <div className="panel-body">
    <div className="panel-intro asset-intro">
      <div className="eyebrow"><Package size={13} /> ASSET INSPECTOR</div>
      <div className="asset-title-icon"><FileGlyph kind={asset.kind} size={27} /></div>
      <h2>{displayName(asset.name)}</h2>
      <p>{KIND_LABELS[asset.kind] || '资源'} · {PACK_LABELS[asset.pack] || asset.pack}</p>
    </div>
    <div className="asset-actions">
      {role && <button className="primary-button" onClick={() => onEquip(role)}><Layers3 size={16} /> 加入人物搭配</button>}
      <div className="read-only-badge">仅供在线预览</div>
    </div>
    <section className="panel-section">
      <SectionHeading index="01" title="资源信息" />
      <dl className="metadata-list">
        <div><dt>格式</dt><dd>{asset.extension.toUpperCase()}</dd></div>
        <div><dt>文件大小</dt><dd>{formatSize(asset.size)}</dd></div>
        <div><dt>所属分类</dt><dd>{PACK_LABELS[asset.pack] || asset.pack}</dd></div>
        <div><dt>预览方式</dt><dd>{asset.kind === 'image' ? '图片' : asset.previewPath ? (asset.previewPath === asset.path ? '原文件' : '对应的导出模型') : '暂不支持预览'}</dd></div>
      </dl>
    </section>
    <section className="panel-section">
      <SectionHeading index="02" title="文件位置" />
      <div className="path-box">{asset.path}</div>
      {asset.previewPath && asset.previewPath !== asset.path && <p className="section-note">当前预览使用：{asset.previewPath.split('/').pop()}</p>}
    </section>
    {asset.kind === 'source' && <div className="info-callout"><CircleHelp size={17} /><span>Blender 源文件仅使用同名导出模型预览，原始工程不对外提供。</span></div>}
  </div>;
}

export default function App() {
  const [summary, setSummary] = useState(null);
  const [apiError, setApiError] = useState('');
  const [assets, setAssets] = useState({ total: 0, items: [] });
  const [loadingAssets, setLoadingAssets] = useState(false);
  const [scope, setScope] = useState('model');
  const [pack, setPack] = useState('');
  const [format, setFormat] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState('character');
  const [gameView, setGameView] = useState(false);
  const [asset, setAsset] = useState(null);
  const [characterId, setCharacterId] = useState('Regular_Male');
  const [selection, setSelection] = useState({ style: '', slots: {}, accessories: [], hair: '', rightHand: '', leftHand: '' });
  const [characterAnimation, setCharacterAnimation] = useState('Idle_Loop');
  const [animationPaused, setAnimationPaused] = useState(false);
  const [animationSpeed, setAnimationSpeed] = useState(1);
  const [motionOptions, setMotionOptions] = useState({
    axePath: '', staffPath: '', loop: null, stump: true, opponent: true, effects: true, replay: 0, finish: 0,
  });
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [mobilePanel, setMobilePanel] = useState(false);

  useEffect(() => {
    fetch('/api/summary').then(res => { if (!res.ok) throw new Error('资源索引加载失败'); return res.json(); }).then(data => {
      setSummary(data);
      const first = data.config.characters.find(item => item.id === 'Regular_Male') || data.config.characters[0];
      if (first) {
        setCharacterId(first.id);
        const params = new URLSearchParams(window.location.search);
        const name = params.get('motion');
        const { staffLibrary, axeLibrary } = data.config;
        const staff = staffLibrary?.rigs[first.id] && staffLibrary.actions.some(a => a.name === name);
        const preset = createPreset(data.config, first.gender, staff ? 'Wizard' : 'Knight');
        if (staff) {
          preset.hair = data.config.hair.find(item =>
            item.gender === first.gender && !item.teen && item.name === 'Hair_SlickBack')?.path || '';
        }
        setSelection(preset);
        if (staff || (axeLibrary?.rigs[first.id] && axeLibrary.clips.some(c => c.name === name))) {
          setCharacterAnimation(name);
          const variant = staff && staffLibrary.variants.find(item => item.id === params.get('staff'));
          setMotionOptions(previous => ({ ...previous, staffPath:variant?.path || '',
            loop:params.get('loop') === '1' ? true : null }));
        }
      }
    }).catch(error => setApiError(error.message));
  }, []);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 220);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ scope, page: String(page), pageSize: '30' });
    if (pack) params.set('pack', pack);
    if (format) params.set('format', format);
    if (debouncedSearch) params.set('q', debouncedSearch);
    setLoadingAssets(true);
    fetch(`/api/assets?${params}`, { signal: controller.signal }).then(res => res.json()).then(data => {
      setAssets(data); setLoadingAssets(false);
    }).catch(error => { if (error.name !== 'AbortError') { setApiError(error.message); setLoadingAssets(false); } });
    return () => controller.abort();
  }, [scope, pack, format, debouncedSearch, page, summary]);

  const config = summary?.config;
  const character = config?.characters.find(item => item.id === characterId);
  const axeLibrary = config?.axeLibrary?.rigs[characterId] ? config.axeLibrary : null;
  const staffLibrary = config?.staffLibrary?.rigs[characterId] ? config.staffLibrary : null;
  const spell = staffLibrary?.actions.find(item => item.name === characterAnimation);
  const clip = spell || axeLibrary?.clips.find(item => item.name === characterAnimation);
  const kind = spell ? 'staff' : clip ? 'axe' : null;
  const library = spell ? staffLibrary : axeLibrary;
  const path = spell ? motionOptions.staffPath : motionOptions.axePath || selection.rightHand;
  const motion = {
    ...motionOptions,
    axeLibrary, staffLibrary, library, clip, kind, rig: library?.rigs[characterId],
    variant: library?.variants.find(item => item.path === path) || library?.variants[0],
    loop: motionOptions.loop ?? !!clip?.loop,
    opponentPath: config?.animationLibrary?.clips.includes('Hit_Chest') && config.animationLibrary.clips.includes('Idle_Loop')
      && config.outfits.find(o => o.gender === 'Male' && o.style === 'Knight' && o.variant === 'Cloth')?.path,
  };
  function chooseAnimation(name) {
    setCharacterAnimation(name);
    setAnimationPaused(false);
    setMotionOptions(previous => ({ ...previous, loop: null }));
  }
  function replay() {
    setAnimationPaused(false);
    setMotionOptions(previous => ({ ...previous, replay: previous.replay + 1 }));
  }
  function chooseHand(path) {
    if (staffLibrary?.variants.some(item => item.path === path)) {
      if (!spell) chooseAnimation('Staff_Idle');
      setMotionOptions(previous => ({ ...previous, staffPath:path }));
    } else if (axeLibrary?.variants.some(item => item.path === path)) {
      if (kind !== 'axe') chooseAnimation('Axe_2H_Idle');
      setMotionOptions(previous => ({ ...previous, axePath:path }));
    } else {
      if (clip) chooseAnimation('Idle_Loop');
      setSelection(previous => ({ ...previous, rightHand: path }));
    }
  }
  const playback = {
    animation: !clip && /^(Axe_[12]H_|Staff_)/.test(characterAnimation) ? 'Idle_Loop' : characterAnimation,
    finish() {
      setAnimationPaused(false);
      setMotionOptions(previous => ({ ...previous, finish: previous.finish + 1 }));
    },
    chooseAnimation, chooseHand, paused: animationPaused, setPaused: setAnimationPaused,
    speed: animationSpeed, setSpeed: setAnimationSpeed, setOptions: setMotionOptions, replay,
  };
  const currentPack = mode === 'asset' ? asset?.pack : 'Modular Character Outfits - Fantasy[Source]';
  const pageCount = Math.max(1, Math.ceil(assets.total / 30));
  const formatOptions = useMemo(() => {
    const allowed = scope === 'model' ? ['.gltf', '.glb', '.fbx', '.obj']
      : scope === 'image' ? ['.png', '.jpg', '.jpeg', '.webp']
        : scope === 'source' ? ['.blend'] : null;
    return (summary?.formats || []).filter(item => !allowed || allowed.includes(item.name));
  }, [summary, scope]);

  function categoryCount(item, value) {
    return value === 'model' ? item.models : value === 'image' ? item.images : item.files;
  }
  function changeScope(value) {
    const active = summary?.packs.find(item => item.name === pack);
    if (active && !categoryCount(active, value)) setPack('');
    setScope(value);
    setFormat('');
    setPage(1);
  }
  function changePack(value) { setPack(value); setPage(1); }
  function changeFormat(value) { setFormat(value); setPage(1); }
  function openAsset(item) { setAsset(item); setMode('asset'); setMobileSidebar(false); setMobilePanel(false); }
  function backToCharacter() { setMode('character'); setMobilePanel(false); }
  function equip(role) {
    if (!config) return;
    if (role.type === 'character') {
      setCharacterId(role.value.id);
      setSelection(createPreset(config, role.value.gender, selection.style));
    } else if (role.type === 'outfit') {
      const match = character?.gender === role.value.gender ? character
        : config.characters.find(item => item.gender === role.value.gender && !item.teen);
      if (match) setCharacterId(match.id);
      setSelection(createPreset(config, role.value.gender, role.value.style, role.value.variant));
    } else if (role.type === 'part') {
      const nextGender = role.value.gender;
      if (character?.gender !== nextGender) {
        const match = config.characters.find(item => item.gender === nextGender && !item.teen);
        if (match) setCharacterId(match.id);
        setSelection(createPreset(config, nextGender, role.value.style));
      }
      setSelection(previous => role.value.slot === 'Acc'
        ? { ...previous, accessories: [...new Set([...previous.accessories, role.value.path])] }
        : { ...previous, slots: { ...previous.slots, [role.value.slot]: role.value.path } });
    } else if (role.type === 'hair') {
      const next = character?.gender === role.value.gender && character.teen === role.value.teen
        ? character : config.characters.find(item => item.gender === role.value.gender && item.teen === role.value.teen);
      if (next && next.id !== characterId) {
        setCharacterId(next.id);
        setSelection(createPreset(config, next.gender, selection.style));
      }
      setSelection(previous => ({ ...previous, hair: role.value.path }));
    } else if (role.type === 'shield') {
      if (clip) chooseAnimation('Idle_Loop');
      setSelection(previous => ({ ...previous, leftHand: role.value.path }));
    } else if (role.type === 'hand') {
      chooseHand(role.value.path);
    }
    setMode('character');
    setMobilePanel(false);
  }
  async function reindex() {
    try {
      const response = await fetch('/api/reindex', { method: 'POST' });
      if (!response.ok) throw new Error('刷新失败');
      setSummary(await response.json());
      setApiError('');
    } catch (error) { setApiError(error.message); }
  }

  return <div className="app-shell">
    <header className="topbar">
      <button className="mobile-menu" onClick={() => setMobileSidebar(true)} aria-label="打开素材目录"><Menu size={21} /></button>
      <div className="brand"><div className="brand-symbol"><Box size={19} strokeWidth={1.8} /></div><div><strong>材质图鉴</strong><span>MATERIAL ATLAS</span></div></div>
      <div className="topbar-divider" />
      <div className="topbar-caption">3D 资源查看与角色搭配工作台</div>
      <div className="topbar-spacer" />
      <div className="source-status"><span className="status-dot" /> 本地素材库 <strong>{summary ? summary.total.toLocaleString() : '—'}</strong> 个文件</div>
      <button className="mobile-panel-button" onClick={() => setMobilePanel(true)}><SlidersHorizontal size={19} /></button>
    </header>

    <div className="workspace">
      <aside className={`catalog-sidebar ${mobileSidebar ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <div><div className="eyebrow">ASSET LIBRARY</div><h2>素材目录</h2></div>
          <button className="icon-button" title="重新扫描素材目录" onClick={reindex}><RefreshCw size={17} /></button>
          <button className="mobile-close" onClick={() => setMobileSidebar(false)}><X size={20} /></button>
        </div>
        <div className="catalog-controls">
          <label className="search-box"><Search size={17} /><input value={search} placeholder="搜索名称或路径…" onChange={event => { setSearch(event.target.value); setPage(1); }} />{search && <button onClick={() => setSearch('')} aria-label="清除搜索"><X size={14} /></button>}</label>
          <div className="scope-tabs">{scopes.filter(item => item.value === 'all' || summary?.kinds[item.value]).map(item => <button key={item.value} className={scope === item.value ? 'active' : ''} onClick={() => changeScope(item.value)}>{item.label}</button>)}</div>
          <div className="catalog-filter-row">
            <label><FolderOpen size={15} /><select value={pack} onChange={event => changePack(event.target.value)}><option value="">全部分类</option>{summary?.packs.filter(item => categoryCount(item, scope)).map(item => <option key={item.name} value={item.name}>{PACK_LABELS[item.name] || item.name} · {categoryCount(item, scope)}</option>)}</select></label>
            <label className="format-filter"><select value={format} onChange={event => changeFormat(event.target.value)}><option value="">全部格式</option>{formatOptions.map(item => <option key={item.name} value={item.name}>{item.name.toUpperCase()}</option>)}</select></label>
          </div>
          <div className="results-count"><span>{loadingAssets ? '正在检索…' : `${assets.total.toLocaleString()} 个结果`}</span><span>PAGE {page} / {pageCount}</span></div>
        </div>
        <div className="asset-list">
          {assets.items.map(item => <button key={item.path} title={item.path} className={`asset-row ${mode === 'asset' && asset?.path === item.path ? 'selected' : ''}`} onClick={() => openAsset(item)}>
            <span className={`asset-glyph kind-${item.kind}`}><FileGlyph kind={item.kind} /></span>
            <span className="asset-row-main"><strong title={item.name}>{displayName(item.name)}</strong><small>{PACK_LABELS[item.pack] || item.pack}{item.extension === '.glb' && item.path.indexOf('/') !== item.path.lastIndexOf('/') && ' · ' + item.path.split('/').at(-2)}</small></span>
            <span className="asset-extension">{item.extension.replace('.', '').toUpperCase()}</span>
          </button>)}
          {!loadingAssets && assets.items.length === 0 && <div className="no-results"><Search size={27} /><strong>没有找到资源</strong><span>换个关键词或筛选条件试试</span></div>}
        </div>
        <div className="catalog-pagination"><button disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={17} /> 上一页</button><span>{page} / {pageCount}</span><button disabled={page >= pageCount} onClick={() => setPage(page + 1)}>下一页 <ChevronRight size={17} /></button></div>
      </aside>

      <main className="main-area">
        <div className="main-topline"><span>WORKSPACE / {mode === 'character' ? 'CHARACTER STUDIO' : 'ASSET INSPECTOR'}</span><span className="topline-pack"><Package size={14} /> {PACK_LABELS[currentPack] || currentPack}</span></div>
        <div className="main-heading">
          <div><div className="heading-kicker">{mode === 'character' ? '创造你的冒险者' : '探索素材细节'}</div><h1>{mode === 'character' ? '角色搭配工坊' : asset ? displayName(asset.name) : '资源查看器'}</h1><p>{mode === 'character' ? '让人物、服装与装备在同一个三维空间里相遇。' : asset?.path || ''}</p></div>
          <div className="mode-switch"><button className={mode === 'character' ? 'active' : ''} onClick={backToCharacter}><Layers3 size={16} /> 人物搭配</button><button className={mode === 'asset' ? 'active' : ''} onClick={() => { if (asset) setMode('asset'); else setMobileSidebar(true); }}><Box size={16} /> 资源查看</button></div>
        </div>
        <div className="viewer-frame">
          <div className="viewer-topbar">
            {mode === 'character' && config?.gamePreview ?
              <div className="surface-choice" role="group" aria-label="材质对比">
                <button aria-pressed={!gameView} onClick={() => setGameView(false)}>原始素材</button>
                <button aria-pressed={gameView} onClick={() => setGameView(true)}
                  title="使用游戏的角色与服装贴图、正常移速下的跑步节奏和横移动作">游戏效果</button>
              </div> : <span className="viewer-live"><span /> LIVE PREVIEW</span>}
            <span>{mode === 'character' ? `${character?.label || '人物'} / ${STYLE_LABELS[selection.style] || '原始角色'}` : asset?.extension.toUpperCase() || 'MODEL'}</span>
          </div>
          <ViewerStage mode={mode} groundPreview={config?.groundPreview} gameView={mode === 'character' && config?.gamePreview && gameView} asset={asset} character={character} selection={selection} animationLibrary={config?.animationLibrary} materialMaps={config?.materialMaps} motion={motion} playback={playback} />
          {mode === 'asset' && <DocumentPreview asset={asset} />}
        </div>
        <div className="bottom-strip"><div><span className="strip-index">01</span><span>挑选人物</span></div><div><span className="strip-index">02</span><span>组合服装</span></div><div><span className="strip-index">03</span><span>搭配装备</span></div><div className="strip-footnote">基于 Three.js 实时渲染</div></div>
        {apiError && <div className="api-error">{apiError}</div>}
      </main>

      <aside className={`detail-sidebar ${mobilePanel ? 'mobile-open' : ''}`}>
        <div className="detail-mobile-bar"><strong>{mode === 'character' ? '搭配工作台' : '资源详情'}</strong><button onClick={() => setMobilePanel(false)}><X size={20} /></button></div>
        {config && (mode === 'character'
          ? <CharacterPanel config={config} character={character} selection={selection} onCharacter={setCharacterId} onSelection={setSelection} motion={motion} playback={playback} />
          : <AssetPanel asset={asset} config={config} onEquip={equip} />)}
      </aside>
    </div>
    {(mobileSidebar || mobilePanel) && <button className="mobile-backdrop" aria-label="关闭侧栏" onClick={() => { setMobileSidebar(false); setMobilePanel(false); }} />}
  </div>;
}
