import { useEffect, useMemo, useRef, useState } from 'react';
import { LoaderCircle } from '../icons.jsx';
import { useMemory } from '../lib/workspace.js';
import Glyph from './Glyph.jsx';
import { clipOf, timeLabel } from './library.js';

function Control({ label, icon, children, ...props }) {
  return <button type="button" {...props} title={label} aria-label={label}>{children || <Glyph name={icon} />}</button>;
}

function Timeline({ track, variant, player, status }) {
  const { duration, peaks } = useMemo(() => clipOf(track, variant), [track, variant]);
  const [position, setPosition] = useState(0);
  const resume = useRef(false);
  const waveform = useMemo(() => peaks.map((p, i) => {
    const h = Math.max(1.3, 19 * p / 255);
    return 'M' + (i + 0.5) + ' ' + (20 - h) + 'v' + (h * 2);
  }).join(''), [peaks]);
  useEffect(() => {
    let frame;
    function update() {
      setPosition(player.position);
      if (status === 'playing') frame = requestAnimationFrame(update);
    }
    update();
    return () => cancelAnimationFrame(frame);
  }, [player, status]);

  function onRelease() {
    if (resume.current) player.play();
    resume.current = false;
  }
  const elapsed = Math.min(duration, position);
  const progress = (100 * elapsed / duration) + '%';
  const format = sec => duration >= 10 ? Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2,'0') : timeLabel(sec);
  return <div className="sound-time">
    <time>{format(elapsed)}</time>
    <div className="sound-wave" style={{ '--progress': progress }}>
      <svg viewBox={'0 0 ' + peaks.length + ' 40'} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="wave-progress">
            <stop offset={progress} stopColor="#ecc988" />
            <stop offset={progress} stopColor="#657b70" />
          </linearGradient>
        </defs>
        <path d={waveform} stroke="url(#wave-progress)" strokeWidth=".65" />
      </svg>
      <input type="range" aria-label="播放进度" min="0" max={duration} step="any" value={elapsed}
        aria-valuetext={format(elapsed) + ' / ' + format(duration)}
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId);
          resume.current = player.status === 'playing';
          if (resume.current) player.pause();
        }}
        onPointerUp={onRelease} onPointerCancel={onRelease}
        onChange={e => {
          player.seek(Number(e.target.value));
          setPosition(player.offset);
        }} />
    </div>
    <time>{format(duration)}</time>
  </div>;
}

export default function Transport({ track, variant, player, active, status, mode, setMode, skip, toggle, canSkip, details }) {
  const [volume, setVolume] = useMemory('audio.volume',player.volume);
  const [muted, setMuted] = useMemory('audio.muted',false);
  useEffect(() => { player.setVolume(muted ? 0 : volume); }, [player, volume, muted]);
  const silent = muted || volume === 0;
  const summary = <><span className="sound-tile"><Glyph name="综合试听" size={24} /></span>
    <span><strong>{track.title}</strong><small>{status === 'error' ? '播放失败，点击播放重试' :
      track.category + (variant ? ' · 版本 ' + variant : ' · ' + track.id)}</small></span></>;
  return <footer className="sound-transport">
    <div className="sound-current" aria-live="polite" data-status={status}>
      <div>{summary}</div>
      <button aria-label="查看当前音轨详情与版本" onClick={details}>{summary}<Glyph name="info" size={15} /></button>
    </div>
    <div className="sound-keys">
      <Control label="停止" icon="stop" onClick={() => player.stop()} />
      <Control label="上一首" icon="prev" disabled={!canSkip} onClick={() => skip(-1)} />
      <Control label={active ? '暂停' : '播放'} className="sound-play" onClick={toggle}>
        {status === 'loading' ? <LoaderCircle size={21} className="spin" /> : <Glyph name={active ? 'pause' : 'play'} size={21} />}
      </Control>
      <Control label="下一首" icon="next" disabled={!canSkip} onClick={() => skip(1)} />
    </div>
    <Timeline key={track.id + ':' + variant} {...{ track, variant, player, status }} />
    <div className="sound-options">
      <Control label="单曲循环" icon="repeat" aria-pressed={mode === 'one'} onClick={() => setMode(mode === 'one' ? 'auto' : 'one')} />
      <Control label="列表循环" icon="list" aria-pressed={mode === 'list'} onClick={() => setMode(mode === 'list' ? 'auto' : 'list')} />
      <Control label={silent ? '取消静音' : '静音'} icon={silent ? 'mute' : 'speaker'}
        onClick={() => { if (!volume) setVolume(.7); setMuted(!silent); }} />
      <input aria-label="音量" type="range" min="0" max="1" step=".01" value={muted ? 0 : volume}
        style={{ '--volume': (muted ? 0 : volume * 100) + '%' }}
        onChange={e => { setVolume(Number(e.target.value)); setMuted(false); }} />
    </div>
  </footer>;
}
