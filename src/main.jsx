import React from 'react';
import { createRoot } from 'react-dom/client';
import { titles, view } from './lib/workspace.js';
import './styles.css';

const preview = new URLSearchParams(location.search).get('preview');
const isle = preview === 'iron-isle', siege = preview === 'siege';
document.title = (siege ? '北二桥攻防器械' : isle ? '铁心洲' : titles[view]) + ' · 人人大陆 · 材质图鉴';
const App = React.lazy(() => siege ? import('./SiegePreview.jsx') : isle ? import('./IslePreview.jsx') : view === 'audio' ? import('./audio/AudioPage.jsx') : import('./App.jsx'));

let pressing = false;
function resize() {
  const root = document.documentElement;
  if (pressing && root.hasAttribute('data-keyboard')) return;
  const height = window.visualViewport?.height || window.innerHeight;
  root.style.setProperty('--viewport', height + 'px');
  root.toggleAttribute('data-keyboard', document.activeElement?.matches('input[type=search]') &&
    (height < window.innerHeight - 100 || (height < 490 && matchMedia('(pointer: coarse)').matches)));
}
resize();
window.visualViewport?.addEventListener('resize', resize);
window.addEventListener('resize', resize);
document.addEventListener('focusin', resize);
// 点击候选项时，等点击事件结束再让键盘让出的空间重新参与布局。
document.addEventListener('pointerdown', () => { pressing = true; }, true);
for (const event of ['pointerup','pointercancel']) document.addEventListener(event, () => {
  pressing = false;
  if (document.documentElement.hasAttribute('data-keyboard')) setTimeout(resize,0);
}, true);
document.addEventListener('focusout', () => { if (!pressing) requestAnimationFrame(resize); });
createRoot(document.getElementById('root')).render(
  <React.StrictMode><React.Suspense fallback={<p className="status">正在进入图鉴…</p>}><App /></React.Suspense></React.StrictMode>
);
