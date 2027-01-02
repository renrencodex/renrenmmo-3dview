import { useEffect, useMemo, useRef, useState } from 'react';
import { LocalStage } from './ViewerStage.jsx';
import { localDescription, monitorConnection, rendererBridge } from './lib/cloud.js';
import { api } from './lib/workspace.js';
import { actionList, characterStageProps, currentMotion, fitBody } from './lib/wardrobe.js';

// 只传选择和播放状态，所有资源路径、材质和动作定义由渲染器从当前索引恢复。
async function selection(config, request, previous, signal) {
  const { mode,game,path,look } = request;
  const { paused,speed,loop,replayId,finishId } = request.playback;
  const playback = { paused:!!paused, loop:!!loop, speed:[.25,.5,.75,1,1.25,1.5,2].includes(speed) ? speed : 1,
    replayId:Number.isSafeInteger(replayId) ? replayId : 0, finishId:Number.isSafeInteger(finishId) ? finishId : 0 };
  if (mode === 'character') {
    const body = config.characters.find(item => item.id === look.id);
    if (!body || !Array.isArray(look.selection?.accessories) || look.selection.accessories.length > config.parts.length)
      throw Error();
    const clean = fitBody(config,look,body).look;
    const motion = currentMotion(config,clean);
    playback.label = actionList(config,body.id).find(clip => clip.name === clean.animation)?.label || clean.animation;
    return characterStageProps(config,clean,motion,playback,!!game && config.gamePreview);
  }
  if (mode !== 'asset' || typeof path !== 'string' || !path || path.length > 1024) throw Error();
  let asset = previous;
  if (asset?.path !== path) {
    const { items } = await api('/api/assets?' + new URLSearchParams({ path }),{signal});
    asset = items.find(item => item.path === path);
  }
  if (!asset || !/\.(glb|gltf|fbx|obj)$/i.test(asset.previewPath)) throw Error();
  return { mode, playback, lite:config.litePreview, materialMaps:config.materialMaps,
    asset:game && asset.gamePath ? { ...asset,previewPath:asset.gamePath } : asset, originalAsset:asset };
}

function resize(host, size) {
  if (!Array.isArray(size) || size.length !== 2 || !size.every(x => Number.isFinite(x) && x >= 1 && x <= 16384)) return;
  const scale = Math.min(1280/size[0],720/size[1],1.5);
  const [width,height] = size.map(v => Math.max(2,Math.floor(v * scale / 2) * 2));
  Object.assign(host.style,{width:width+'px',height:height+'px'});
}

// 同一个 canvas 在换装、切片段和选择别的素材时持续推流，不重新协商。
export default function CloudRenderer({ config }) {
  const host = useRef(null);
  const worker = useMemo(rendererBridge,[]);
  const [props,setProps] = useState({mode:'asset',playback:{paused:true,speed:1},lite:config.litePreview});
  useEffect(() => {
    let peer, stream, unwatch, pending, lastAsset;
    async function receive({data}) {
      if (typeof data !== 'string' || data.length > 16384) return;
      try {
        const {type,value} = JSON.parse(data);
        if (type === 'size') return resize(host.current,value);
        if (type !== 'select') return worker.command?.(type,value);
        pending?.abort();
        pending = new AbortController();
        const signal = pending.signal;
        const next = await selection(config,value,lastAsset,signal);
        if (signal.aborted) return;
        lastAsset = next.originalAsset;
        const view = value.view;
        if (view && Number.isFinite(view.time) && view.time >= 0 && view.time <= 3600 &&
            (view.clip == null || Number.isSafeInteger(view.clip) && view.clip >= 0) &&
            [view.position,view.target].every(p => Array.isArray(p) && p.length === 3 &&
              p.every(n => Number.isFinite(n) && Math.abs(n) < 10000))) next.initialView = view;
        setProps(next);
      } catch (error) {
        if (error.name !== 'AbortError') worker.error();
      }
    }
    window.atlasAnswer = async ({ offer,iceServers }) => {
      if (peer) throw Error('会话已建立');
      const canvas = host.current.querySelector('canvas');
      if (!canvas?.captureStream) throw Error('渲染端需要 WebGL 和 canvas 视频采集支持');
      peer = new RTCPeerConnection({iceServers});
      unwatch = monitorConnection(peer,window.atlasDisconnect);
      peer.ondatachannel = ({channel}) => {
        if (channel.label !== 'atlas') return channel.close();
        worker.attach(channel);
        channel.onmessage = receive;
        channel.onclose = window.atlasDisconnect;
      };
      await peer.setRemoteDescription(offer);
      stream = canvas.captureStream(30);
      const [track] = stream.getVideoTracks();
      track.contentHint = 'detail';
      const sender = peer.addTrack(track,stream);
      const answer = await localDescription(peer);
      const params = sender.getParameters();
      if (params.encodings.length) {
        params.degradationPreference = 'maintain-resolution';
        params.encodings[0].maxBitrate = 4_000_000;
        await sender.setParameters(params);
      }
      return answer;
    };
    return () => {
      delete window.atlasAnswer;
      pending?.abort();
      unwatch?.();
      stream?.getTracks().forEach(track => track.stop());
      peer?.close();
    };
  },[config,worker]);
  return <div ref={host} className="cloud-renderer"><LocalStage {...props} worker={worker}/></div>;
}
