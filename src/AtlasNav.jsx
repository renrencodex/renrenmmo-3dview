import { useRef } from 'react';
import { Box, Layers3, Music, ScanFace, CircleHelp, X } from './icons.jsx';
import { titles, view } from './lib/workspace.js';

const icons = { character: ScanFace, professions: Layers3, assets: Box, audio: Music };

export default function AtlasNav({ children }) {
  const help = useRef(null);
  return <header className="topbar">
    <div className="brand">
      <div className="brand-symbol"><Box size={19} strokeWidth={1.8} /></div>
      <div><strong>材质图鉴</strong><span>MATERIAL ATLAS</span></div>
    </div>
    <nav className="atlas-nav" aria-label="预览工作台">
      {Object.entries(titles).map(([id, title]) => {
        const Icon = icons[id];
        return <a key={id} href={id === 'character' ? './' : '?view=' + id} aria-current={id === view ? 'page' : undefined}>
          <Icon size={17} />{title}</a>;
      })}
    </nav>
    <div className="nav-tools">{children}
      <button title="操作帮助" aria-label="操作帮助" onClick={() => help.current.showModal()}><CircleHelp size={18}/></button>
    </div>
    <dialog ref={help} aria-label="操作帮助">
      <button className="close" onClick={() => help.current.close()} aria-label="关闭帮助"><X size={18}/></button>
      <h2>操作帮助</h2>
      <p>在画布上拖动旋转，滚轮或双指缩放，右键拖动平移。双击画布进入专注模式。</p>
      <p>手机上拖动面板顶端可调整高度，向下划动收起。底部导航可切换工作区。</p>
      <dl>{[['空格','播放或暂停'],['R','重播'],['← / →','上一个或下一个'],['F','专注预览'],['/','搜索'],['Esc','退出专注或关闭面板'],['Ctrl / ⌘ + Z','撤销搭配，加 Shift 重做']].map(([key,label]) =>
        <div key={key}><dt>{key}</dt><dd>{label}</dd></div>)}</dl>
      <p>在输入框或控件中优先使用原生键盘操作。切换工作区时，本标签页保留上次选择。</p>
    </dialog>
  </header>;
}
