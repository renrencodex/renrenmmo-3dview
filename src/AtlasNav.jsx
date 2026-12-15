import { Box, Layers3, Music } from './icons.jsx';

export default function AtlasNav({ audio = false, professions = false }) {
  return <>
    <div className="brand">
      <div className="brand-symbol"><Box size={19} strokeWidth={1.8} /></div>
      <div><strong>材质图鉴</strong><span>MATERIAL ATLAS</span></div>
    </div>
    <div className="topbar-divider" />
    <nav className="atlas-nav" aria-label="预览工作台">
      <a href="./" aria-current={!audio && !professions ? 'page' : undefined}><Layers3 size={16} />3D 素材</a>
      <a href="?view=professions" aria-current={professions ? 'page' : undefined}>职业装备</a>
      <a href="?view=audio" aria-current={audio ? 'page' : undefined}><Music size={16} />音乐与音效</a>
    </nav>
  </>;
}
