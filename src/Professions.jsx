import { Studio } from './Studio.jsx';
import { usePlayback } from './usePlayback.js';
import ProfessionStage from './ProfessionStage.jsx';
import { assetUrl } from './lib/assets.js';
import { classIds, professions, professionLook, professionState, qualities, slots, sounds } from './lib/professions.js';
import { parameters, shareUrl, useMemory } from './lib/workspace.js';

function Icon({ item }) {
  const { file, index } = item.icon;
  const sheet = Number.isInteger(index);
  return <span className={'gear-icon ' + item.quality} aria-hidden="true" style={{
    backgroundImage:'url("' + assetUrl('@preview/' + file) + '")',
    backgroundSize:sheet ? '600% 500%' : 'contain',
    backgroundPosition:sheet ? ((index % 6) * 20) + '% ' + (Math.floor(index / 6) * 25) + '%' : 'center',
  }}/>;
}

function Workspace({ config, kind, state, update, choose, ...props }) {
  const { role, body, gear, ids, items, actions, action, slot } = professionLook(config,kind,state);
  const set = role.sets.find(s => Object.entries(s.items).every(([key,id]) => ids[key] === id));
  const playback = usePlayback('profession.' + kind,state.loop ?? true,loop => change({ loop }));
  function change(patch) {
    update({ body:body.id, gear:ids, skill:action.id, slot, loop:playback.loop, ...patch });
  }
  function play(skill) { change({ skill }); playback.replay(); }
  playback.label = action.label;
  playback.next = delta => play(actions[(actions.indexOf(action) + delta + actions.length)%actions.length].id);
  const candidates = items.filter(i => i.slot === slot).sort((a,b) => a.tier - b.tier || a.requiredLevel - b.requiredLevel);
  const left = <>
    <div className="panel-tabs">{Object.keys(classIds).map(id =>
      <button key={id} aria-pressed={id === kind} onClick={() => choose(id)}>{professions[id]}</button>)}</div>
    <div className="panel-scroll">
      <h3>体型 <small>{role.name} · {items.length} 件装备</small></h3>
      <div className="skill-grid body-grid">{config.characters.map(c => <button key={c.id}
        aria-pressed={body.id === c.id} onClick={() => change({ body:c.id })}>{c.label}</button>)}</div>
      <h3>职业套装 <small>更换五件防具</small></h3>
      <div className="tier-grid">{role.sets.map((s,i) => <button key={s.id} aria-pressed={s === set}
        onClick={() => change({ gear:{ ...ids, ...s.items } })}><small>{i+1} 阶</small> {s.name}</button>)}</div>
      <h3>动作 <small>{actions.length} 个</small></h3>
      <div className="skill-grid action-grid">{actions.map(a => <button key={a.id} title={a.id}
        aria-pressed={a === action} onClick={() => play(a.id)}>{a.label}</button>)}</div>
      <div className="linked">
        {action.rig && <a href={'?motion=' + action.id}>在人物搭配中试用动作 ↗</a>}
        <a href={'?view=assets&usage=equipment&profession=' + role.id}>查看职业原件 ↗</a>
        <a href={'?view=audio&track=' + sounds[kind][0] + '&job=' + kind}>{kind === 'bow' ? '弓弦回响' : '关联音效'} · 前往试听 ↗</a>
      </div>
    </div>
  </>;
  const right = <div className="panel-scroll loadout">
    <h3>当前装备 <button onClick={() => update({ body:body.id, loop:playback.loop })}>恢复初始装备</button></h3>
    <div className="gear-slots">{Object.keys(ids).map(key => <button key={key} aria-pressed={key === slot}
      onClick={() => change({ slot:key })} aria-label={slots[key]} title={gear[key]?.name}>
      {gear[key] ? <Icon item={gear[key]}/> : <span className="gear-icon"/>}
      <span><small>{slots[key]}</small><strong>{gear[key]?.name || '未装备'}</strong></span>
    </button>)}</div>
    <h3>{slots[slot]} · {candidates.length} 件 <button disabled={!gear[slot]}
      onClick={() => change({ gear:{ ...ids,[slot]:'' } })}>卸下{slots[slot]}</button></h3>
    <small>所有阶位均可试穿，等级仅供参考。</small>
    <div className="gear-list" key={slot}>{candidates.map(item =>
      <button key={item.id} title={item.id} aria-pressed={gear[slot] === item} data-item={item.id}
        onClick={() => change({ gear:{ ...ids,[slot]:item.id } })}>
        <Icon item={item}/><span><strong>{item.name}</strong>
          <small>{qualities[item.quality]} · {item.tier} 阶 · 需要 {item.requiredLevel} 级</small>
          <code>{item.id}</code></span>
      </button>)}</div>
  </div>;
  const main = gear.mainHand;
  return <Studio {...props} {...{ left,right }} title={main?.name || gear.offHand?.name || role.name}
    leftTitle="职业" rightTitle="换装" subtitle={role.name + ' · ' + (set ? set.name + '套装' : '分件搭配')}
    link={shareUrl({ view:'professions',kind,body:body.id,skill:action.id,...ids })}>
    <ProfessionStage {...{ body,gear,action,kind,playback }}/>
  </Studio>;
}

export default function Professions({ config, ...props }) {
  const [state,set] = useMemory('professions', saved => professionState(saved,parameters()));
  const { kind } = state;
  function save(patch) {
    set(previous => ({ ...previous,...patch }));
    history.replaceState(null,'','?view=professions');
  }
  if (!config.equipment) return <Studio {...props} title="职业装备" link={shareUrl({view:'professions',kind})}>
    <div className="status">尚未同步完整的职业装备包，请导入后重新扫描。<a href="?">前往人物搭配</a></div>
  </Studio>;
  return <Workspace {...props} key={kind} {...{ kind,config }} state={state[kind] || {}}
    update={next => save({ [kind]:next })} choose={kind => save({ kind })}/>;
}
