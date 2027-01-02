import { useEffect, useRef, useState } from 'react';
import AtlasNav from './AtlasNav.jsx';
import { Box, ChevronLeft, ChevronRight, RefreshCw, X } from './icons.jsx';
import { assetUrl } from './lib/assets.js';
import { useKey, useMemory, view } from './lib/workspace.js';

export function Copy({ text, children, ...props }) {
  const [feedback, set] = useState('');
  useEffect(() => {
    if (!feedback) return;
    const id = setTimeout(() => set(''), 1800);
    return () => clearTimeout(id);
  }, [feedback]);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      set('已复制');
    } catch { window.prompt('请手动复制', text); }
  }
  return <button onClick={copy} {...props}>{feedback || children}</button>;
}

export function Thumb({ item, ...props }) {
  const src = item?.thumbnail || (item?.kind === 'image' && item.size < 1048576 ? item.path : '');
  const [failed, set] = useState('');
  return <span className="thumb" {...props}>
    {src && failed !== src ? <img alt="" src={assetUrl(src)} loading="lazy" onError={() => set(src)}/> : <Box size={18}/>}
  </span>;
}

export function Studio({ title, subtitle, left, right, children, tools, link, reload, busy, notice, onSearch,
  leftTitle = '选择', rightTitle = '详情', toolbar }) {
  const [panels, setPanels] = useMemory(view + '.panels', { left:true, right:true });
  const [sheet, setSheet] = useState('left');
  const [height, setHeight] = useState(42);
  const [focus, setFocus] = useState(false);
  const [full, setFull] = useState(false);
  const [hint, setHint] = useState('');
  const drag = useRef(null);
  const root = useRef(null);
  const touchLayout = () => matchMedia('(max-width: 1060px)').matches;
  useEffect(() => {
    const reveal = () => { setSheet('left'); setPanels(previous => ({ ...previous, left:true })); };
    window.addEventListener('atlas-edit',reveal);
    return () => window.removeEventListener('atlas-edit',reveal);
  }, []);
  function toggle(side) {
    setFocus(false);
    if (touchLayout()) setSheet(sheet === side ? '' : side);
    else setPanels({ ...panels, [side]: !panels[side] });
  }
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (root.current.requestFullscreen) root.current.requestFullscreen().catch(() => setFocus(true));
    else setFocus(!focus);
  }
  useEffect(() => {
    const update = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  useEffect(() => {
    if (!notice) return;
    setHint(notice.text);
    const timer = setTimeout(() => setHint(''), 2800);
    return () => clearTimeout(timer);
  }, [notice]);
  useKey(key => {
    if (key === 'f') setFocus(!focus);
    else if (key === 'escape') {
      const open = root.current.querySelector('details[open]');
      if (root.current.querySelector('.toggle-steps[aria-expanded=true]')) return false;
      if (open) open.open = false;
      else if (focus) setFocus(false);
      else if (touchLayout()) setSheet('');
      else return false;
    } else if (key === '/') {
      if (!onSearch && !root.current.querySelector('input[type=search]')) return false;
      onSearch?.();
      setFocus(false);
      setSheet('left');
      setPanels({ ...panels, left:true });
      requestAnimationFrame(() => root.current.querySelector('input[type=search]')?.focus());
    } else return false;
    return true;
  });
  function panel(side, label, content) {
    if (!content) return null;
    return <aside className={'panel ' + side} aria-label={label} data-open={panels[side]} data-sheet={sheet === side}>
      <div className="grip">
        <button aria-label="调整面板高度" onPointerDown={event => {
          drag.current = { y:event.clientY, height };
          event.currentTarget.setPointerCapture(event.pointerId);
        }} onPointerMove={event => {
          if (!drag.current) return;
          const delta = (drag.current.y - event.clientY) * 100 / root.current.clientHeight;
          setHeight(Math.max(24, Math.min(68, drag.current.height + delta)));
        }} onPointerCancel={() => { drag.current = null; }} onPointerUp={event => {
          if (!drag.current) return;
          const delta = event.clientY - drag.current.y;
          if (delta > 100 && height <= 32) { setSheet(''); setHeight(42); }
          else if (Math.abs(delta) < 4) setHeight(height > 50 ? 42 : 64);
          drag.current = null;
        }} onClick={e => { if (!e.detail) setHeight(height > 50 ? 42 : 64); }}><i/></button>
        <button aria-label="收起面板" onClick={() => setSheet('')}><X size={17}/></button>
      </div>
      {content}
    </aside>;
  }
  return <div ref={root} className={'studio ' + view + (focus ? ' focused' : '')} data-sheet={sheet}
    style={{ '--sheet': height + '%' }}>
    <AtlasNav>
      {tools}
      <Copy className="share" text={link} title="复制当前预览链接">复制链接</Copy>
      <button className="reload" title="重新扫描素材目录" aria-label="重新扫描素材目录" disabled={busy} onClick={reload}>
        <RefreshCw size={16} className={busy ? 'spin' : ''}/></button>
    </AtlasNav>
    <main className="workspace">
      {panel('left',leftTitle,left)}
      <section className="viewport" aria-label="素材预览">
        <div className="view-heading">
          <button className="side-button" onClick={() => toggle('left')} title={leftTitle}
            aria-label={'切换' + leftTitle}>{panels.left ? <ChevronLeft size={15}/> : <ChevronRight size={15}/>}<span>{leftTitle}</span></button>
          <div className="view-title"><strong>{title}</strong><small>{subtitle}</small></div>
          {toolbar}
          <button className="focus-toggle" onClick={() => setFocus(!focus)} title="专注模式 F">{focus ? '退出专注' : '专注'}</button>
          <button className="fullscreen" onClick={fullscreen} aria-label={full ? '退出全屏' : '全屏'} title={full ? '退出全屏' : '全屏'}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d={full ? 'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5':'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5'}/>
            </svg>
          </button>
          {right && <button className="side-button" onClick={() => toggle('right')} title={rightTitle} aria-label={'切换' + rightTitle}>
            <span>{rightTitle}</span>{panels.right ? <ChevronRight size={15}/> : <ChevronLeft size={15}/>}</button>}
        </div>
        <div className="view-body" onDoubleClick={e => {
          if (e.target.closest('canvas,.cloud-video,.image-preview')) setFocus(!focus);
        }}>{children}</div>
        {hint && <div className="toast" role="status">{hint}</div>}
      </section>
      {panel('right', rightTitle, right)}
    </main>
  </div>;
}
