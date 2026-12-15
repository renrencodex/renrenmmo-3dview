import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const audio = new URLSearchParams(location.search).get('view') === 'audio';
if (audio) document.title = '七桥之声 · 音乐与音效 · 材质图鉴';
const App = React.lazy(() => audio ? import('./audio/AudioPage.jsx') : import('./App.jsx'));
createRoot(document.getElementById('root')).render(
  <React.StrictMode><React.Suspense fallback={null}><App /></React.Suspense></React.StrictMode>
);
