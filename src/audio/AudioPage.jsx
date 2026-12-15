import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { api, parameters, read, save, useKey, useMemory } from '../lib/workspace.js';
import { professions, sounds } from '../lib/professions.js';
import AtlasNav from '../AtlasNav.jsx';
import { Check, LoaderCircle, Menu, RefreshCw, Search, X } from '../icons.jsx';
import { formatSize } from '../lib/assets.js';
import { afterTrack, categories, clipOf, filterTracks, initialSelection, timeLabel } from './library.js';
import { AudioPlayer } from './player.js';
import Glyph from './Glyph.jsx';
import Transport from './Transport.jsx';
import './audio.css';

function Filters({ tracks, category, search, onFilter, reload, job, chooseJob }) {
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
    <select aria-label="职业关联音效" value={job} onChange={e => chooseJob(e.target.value)}>
      <option value="">全部职业与场景</option>
      {Object.entries(professions).map(([id,name]) => <option key={id} value={id}>{name} · 关联音效</option>)}
    </select>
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
      {variant > 0 && <><dt>当前版本</dt><dd>{timeLabel(clipOf(track,variant).duration)}</dd></>}
      <dt>完整时长</dt><dd>{timeLabel(track.frames / track.sampleRate)}</dd>
      <dt>文件大小</dt><dd>{formatSize(track.bytes)}</dd>
      <dt>制作来源</dt><dd>{track.source}</dd>
      {track.credit && <><dt>原始采样</dt><dd>{track.credit}{track.sampleLicense === 'CC0' ? ' · CC0' : ''}</dd></>}
    </dl>
    <p className="sound-rights">© 人人大陆 · 人人Codex<br />项目作品适用《人人大陆》素材许可协议。{track.credit && '第三方采样保留原许可。'}</p>
  </>;
}

function Tracks({ list, selected, active, choose, variant, play }) {
  return <>
    <div className="sound-columns sound-labels"><span>试听</span><span>音轨名称</span><span>使用场景</span><span>版本</span><span>时长</span></div>
    {list.map(t => {
      const current = t === selected;
      const playing = current && active;
      const restart = t.file.endsWith('.wav');
      const v = current ? variant : 0;
      return <div className="sound-columns sound-row" key={t.id} aria-current={current}>
        <button className="row-play" aria-label={(playing ? restart ? '重播' : '暂停' : '播放') + t.title}
          onClick={() => play(t,v,playing && !restart)}>
          {playing && restart ? <RefreshCw size={14}/> : <Glyph name={playing ? 'pause' : 'play'} size={14}/>}
        </button>
        <button className="sound-row-title" aria-label={'选择' + t.title} onClick={() => choose(t,v)}>
          <span><strong>{t.title}</strong><small>{t.id}</small></span>
        </button>
        <span className="sound-scene" title={t.scene}>{t.scene.split(' · ')[0]}</span>
        <span className="sound-count">{t.variants.length > 1 ?
          <button aria-label={'对比' + t.title + '版本'} onClick={() => choose(t,v)}><b>{t.variants.length} 版</b></button> : '—'}</span>
        <span className="sound-length">{timeLabel(clipOf(t,v).duration)}</span>
        {current && t.variants.length > 1 && <div className="sound-versions inline-versions">
          {[0,...t.variants.map((_,i) => i+1)].map(n => <button key={n} aria-pressed={n === variant}
            onClick={() => play(t,n)}>{n ? '版本 ' + n : '全部试听'}</button>)}
        </div>}
      </div>;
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
  const query = parameters();
  const explicit = query.has('track') && !history.state?.atlasAudio;
  const [{ track, variant }, setSelection] = useState(() =>
    initialSelection(tracks,query.has('track') ? query : new URLSearchParams(read('audio.selected'))));
  const [player] = useState(() => new AudioPlayer());
  const [status, setStatus] = useState('idle');
  const [mode, setMode] = useMemory('audio.mode','auto');
  const [category, setCategory] = useMemory('audio.category',prev => !explicit && categories.includes(prev) ? prev : '');
  const [search, setSearch] = useMemory('audio.search',prev => !explicit && typeof prev === 'string' ? prev : '');
  const [job, setJob] = useMemory('audio.job',prev => {
    const value = explicit ? query.get('job') : prev;
    return Object.hasOwn(sounds,value) ? value : '';
  });
  const [sides, setSides] = useMemory('audio.panels',{ filters:true,details:true });
  const [panel, setPanel] = useState('');
  const scroll = useRef(null);
  const filtered = useMemo(() => filterTracks(job ? tracks.filter(t => sounds[job].includes(t.id)) : tracks,'',search),[tracks,job,search]);
  const list = useMemo(() => filterTracks(filtered,category,''),[filtered,category]);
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
    if (!explicit && read('audio.scroll',0)) scroll.current.scrollTop = read('audio.scroll',0);
    else if (track !== tracks[0]) {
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
    if (job) url.searchParams.set('job',job);
    else url.searchParams.delete('job');
    history.replaceState({ atlasAudio:true }, '', url);
    save('audio.selected',{ track:track.id, variant });
  }, [track, variant, job]);

  function select(next, v = 0, audition = true) {
    if (!audition && track === next && variant === v) return;
    player.select(next, v);
    setSelection({ track: next, variant: v });
    if (audition) player.play();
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
  });
  useKey((key, e) => {
    if (key === 'escape') close();
    else if (key === ' ' && !e.repeat) toggle();
    else if (key === 'r') select(track,variant);
    else if (key === 'arrowleft') skip(-1);
    else if (key === 'arrowright') skip(1);
    else if (key === '/') {
      if (matchMedia('(max-width:1060px)').matches) setPanel('filters');
      else setSides({ ...sides, filters:true });
      requestAnimationFrame(() => document.querySelector('.sound-search input')?.focus());
    } else return false;
    return true;
  });

  function filter(name, query, dismiss = false) {
    setCategory(name);
    setSearch(query);
    scroll.current.scrollTop = 0;
    if (dismiss) close();
  }
  return <>
    <AtlasNav>
      <button className="audio-desktop" aria-pressed={sides.filters} onClick={() => setSides({ ...sides, filters:!sides.filters })}>分类</button>
      <button className="audio-desktop" aria-pressed={sides.details} onClick={() => setSides({ ...sides, details:!sides.details })}>详情</button>
      <button className="audio-mobile" aria-label="打开音频分类" onClick={() => setPanel('filters')}><Menu size={20}/></button>
      <button className="audio-mobile" aria-label="打开素材详情" onClick={() => setPanel('details')}><Glyph name="info" size={21}/></button>
    </AtlasNav>
    <div className="sound-body" data-filters={sides.filters} data-details={sides.details}>
      {panel && <button className="sound-scrim" aria-label="关闭弹层" onClick={close} />}
      <Drawer side="filters" panel={panel} close={close}>
        <Filters tracks={filtered} {...{ category, search, reload, job }} onFilter={filter}
          chooseJob={value => { setJob(value); filter('','',true); }} />
      </Drawer>
      <main className="sound-main" ref={scroll} inert={!!panel} onScroll={e => save('audio.scroll',e.currentTarget.scrollTop)}>
        <section className="sound-hero">
          <p>人人大陆 · 游戏原声集</p>
          <h1>七桥之声</h1>
          <button disabled={!list.length} onClick={() => { setMode('list'); select(list[0]); }}>
            <Glyph name="play" size={14} />播放全部
          </button>
        </section>
        <div className="sound-list-heading">
          <h2>{category || professions[job] || '全部音轨'}<small>{list.length}</small></h2>
          {job && <button onClick={() => { setJob(''); filter('',''); }}>全部职业<X size={13}/></button>}
          {search && <button aria-label="清空搜索" onClick={() => filter(category, '')}><span>{search}</span><X size={14} /></button>}
          <button className="sound-filter-button" onClick={() => setPanel('filters')}><Search size={16} />搜索与筛选</button>
        </div>
        <Tracks {...{ list,active,variant }} selected={track} choose={(t,v) => select(t,v,false)}
          play={(t,v,pause) => pause ? player.pause() : t === track && t.file.endsWith('.mp3') ? toggle() : select(t,v)} />
        {!list.length && <div className="sound-none">未找到匹配音轨<button onClick={() => { setJob(''); filter('', ''); }}>清除筛选</button></div>}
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
      if (revision) await api('/api/reindex', { method:'POST', signal });
      const data = await api('/api/audio',{ signal });
      data.tracks.sort((a, b) => categories.indexOf(a.category) - categories.indexOf(b.category));
      if (!signal.aborted) setResult(data);
    }
    load().catch(error => { if (!signal.aborted) setResult({ error:error.message || '无法读取音频目录，请检查预览服务' }); });
    return () => controller.abort();
  }, [revision]);

  return <div className="sound-app">
    {result?.tracks?.length ? <Library tracks={result.tracks} reload={reload} /> : <>
      <AtlasNav/>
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
