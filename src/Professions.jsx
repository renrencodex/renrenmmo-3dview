import { useState } from 'react';
import { MILITARY_STYLES, MILITARY_STEEL_FILTER } from './lib/militaryStyles.ts';
import { Studio } from './Studio.jsx';
import { usePlayback } from './usePlayback.js';
import ProfessionStage from './ProfessionStage.jsx';
import { assetUrl } from './lib/assets.js';
import { classIds, professions, professionLook, professionState, qualities, slots, sounds } from './lib/professions.js';
import { parameters, shareUrl, useMemory } from './lib/workspace.js';

function Icon({ item }) {
  const { file, index } = item.icon;
  const sheet = Number.isInteger(index);
  const style = item.style && !item.armor ? MILITARY_STYLES[item.tier-1] : undefined;
  const trim = style && '#' + style.trim.toString(16).padStart(6,'0');
  return <span className={'gear-icon ' + item.quality} aria-hidden="true" style={style && {
    background:'radial-gradient(ellipse, #' + style.base.toString(16).padStart(6,'0') + ', #161b1c 76%)',
    boxShadow:'inset 0 -2px ' + trim,
  }}>
    <span style={{
      filter:style && style.iconFilter + ' drop-shadow(0 0 1px ' + trim + ')',
      backgroundImage:'url("' + assetUrl('@preview/' + file) + '")',
      backgroundSize:sheet ? '600% 500%' : 'contain',
      backgroundPosition:sheet ? ((index % 6) * 20) + '% ' + (Math.floor(index / 6) * 25) + '%' : 'center',
    }}/>
  </span>;
}

function Workspace({ config, kind, state, update, choose, ...props }) {
  const { role, body, gear, ids, items, actions, action, slot } = professionLook(config,kind,state);
  const [showSteel, toggleSteel] = useState(false);
  const steel = config.equipment.steel;
  const guard = items.filter(i => i.id.startsWith('wolf_guard_'));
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
      <h3>军衔套装 <small>每档七件，护肩和腰带不计套装件数</small></h3>
      <div className="tier-grid military-grid">{role.sets.map(s => <button key={s.id} aria-pressed={s === set}
        data-suit={s.id} onClick={() => change({ gear:{ ...ids, ...s.items } })}>
        <small>{s.rank} · {s.requiredLevel} 级</small> {s.name}</button>)}</div>
      <button className="steel-preview" aria-pressed={showSteel} onClick={() => toggleSteel(!showSteel)}>
        <span aria-hidden="true" style={{ filter:MILITARY_STEEL_FILTER,
          backgroundImage:'url("' + assetUrl('@preview/' + steel.icon) + '")' }}/>
        {showSteel ? '隐藏' : '预览'}{steel.name} · 制作材料
      </button>
      {guard.length === 7 && <button className="steel-preview" data-armor="wolf_guard"
        aria-pressed={guard.every(i => ids[i.slot] === i.id)}
        onClick={() => change({ gear:{ ...ids, ...Object.fromEntries(guard.map(i => [i.slot,i.id])) } })}>
        银狼卫 · 七件战士锁甲 · 15 级
      </button>}
      <details className="series-picker"><summary>六档职业散件 · 不限军衔</summary>
        <div className="tier-grid">{role.series.map((s,i) => <button key={s.id} data-series={s.id}
          aria-pressed={Object.entries(s.items).every(([key,id]) => ids[key] === id)}
          onClick={() => change({ gear:{ ...ids, ...s.items } })}><small>{i+1} 阶</small> {s.name}</button>)}</div>
      </details>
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
    {Object.values(gear).some(item => item.armor) && <small data-fitting={body.type}>
      {body.type === 'teen' ? '少年体型沿用原有分件' :
        (body.sex === 'female' ? '成年女款' : '成年男款') + ' · ' + (body.type === 'regular' ? '常规体型' : '健壮体型') +
        (body.sex === 'female' && gear.feet?.heel ? ' · 靴跟 ' + gear.feet.heel + ' 厘米' : '')}
    </small>}
    <div className="gear-slots">{Object.keys(ids).map(key => <button key={key} aria-pressed={key === slot}
      onClick={() => change({ slot:key })} aria-label={slots[key]} title={gear[key]?.name}>
      {gear[key] ? <Icon item={gear[key]}/> : <span className="gear-icon"/>}
      <span><small>{slots[key]}</small><strong>{gear[key]?.name || '未装备'}</strong></span>
    </button>)}</div>
    <h3>{slots[slot]} · {candidates.length} 件 <button disabled={!gear[slot]}
      onClick={() => change({ gear:{ ...ids,[slot]:'' } })}>卸下{slots[slot]}</button></h3>
    <small>可自由试穿，游戏内须满足职业、等级及套装军衔要求。</small>
    <div className="gear-list" key={slot}>{candidates.map(item =>
      <button key={item.id} title={item.id} aria-pressed={gear[slot] === item} data-item={item.id}
        onClick={() => change({ gear:{ ...ids,[slot]:item.id } })}>
        <Icon item={item}/><span><strong>{item.name}</strong>
          <small>{qualities[item.quality]} · {item.requiredLevel} 级{item.set ? ' · ' + item.rank + '起' + (item.style ? ' · ' + item.style : '') : item.series ? ' · 职业装' : item.worn ? ' · 非套装' : ''}</small>
          <code>{item.id}</code></span>
      </button>)}</div>
  </div>;
  const main = gear.mainHand;
  return <Studio {...props} {...{ left,right }} title={main?.name || gear.offHand?.name || role.name}
    leftTitle="职业" rightTitle="换装" subtitle={role.name + ' · ' + (set ? set.name + '套装' : '分件搭配')}
    link={shareUrl({ view:'professions',kind,body:body.id,skill:action.id,...ids })}>
    <ProfessionStage {...{ body,gear,action,kind,playback }} steel={showSteel ? steel : undefined}/>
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
