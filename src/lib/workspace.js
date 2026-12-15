import { useEffect, useLayoutEffect, useState } from 'react';

export function parameters() { return new URLSearchParams(location.search); }
export const view = ['assets', 'professions', 'audio'].find(v => parameters().get('view') === v) || 'character';
export const titles = { character: '人物搭配', professions: '职业装备', assets: '素材浏览', audio: '音乐与音效' };
const prefix = 'atlas.v2.';

export function read(key, fallback = {}) {
  try { return JSON.parse(sessionStorage.getItem(prefix + key)) ?? fallback; }
  catch { return fallback; }
}
export function save(key, data) {
  try { sessionStorage.setItem(prefix + key, JSON.stringify(data)); } catch { /* 隐私模式下仍可预览 */ }
}
export function useMemory(key, initial) {
  const [state, set] = useState(() => typeof initial === 'function' ? initial(read(key)) : read(key, initial));
  useLayoutEffect(() => save(key, state), [key, state]);
  return [state, set];
}
export function useScroll(key, version = '') {
  useLayoutEffect(() => {
    const element = document.querySelector('[data-scroll="' + key + '"]');
    if (!element) return;
    const previous = read('scroll.' + key);
    element.scrollTop = previous.version === version ? previous.top : 0;
    const store = () => save('scroll.' + key, { version, top: element.scrollTop });
    element.addEventListener('scroll', store);
    return () => element.removeEventListener('scroll', store);
  }, [key, version]);
}
export function useKey(handle) {
  useEffect(() => {
    function key(e) {
      if (e.defaultPrevented || e.isComposing || e.altKey || document.querySelector('dialog[open]')) return;
      if (e.key !== 'Escape' && e.target.closest('input,select,textarea,[contenteditable]')) return;
      if ([' ','Enter','ArrowLeft','ArrowRight'].includes(e.key) && e.target.closest('button,a,summary')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() !== 'z') return;
      if (handle(e.key.toLowerCase(), e)) e.preventDefault();
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [handle]);
}
export const versionError = '页面与服务版本不一致。请同步更新前端和预览服务，重启后刷新。';
export async function api(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw Error('服务请求失败（' + res.status + '）');
  if (!res.headers.get('content-type')?.includes('application/json')) throw Error(versionError);
  const data = await res.json();
  if (['/api/summary', '/api/reindex', '/api/audio'].includes(url) && data.apiVersion !== 2) throw Error(versionError);
  return data;
}
export function recent(items = [], path) {
  return [path, ...items.filter(p => p !== path)].slice(0, 12);
}
export function shareUrl(params) {
  return location.origin + location.pathname + '?' + new URLSearchParams(params);
}
