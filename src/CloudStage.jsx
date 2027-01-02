import { useEffect, useRef, useState } from 'react';
import { connectStream, trackVideo } from './lib/cloud.js';
import { read, save } from './lib/workspace.js';
import StageView from './StageView.jsx';

export default function CloudStage({ mode, asset, poster, gameView, groundPreview, look, playback, switchMode, initialView, cloud }) {
  const [attempt,retry] = useState(0);
  const [status,setStatus] = useState(null);
  const [playing,setPlaying] = useState(false);
  const [error,setError] = useState('');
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
    if (!cloud || !window.RTCPeerConnection) {
      setError(cloud ? '浏览器不支持 WebRTC，请切换到本地预览。' : '此服务未启用云端预览，可切换到本地预览。');
      return;
    }
    const video = videoRef.current;
    let cleanup;
    const session = connectStream(video, () => {
      session.send('select',{ ...latest.current, view:view.current });
      cleanup = trackVideo(video,session.send);
    }, message => {
      if (message.type === 'status') setStatus(message.value);
      if (message.type === 'view') view.current = message.value;
      if (message.type === 'error') setError(message.value);
    },setError);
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
  const state = { ...status, modelVisible:true, error:error || status?.error, offline:!!error,
    retryable:cloud && !!window.RTCPeerConnection,
    loading:!error && !status?.error && (connecting || status?.loading) };
  return <StageView {...{ mode,asset,poster,gameView,groundPreview,playback,state,command,connecting }}
      switchMode={() => switchMode(view.current)} remote sample={() => view.current?.time || 0}>
    <video className="cloud-video" aria-label="云端模型预览" ref={videoRef} autoPlay playsInline muted
      onPlaying={() => setPlaying(true)}/>
  </StageView>;
}
