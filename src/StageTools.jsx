import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Focus, Pause, Play, RefreshCw, RotateCcw, SlidersHorizontal } from './icons.jsx';
import { read, save, useKey } from './lib/workspace.js';

export function restoreCamera(ctx, key, initialView) {
  ctx.cameraKey = key;
  const { position, target } = initialView?.cameraKey === key ? initialView : read('camera.' + key);
  if (![position,target].every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))) return;
  ctx.camera.position.fromArray(position);
  ctx.controls.target.fromArray(target);
  ctx.controls.update();
}
export function rememberCamera(ctx) {
  if (ctx?.cameraKey) save('camera.' + ctx.cameraKey, {
    position: ctx.camera.position.toArray(), target: ctx.controls.target.toArray(),
  });
}

const directions = { 正:[0,0,1], 背:[0,0,-1], 左:[-1,0,0], 右:[1,0,0], 顶:[0,1,.001] };
// 固定视角前结束上次拖动的惯性，避免低帧率时镜头继续滑动。
export function stopCameraInertia(controls) {
  if (!controls.enableDamping) return;
  controls.enableDamping = false;
  controls.update(0);
  controls.enableDamping = true;
}

export function pointCamera(ctx, side) {
  if (!ctx || !Object.hasOwn(directions,side)) return;
  const { camera, controls } = ctx;
  stopCameraInertia(controls);
  const distance = camera.position.distanceTo(controls.target);
  camera.position.fromArray(directions[side]).normalize().multiplyScalar(distance).add(controls.target);
  controls.update();
  rememberCamera(ctx);
}

export function StageTools({ context, reset, children, detail, command }) {
  const [auto, setAuto] = useState(false);
  const menu = useRef(null);
  useEffect(() => {
    const close = event => { if (!menu.current?.contains(event.target)) menu.current.open = false; };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  return <div className="stage-tools">
    <button title="重置视角" aria-label="重置视角" onClick={() => { reset(); rememberCamera(context?.current); }}><Focus size={17}/></button>
    <button title={auto ? '停止旋转' : '自动旋转'} aria-label="自动旋转" aria-pressed={auto} onClick={() => {
      if (command) command('auto',!auto);
      else if (context.current) context.current.controls.autoRotate = !auto;
      setAuto(!auto);
    }}><RefreshCw size={16}/></button>
    <details ref={menu}>
      <summary aria-label="视角与显示设置" title="视角与显示设置"><SlidersHorizontal size={17}/></summary>
      <div className="stage-options">
        <div className="choices directions">{Object.keys(directions).map(name =>
          <button key={name} onClick={() => command ? command('point',name) : pointCamera(context.current,name)}>{name}面</button>)}</div>
        {detail && <button onClick={detail}>聚焦装备</button>}
        {children}
      </div>
    </details>
  </div>;
}

export function Timeline({ playback, sample, seek, duration, finished, children, note, disabled }) {
  const { paused, speed, setSpeed, setPaused, replay, next, loop, setLoop, label } = playback;
  const [time, setTime] = useState(0);
  const [stepping, showSteps] = useState(false);
  const sampleRef = useRef(sample);
  const resume = useRef(false);
  sampleRef.current = sample;
  useEffect(() => {
    const tick = () => setTime(sampleRef.current() || 0);
    tick();
    const id = setInterval(tick, 50);
    return () => clearInterval(id);
  }, []);
  function toggle() { if (finished) replay(); else setPaused(!paused); }
  function step(amount) {
    setPaused(true);
    seek(Math.min(duration, Math.max(0, (sampleRef.current() || 0) + amount/30)));
  }
  useKey(key => {
    if (disabled) return false;
    if (key === 'escape' && stepping) showSteps(false);
    else if (key === ' ') toggle();
    else if (key === 'r') replay();
    else if (next && key === 'arrowleft') next(-1);
    else if (next && key === 'arrowright') next(1);
    else return false;
    return true;
  });
  const value = finished ? duration : Math.min(time, duration);
  const release = () => {
    if (resume.current) setPaused(false);
    resume.current = false;
  };
  const stopped = finished || paused;
  return <fieldset className="timeline" aria-label="动作播放" disabled={disabled}>
    <div className="timeline-top">
      {children || <strong title={label}>{label}</strong>}
      {note && <small>{note}</small>}
      <input type="range" min="0" max={duration || 1} step="any" value={value || 0} aria-label="动作进度"
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId);
          resume.current = !stopped;
          setPaused(true);
        }} onPointerUp={release} onPointerCancel={release}
        onChange={e => { const t = Number(e.target.value); setTime(t); seek(t); }}/>
      <time>{value.toFixed(2)} / {duration.toFixed(2)} s</time>
    </div>
    <div className="timeline-actions">
      {next && <button title="上一个动作" aria-label="上一个动作" onClick={() => next(-1)}><ChevronLeft size={17}/></button>}
      <button className="play" title={stopped ? '播放' : '暂停'} aria-label={stopped ? '播放' : '暂停'} onClick={toggle}>
        {stopped ? <Play size={15}/> : <Pause size={15}/>}</button>
      {next && <button title="下一个动作" aria-label="下一个动作" onClick={() => next(1)}><ChevronRight size={17}/></button>}
      <button title="重播动作" aria-label="重播动作" onClick={replay}><RotateCcw size={16}/></button>
      <button className="toggle-steps" aria-expanded={stepping} onClick={() => showSteps(!stepping)}>逐帧</button>
      <div className="step-actions" data-open={stepping}>
        <button className="step-frame" title="后退一帧" aria-label="后退一帧" onClick={() => step(-1)}>−1 帧</button>
        <button className="step-frame" title="前进一帧" aria-label="前进一帧" onClick={() => step(1)}>+1 帧</button>
      </div>
      <button aria-label="循环播放" aria-pressed={loop} onClick={() => setLoop(!loop)}>{loop ? '循环' : '单次'}</button>
      <select aria-label="播放速度" value={speed} onChange={e => setSpeed(Number(e.target.value))}>
        {[.25,.5,.75,1,1.25,1.5,2].map(speed => <option key={speed} value={speed}>{speed}×</option>)}
      </select>
      {playback.finish && <button className="finish" onClick={playback.finish}>收势</button>}
    </div>
  </fieldset>;
}
