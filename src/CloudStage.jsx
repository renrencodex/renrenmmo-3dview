import { useEffect, useRef, useState } from 'react';
import { connectStream, trackVideo } from './lib/cloud.js';
import { read, save } from './lib/workspace.js';
import StageView from './StageView.jsx';

export default function CloudStage({ mode, asset, poster, gameView, groundPreview, look, playback, switchMode, initialView, cloud }) {
  const [attempt,retry] = useState(0);
  const [status,setStatus] = useState(null);
  const [playing,setPlaying] = useState(false);
  const [error,setError] = useState('');
  const [locked,setLocked] = useState(false);
  const [transport,setTransport] = useState('');
  const access = useRef(location.hash.startsWith('#invite=') ? location.hash.slice(8) : '');
  const videoRef = useRef(null);
  const stream = useRef(null);
  const [start] = useState(() => {
    if (initialView) return initialView;
    const saved = read('cloud.view.' + mode);
    const key = mode + '.' + (mode === 'asset' ? asset.previewPath : look.animation);
    return saved.key === key ? { ...saved,time:playback.paused ? saved.time : 0 } : null;
  });
  const view = useRef(start);
  const latest = useRef(null);
  const { paused, speed, loop, replayId, finishId } = playback;
  const selection = JSON.stringify({
    mode, look, path:asset?.path, game:mode === 'asset' ? !!asset?.gamePath && asset.gamePath === asset.previewPath : gameView,
    playback:{ paused, speed, loop, replayId, finishId },
  });
  useEffect(() => {
    latest.current = JSON.parse(selection);
    stream.current?.send('select',latest.current);
  },[selection]);

  useEffect(() => {
    setStatus(null);
    setPlaying(false);
    setError('');
    setLocked(false);
    setTransport('');
    if (location.hash.startsWith('#invite=')) history.replaceState(history.state,'',location.pathname+location.search);
    if (!cloud || !window.RTCPeerConnection) {
      setError(cloud ? '浏览器不支持 WebRTC，请切换到本地预览。' : '此服务未启用云端预览，可切换到本地预览。');
      return;
    }
    const video = videoRef.current;
    let cleanup;
    const initial = latest.current;
    const session = connectStream(video, (surface,protocol,prepared) => {
      access.current = '';
      setTransport(protocol);
      if (!prepared || initial !== latest.current) session.send('select',{ ...latest.current, view:view.current });
      cleanup = trackVideo(surface,session.send);
    }, message => {
      if (message.type === 'locked') {
        access.current = '';
        setLocked(message.value ? '访问码无效，请检查后重试。' : '请输入访问码，连接图鉴渲染服务。');
      }
      if (message.type === 'playing') setPlaying(true);
      if (message.type === 'status') setStatus(message.value);
      if (message.type === 'view') view.current = message.value;
      if (message.type === 'error') setError(message.value);
    },setError,access.current,{ ...initial,view:view.current });
    if (!session) return;
    stream.current = session;
    // 只保存最近的镜头和进度。后退时浏览器可能重新载入页面，也可能直接恢复缓存。
    function leave() {
      if (view.current) save('cloud.view.' + mode,view.current);
      session.close();
    }
    const resume = event => { if (event.persisted) retry(n => n + 1); };
    window.addEventListener('pagehide',leave);
    window.addEventListener('pageshow',resume);
    return () => {
      window.removeEventListener('pagehide',leave);
      window.removeEventListener('pageshow',resume);
      cleanup?.();
      session.close();
      stream.current = null;
    };
  },[attempt,cloud,mode]);

  function command(type,value) {
    if (type === 'retry' && error) retry(n => n+1);
    else stream.current?.send(type,value);
  }
  const connecting = !status || !playing;
  const state = { ...status, transport, modelVisible:true, error:error || status?.error, offline:!!error,
    retryable:cloud && !!window.RTCPeerConnection,
    loading:!locked && !error && !status?.error && (connecting || status?.loading) };
  return <StageView {...{ mode,asset,poster,gameView,groundPreview,playback,state,command,connecting }}
      switchMode={() => switchMode(view.current)} remote sample={() => view.current?.time || 0}>
    <video className="cloud-video" aria-label="云端模型预览" ref={videoRef} autoPlay playsInline muted
      onPlaying={() => setPlaying(true)}/>
    {locked && <form className="cloud-access" aria-label="云端串流" onSubmit={event => {
      event.preventDefault();
      access.current = event.currentTarget.elements.code.value.trim();
      retry(n => n+1);
    }}>
      <h2>云端串流</h2>
      <p role="status">{locked}</p>
      <input name="code" type="password" aria-label="云端访问码" placeholder="访问码"
        autoComplete="off" maxLength={128} required/>
      <button type="submit">连接云端</button>
    </form>}
  </StageView>;
}
