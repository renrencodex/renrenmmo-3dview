const icons = {
  全部素材: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  背景音乐: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 6a6 6 0 0 0-6 6m6 6a6 6 0 0 0 6-6"/></>,
  战斗音乐: <><ellipse cx="12" cy="11" rx="9" ry="3"/><path d="M3 11v6c0 4 18 4 18 0v-6M6 18l3-4 3 6 3-6 3 4M8 9 3 3m12 6 5-7"/></>,
  事件音乐: <path d="M9 5l2.4 6.5L18 14l-6.6 2.4L9 23l-2.4-6.6L1 14l5.6-2.5L9 5Zm9-4v7m-3-3h7"/>,
  环境音效: <path d="M3 21 16 8M5 19C-1 7 13 6 20 3c2 12-2 20-15 16Z"/>,
  战斗音效: <path d="M16 6 4 3l1 5 11 11m4 2-4-4m-2 3 5-5M4 21l4-4m-3-2 5 5M14 8l5-5 2 1-1 5-5 5m-6 0-3 3"/>,
  移动音效: <><path d="M4 13q-4-9 2-10c4-1 5 6 4 10l-6 .5Zm1 3 5-.5v2c-2 4-5 2-5-1Zm9 0c-1-5-1-11 3-11s5 7 2 12l-5-1Zm0 3 5 1c-1 4-5 3-5-1Z"/></>,
  法术音效: <path d="m3 19 13-13 3 3L6 22zM13 9l3 3m2-10v2m2 1 2-2m-2 10 2 1M5 5h5M7.5 2.5v5"/>,
  物品音效: <path d="M4 8h16l1 12H3L4 8Zm4 1V6a4 4 0 0 1 8 0v3M9 14h6"/>,
  界面音效: <><rect x="2.5" y="4" width="19" height="16" rx="2"/><path d="M3 9h18M9 9v11"/></>,
  怪物音效: <><path d="M5 17c0-2 4-6 7-6s7 4 7 6c0 6-4 3-7 3s-7 3-7-3Z"/>{[3,9,15,21].map((x,i)=><ellipse key={x} cx={x} cy={i===0||i===3?10:5} rx="1.6" ry="2.6"/>)}</>,
  综合试听: <path d="M3 10v4m4-8v12m5-15v18m5-14v10m4-8v6"/>,
  link: <path d="m10 14 4-4m-4-3 3.5-3.5a5 5 0 1 1 7 7L17 14m-3 3-3.5 3.5a5 5 0 0 1-7-7L7 10"/>,
  play: <path d="M6 4q0-2 2-1l13 8q1.5 1 0 2L8 21q-2 1-2-1Z" fill="currentColor" stroke="none"/>,
  pause: <path strokeWidth="4.6" strokeLinecap="butt" d="M8 4v16M16 4v16"/>,
  stop: <rect x="5" y="5" width="14" height="14" rx="1.5" fill="currentColor" stroke="none"/>,
  prev: <path fill="currentColor" d="M6 5v14M19 5 8 12l11 7Z"/>,
  next: <path fill="currentColor" d="M18 5v14M5 5l11 7-11 7Z"/>,
  speaker: <path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>,
  mute: <path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>,
  repeat: <path d="M4 10V8a3 3 0 0 1 3-3h12l-3-3m3 3-3 3m4 6v2a3 3 0 0 1-3 3H5l3 3m-3-3 3-3"/>,
  list: <path d="M3 6h18M3 12h10M3 18h8m5-5 6 4-6 4Z"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.5"/></>,
};

export default function Glyph({ name, size = 18 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}
