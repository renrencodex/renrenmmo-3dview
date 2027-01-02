import { lazy, useEffect, useState } from 'react';
import AtlasNav from './AtlasNav.jsx';
import Character from './Character.jsx';
import { api, view } from './lib/workspace.js';

const CloudRenderer = lazy(() => import('./CloudRenderer.jsx'));
const Catalog = lazy(() => import('./Catalog.jsx'));
const Professions = lazy(() => import('./Professions.jsx'));

export default function App() {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [scan, setScan] = useState(0);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setError('');
    api(scan ? '/api/reindex' : '/api/summary', { signal: controller.signal, method: scan ? 'POST' : 'GET' })
      .then(data => {
        if (controller.signal.aborted) return;
        setSummary({ ...data, revision:scan });
      }).catch(e => { if (!controller.signal.aborted) setError(e.message); })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [scan]);
  const reload = () => setScan(n => n + 1);
  const Page = view === 'assets' ? Catalog : view === 'professions' ? Professions : Character;
  // 渲染端从首页启动，也要能为不含人物的素材库提供单模型预览。
  if (window.atlasRenderer && !error && summary?.config.cloudPreview) return <CloudRenderer config={summary.config}/>;
  if (!summary || error || (view === 'character' && !summary.config.characters.length)) return <>
    <AtlasNav/><main className="status">
      {error || (busy ? '正在读取素材目录…' : '未找到可用人物，请检查素材库。')}
      {!busy && <button onClick={reload}>重新扫描</button>}
    </main></>;
  return <Page key={summary.revision} summary={summary} config={summary.config} busy={busy} reload={reload}/>;
}
