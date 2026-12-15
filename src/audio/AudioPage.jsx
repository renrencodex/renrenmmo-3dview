import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import AtlasNav from '../AtlasNav.jsx';
import { Check, LoaderCircle, Menu, RefreshCw, Search, X } from '../icons.jsx';
import { formatSize } from '../lib/assets.js';
import { afterTrack, categories, filterTracks, initialSelection, timeLabel } from './library.js';
import { AudioPlayer } from './player.js';
import Glyph from './Glyph.jsx';
import Transport from './Transport.jsx';
import './audio.css';

function Filters({ tracks, category, search, onFilter, reload }) {
  const counts = useMemo(() => {
    const totals = new Map([['', tracks.length]]);
    for (const t of tracks) totals.set(t.category, (totals.get(t.category) ?? 0) + 1);
    return totals;
  }, [tracks]);
  function option(name) {
    const label = name || '全部素材';
    return <button key={name} type="button" aria-pressed={category === name} onClick={() => onFilter(name, search, true)}>
      <Glyph name={label} /><span>{label}</span><small>{counts.get(name) ?? 0}</small>
    </button>;
  }
  return <>
    <div className="sound-heading">
      <h2>音频分类</h2>
      <button title="重新扫描素材目录" aria-label="重新扫描素材目录" onClick={reload}><RefreshCw size={16} /></button>
    </div>
    <label className="sound-search">
      <Search size={17} />
      <input type="search" aria-label="搜索音乐与音效" placeholder="搜索音轨、ID 或场景" value={search}
        onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) onFilter(category, search, true); }}
        onChange={e => onFilter(category, e.target.value)} />
    </label>
    <nav aria-label="音频分类" className="sound-filters">
      {option('')}
      <h3>音乐</h3>{categories.slice(0, 3).map(option)}
      <h3>音效</h3>{categories.slice(3, -1).map(option)}
      <h3>选段</h3>{option(categories.at(-1))}
    </nav>
  </>;
}

function Details({ track, variant, select }) {
  const [copied, setCopied] = useState('');
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(''), 2200);
    return () => clearTimeout(timer);
  }, [copied]);

  async function share() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopied('链接已复制');
    } catch {
      setCopied('请复制地址栏链接');
    }
  }

  return <>
    <div className="sound-heading">
      <h2>素材详情</h2>
      <button aria-label="复制试听链接" title="复制试听链接" onClick={share}>
        <span role="status">{copied}</span>{copied ? <Check size={16} /> : <Glyph name="link" size={17} />}
      </button>
    </div>
    <div className="sound-art" aria-hidden="true"><div /></div>
    <div className="sound-name">
      <span>{track.category}</span>
      <h3>{track.title}</h3>
      <p>{track.scene}</p>
    </div>
    {track.variants.length > 1 && <div className="sound-versions" role="group" aria-label="试听版本">
      {[0, ...track.variants.map((_, i) => i + 1)].map(v =>
        <button key={v} aria-pressed={variant === v} onClick={() => select(track, v)}>{v ? '版本 ' + v : '全部试听'}</button>)}
    </div>}
    <dl className="sound-meta">
      <dt>素材 ID</dt><dd>{track.id}</dd>
      <dt>试听文件</dt><dd>{track.file}</dd>
      <dt>游戏引用</dt><dd>{track.gameRef}</dd>
      <dt>音频格式</dt><dd>{track.file.split('.').pop().toUpperCase()} · {track.sampleRate / 1000} kHz · {track.channels === 2 ? '立体声' : '单声道'}</dd>
      <dt>时长</dt><dd>{timeLabel(track.frames / track.sampleRate)}</dd>
      <dt>文件大小</dt><dd>{formatSize(track.bytes)}</dd>
      <dt>制作来源</dt><dd>{track.source}</dd>
      {track.credit && <><dt>原始采样</dt><dd>{track.credit} · CC0</dd></>}
    </dl>
    <p className="sound-rights">© 人人大陆 · 人人Codex<br />项目作品适用《人人大陆》素材许可协议。{track.credit && '第三方采样保留原许可。'}</p>
  </>;
}

function Tracks({ list, selected, active, choose }) {
  return <>
    <div className="sound-columns sound-labels"><span>#</span><span>音轨名称</span><span>使用场景</span><span>版本</span><span>时长</span></div>
    {list.map((t, i) => {
      const current = t === selected;
      const playing = current && active;
      return <button className="sound-columns sound-row" key={t.id} aria-current={current}
        aria-label={(playing ? '暂停' : '播放') + t.title} onClick={() => choose(t)}>
        <span className="sound-row-index">{String(i + 1).padStart(2, '0')}</span>
        <span className="sound-row-title">
          <span className="row-play"><Glyph name={playing ? 'pause' : 'play'} size={13} /></span>
          <span><strong>{t.title}</strong><small>{t.id}</small></span>
        </span>
        <span className="sound-scene" title={t.scene}>{t.scene.split(' · ')[0]}</span>
        <span className="sound-count">{t.variants.length > 1 ? <b>{t.variants.length} 版</b> : '—'}</span>
        <span className="sound-length">{timeLabel(t.frames / t.sampleRate)}</span>
      </button>;
    })}
  </>;
}

function Drawer({ side, panel, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (panel === side) ref.current.querySelector('.sound-close')?.focus();
  }, [panel, side]);
  return <aside ref={ref} className={'sound-panel ' + side + (panel === side ? ' open' : '')}>
    <button className="sound-close" onClick={close} aria-label="关闭侧栏"><X size={18} /></button>
    {children}
  </aside>;
}

function Library({ tracks, reload }) {
  const [{ track, variant }, setSelection] = useState(() => initialSelection(tracks, location.search));
  const [player] = useState(() => new AudioPlayer());
  const [status, setStatus] = useState('idle');
  const [mode, setMode] = useState('auto');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [panel, setPanel] = useState('');
  const scroll = useRef(null);
  const list = useMemo(() => filterTracks(tracks, category, search), [tracks, category, search]);
  const active = status === 'playing' || status === 'loading';
  const close = () => setPanel('');

  useEffect(() => {
    const desktop = matchMedia('(min-width: 1061px)');
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, []);

  useLayoutEffect(() => {
    player.onChange = setStatus;
    player.select(track, variant);
    if (track !== tracks[0]) {
      scroll.current.querySelector('[aria-current=true]')?.scrollIntoView({ block: 'center' });
    }
    const leave = () => player.stop();
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      player.onChange = null;
      player.dispose();
    };
  }, [player]);

  useEffect(() => {
    const url = new URL(location.href);
    url.searchParams.set('track', track.id);
    if (variant) url.searchParams.set('variant', variant);
    else url.searchParams.delete('variant');
    history.replaceState(null, '', url);
  }, [track, variant]);

  function select(next, v = 0) {
    player.select(next, v);
    setSelection({ track: next, variant: v });
    player.play();
  }
  function follow(next) {
    select(next, next === track ? variant : 0);
    scroll.current?.querySelectorAll('.sound-row')[list.indexOf(next)]?.scrollIntoView({ block: 'nearest' });
  }
  function skip(delta) {
    const i = list.indexOf(track);
    if (list.length) follow(list[i < 0 ? (delta > 0 ? 0 : list.length - 1) : (i + delta + list.length) % list.length]);
  }
  function toggle() {
    if (active) player.pause();
    else player.play();
  }
  useLayoutEffect(() => {
    player.onEnd = () => {
      const next = afterTrack(list, track, mode);
      if (next) follow(next);
    };
    function onKey(e) {
      if (e.key === 'Escape') close();
      if (e.code !== 'Space' || e.repeat || e.target.closest('input,select,textarea,button,a,[contenteditable]')) return;
      e.preventDefault();
      toggle();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function filter(name, query, dismiss = false) {
    setCategory(name);
    setSearch(query);
    scroll.current.scrollTop = 0;
    if (dismiss) close();
  }
  return <>
    <header className="topbar">
      <button className="mobile-menu" aria-label="打开音频分类" onClick={() => setPanel('filters')}><Menu size={20} /></button>
      <AtlasNav audio />
      <div className="topbar-spacer" />
      <div className="source-status"><span className="status-dot" /> 本地音频库 <strong>{tracks.length}</strong> 条音轨</div>
      <button className="mobile-panel-button" aria-label="打开素材详情" onClick={() => setPanel('details')}><Glyph name="info" size={21} /></button>
    </header>
    <div className="sound-body">
      {panel && <button className="sound-scrim" aria-label="关闭弹层" onClick={close} />}
      <Drawer side="filters" panel={panel} close={close}>
        <Filters {...{ tracks, category, search, reload }} onFilter={filter} />
      </Drawer>
      <main className="sound-main" ref={scroll} inert={!!panel}>
        <section className="sound-hero">
          <p>人人大陆 · 游戏原声集</p>
          <h1>七桥之声</h1>
          <button disabled={!list.length} onClick={() => { setMode('list'); select(list[0]); }}>
            <Glyph name="play" size={14} />播放全部
          </button>
        </section>
        <div className="sound-list-heading">
          <h2>{category || '全部音轨'}<small>{list.length}</small></h2>
          {search && <button aria-label="清空搜索" onClick={() => filter(category, '')}><span>{search}</span><X size={14} /></button>}
          <button className="sound-filter-button" onClick={() => setPanel('filters')}><Search size={16} />搜索与筛选</button>
        </div>
        <Tracks list={list} selected={track} active={active} choose={t => t === track ? toggle() : select(t)} />
        {!list.length && <div className="sound-none">未找到匹配音轨<button onClick={() => filter('', '')}>清除筛选</button></div>}
      </main>
      <Drawer side="details" panel={panel} close={close}>
        <Details key={track.id} {...{ track, variant, select }} />
      </Drawer>
    </div>
    <Transport {...{ track, variant, player, active, status, mode, setMode, skip, toggle }}
      canSkip={list.length > 0} details={() => setPanel('details')} />
  </>;
}

export default function AudioPage() {
  const [result, setResult] = useState(null);
  const [revision, refresh] = useState(0);
  const reload = () => { setResult(null); refresh(n => n + 1); };
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load() {
      if (revision && !(await fetch('/api/reindex', { method: 'POST', signal })).ok) throw Error();
      const response = await fetch('/api/audio', { signal });
      if (!response.ok) throw Error();
      const data = await response.json();
      data.tracks.sort((a, b) => categories.indexOf(a.category) - categories.indexOf(b.category));
      if (!signal.aborted) setResult(data);
    }
    load().catch(() => { if (!signal.aborted) setResult({ error: '无法读取音频目录，请检查预览服务' }); });
    return () => controller.abort();
  }, [revision]);

  return <div className="sound-app">
    {result?.tracks?.length ? <Library tracks={result.tracks} reload={reload} /> : <>
      <header className="topbar"><AtlasNav audio /></header>
      <main className="sound-message">
        {!result ? <><LoaderCircle className="spin" />正在加载音频目录…</> : <>
          <Glyph name="综合试听" size={36} /><h2>{result.error || '暂无音轨'}</h2>
          <p>请按项目说明生成或部署试听包，再重新扫描素材目录。</p>
          <code>python scripts/audio/preview.py --game /游戏仓库绝对路径</code>
          <button onClick={reload}><RefreshCw size={16} />重新扫描</button>
        </>}
      </main>
    </>}
  </div>;
}
