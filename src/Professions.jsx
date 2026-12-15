import { Studio } from './Studio.jsx';
import { CharacterStage, MotionOptions } from './Character.jsx';
import { usePlayback } from './usePlayback.js';
import ProfessionStage from './ProfessionStage.jsx';
import { currentMotion, newLook } from './lib/wardrobe.js';
import { bowNames, professions, skills, sounds } from './lib/professions.js';
import { parameters, shareUrl, useMemory } from './lib/workspace.js';

function initial(saved) {
  const query = parameters();
  const requested = query.get('kind') || saved.kind;
  const kind = Object.hasOwn(professions,requested) ? requested : 'bow';
  return { ...saved, kind, [kind]:{ ...saved[kind], ...Object.fromEntries(
    ['sex','tier','skill','prop'].filter(key => query.has(key)).map(key => [key,query.get(key)])) } };
}

function Workspace({ config, kind, state, update, choose, ...props }) {
  const sex = state.sex === 'female' ? 'female' : 'male';
  const tier = bowNames[Number(state.tier)-1] ? Number(state.tier) : 1;
  const character = config.characters.find(c => c.id === (sex === 'female' ? 'Regular_Female' : 'Regular_Male'));
  const staff = kind === 'staff', warrior = kind === 'mail';
  const library = staff ? config.staffLibrary : config.axeLibrary;
  const available = library?.rigs[character?.id];
  const actions = skills[kind] || Object.fromEntries([
    ...(warrior ? [['mail','静态锁甲']] : []),
    ...(available ? (staff ? library.actions : library.clips).map(c => [c.name,c.label]) : []),
  ]);
  const skill = Object.hasOwn(actions,state.skill) ? state.skill : Object.keys(actions)[0];
  const still = skill === 'mail';
  const custom = staff || (warrior && !still);
  const look = custom && available && {
    ...newLook(config,character,staff ? 'Wizard' : 'Knight'), ...state.options,
    animation:skill, staffPath:staff ? state.prop : '', axePath:warrior ? state.prop : '', loop:state.loop ?? true,
  };
  const motion = look && currentMotion(config,look);
  const playback = usePlayback('profession.' + kind,state.loop ?? true,loop => update({ loop }));
  function play(skill) { update({ skill }); playback.replay(); }
  playback.label = actions[skill];
  const ids = Object.keys(actions).filter(id => id !== 'mail');
  playback.next = delta => play(ids[(ids.indexOf(skill) + delta + ids.length)%ids.length]);
  const bow = kind === 'bow';
  const title = bow ? bowNames[tier-1] : kind === 'shield' ? '橡木圆盾' : still ? '战士锁甲' : actions[skill] || '法师施法';
  const source = bow ? title : kind === 'shield' ? 'shield_1' : still ? '战士锁甲' : motion?.variant.path;
  const related = sounds[kind];
  const left = <>
    <div className="panel-tabs">{Object.entries(professions).map(([id,label]) =>
      <button key={id} aria-pressed={id === kind} onClick={() => choose(id)}>{label}</button>)}</div>
    <div className="panel-scroll" key={kind}>
      <div className="choices">{['male','female'].map(id => <button key={id} aria-pressed={sex === id} onClick={() => update({ sex:id })}>
        {id === 'male' ? '男性' : '女性'}</button>)}</div>
      {bow && <><h3>长弓与箭袋</h3><div className="tier-grid">{bowNames.map((name,i) =>
        <button key={name} aria-pressed={tier === i+1} onClick={() => update({ tier:i+1 })}><small>{i+1} 阶</small>{name}</button>)}</div></>}
      {kind === 'shield' && <p>持盾预览使用一阶橡木圆盾。</p>}
      {warrior && <p>锁甲可单独查看。动作预览使用通用人物与持物装备。</p>}
      {staff && <p>使用持杖动作库与三款预览法杖。</p>}
      <h3>{warrior ? '锁甲与持物动作' : '选择动作'}</h3>
      <div className="skill-grid">{Object.entries(actions).map(([id,name]) =>
        <button key={id} aria-pressed={id === skill} title={id} onClick={() => play(id)}>
          {warrior && id !== 'mail' && <small>{id.startsWith('Axe_1H') ? '单手' : '双手'}</small>}{name}</button>)}</div>
    </div>
  </>;
  const right = <div className="panel-scroll">
    <h3>预览说明</h3>
    <p>{bow ? '拖动观察左手握弓、右手拉弦和背部箭袋。切换阶位可对比尺寸、造型与颜色。'
      : kind === 'shield' ? '逐帧检查盾牌握把、手腕朝向与上身姿态。' : still ?
        '通过视角设置聚焦锁甲，查看锁环、护肩与护腿。' : '切换道具时保留动作进度，暂停后可检查握持位置。'}</p>
    {motion && <MotionOptions motion={motion} change={patch => update({
      options:{ ...state.options, ...patch }, prop:patch.staffPath || patch.axePath || motion.variant.path,
    })}/>}
    {skill && !still && <><h3>动作 ID</h3><code>{skill}</code></>}
    <h3>关联素材</h3>
    <div className="linked">
      {custom && skill && <a href={'?motion=' + skill}>在人物搭配中试用 ↗</a>}
      {source && !staff && <a href={'?view=assets&' + new URLSearchParams(custom ? { path:source } : { q:source })}>查看原始素材 ↗</a>}
      {bow && <a href="?view=assets&q=Arrow">查看箭矢 ↗</a>}
      <a href={'?view=audio&track=' + related[0] + '&job=' + kind}>{bow ? '弓弦回响' : '关联音效'} · 前往试听 ↗</a>
    </div>
  </div>;
  return <Studio {...props} {...{ title,left,right }} leftTitle="职业" rightTitle="关联"
    subtitle={professions[kind] + (still ? ' · 静态展示' : bow ? ' · 第 ' + tier + ' 阶' : '')}
    link={shareUrl({ view:'professions',kind,sex,...(bow ? { tier } : {}),...(skill ? { skill } : {}),...(motion ? { prop:motion.variant.path } : {}) })}>
    {custom ? (look ? <CharacterStage {...{ look,config,motion,playback }} gameView={config.gamePreview} cameraKey={'profession.' + kind}/>
      : <div className="status">当前人物缺少专用动作文件，请检查动作库。</div>)
      : config.professionPreview ? <ProfessionStage key={sex} {...{ kind,sex,tier,playback }} skill={still ? null : skill}/>
      : <div className="status">尚未同步职业模型。请安装职业预览包后重新扫描。</div>}
  </Studio>;
}

export default function Professions(props) {
  const [state, set] = useMemory('professions', initial);
  const { kind } = state;
  function update(changes) {
    set(prev => ({ ...prev, [kind]:{ ...prev[kind], ...changes } }));
    history.replaceState(null,'','?view=professions');
  }
  return <Workspace {...props} key={kind} kind={kind} state={state[kind] || {}} update={update}
    choose={next => { set({ ...state, kind:next }); history.replaceState(null,'','?view=professions'); }}/>;
}
