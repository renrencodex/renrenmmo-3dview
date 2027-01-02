// 双方都在发送 SDP 前收集 ICE 候选，整次协商只用一个同源 HTTP 请求。
export async function localDescription(peer) {
  await peer.setLocalDescription();
  if (peer.iceGatheringState !== 'complete') await new Promise(resolve => {
    function done() {
      clearTimeout(timer);
      peer.removeEventListener('icegatheringstatechange',change);
      resolve();
    }
    function change() { if (peer.iceGatheringState === 'complete') done(); }
    const timer = setTimeout(done,4000);
    peer.addEventListener('icegatheringstatechange',change);
  });
  return peer.localDescription.toJSON();
}

export function monitorConnection(peer, stop) {
  let timer = setTimeout(stop,45000);
  peer.onconnectionstatechange = () => {
    if (peer.connectionState === 'connected') clearTimeout(timer);
    if (peer.connectionState === 'disconnected') {
      clearTimeout(timer);
      timer = setTimeout(stop,10000);
    }
    if (['closed','failed'].includes(peer.connectionState)) stop();
  };
  return () => { clearTimeout(timer); peer.onconnectionstatechange = null; };
}

// 弱网时每类消息只保留最新状态。通道恢复后补发，即使角色已暂停、没有下一帧也能结束加载。
export function rendererBridge() {
  let channel;
  const latest = new Map(), sent = new Map();
  function flush() {
    if (channel?.readyState !== 'open') return;
    for (const [type,message] of latest) {
      if (channel.bufferedAmount >= 65536) return;
      if (sent.get(type) === message) continue;
      channel.send(message);
      sent.set(type,message);
    }
  }
  function publish(type,value) {
    const message = JSON.stringify({type,value});
    if (latest.get(type) === message) return;
    latest.set(type,message);
    flush();
  }
  return {
    attach(data) {
      channel = data;
      sent.clear();
      channel.bufferedAmountLowThreshold = 32768;
      channel.onopen = channel.onbufferedamountlow = flush;
      flush();
    },
    status(state) {
      if (state.modelVisible || state.error) publish('status',state);
    },
    view(view) { if (view) publish('view',view); },
    error() { publish('error','当前预览选择不可用，请重新连接。'); },
  };
}

export function connectStream(video, ready, receive, failed) {
  const controller = new AbortController();
  let peer, session;
  try { peer = new RTCPeerConnection({ iceServers:[] }); }
  catch {
    failed('浏览器无法启动 WebRTC，请切换到本地预览。');
    return null;
  }
  const channel = peer.createDataChannel('atlas');
  const unwatch = monitorConnection(peer, () => fail());
  const firstFrame = setTimeout(() => fail('云端画面加载超时，请重试。'),45000);
  video.addEventListener('playing',() => clearTimeout(firstFrame),{ once:true,signal:controller.signal });
  function close() {
    if (controller.signal.aborted) return;
    controller.abort();
    // 标签页导航时 ICE 断线通知可能延迟。主动交还席位，异常断线仍由渲染端回收。
    if (session) fetch('/api/cloud/close',{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session}),keepalive:true,
    }).catch(() => {});
    clearTimeout(firstFrame);
    unwatch();
    channel.close();
    peer.close();
    video.srcObject = null;
  }
  function fail(error) {
    if (controller.signal.aborted) return;
    close();
    failed(error || '云端连接中断，请重试或切换到本地预览。');
  }
  peer.addTransceiver('video',{direction:'recvonly'});
  peer.ontrack = e => {
    video.srcObject = new MediaStream([e.track]);
    video.play().catch(() => fail('浏览器无法播放云端画面。'));
  };
  channel.onopen = ready;
  channel.onclose = () => fail();
  channel.onmessage = e => receive(JSON.parse(e.data));
  async function start() {
    const offer = await localDescription(peer);
    const response = await fetch('/api/cloud/offer', {
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(offer),signal:controller.signal,
    });
    const answer = await response.json();
    if (!response.ok) return fail(answer.error);
    session = answer.session;
    await peer.setRemoteDescription({type:answer.type,sdp:answer.sdp});
  }
  start().catch(() => fail('无法连接云端预览，请检查网络和 WebRTC 配置。'));
  function send(type, value) {
    if (channel.readyState !== 'open') return;
    if (type === 'gesture' && channel.bufferedAmount > 16384) return;
    channel.send(JSON.stringify({ type,value }));
  }
  return { close, send };
}

// 客户端与渲染端的像素尺寸不同。统一按视窗高度表示拖动距离。
export function trackVideo(video,send) {
  const pointers = new Map();
  const controller = new AbortController();
  const { signal } = controller;
  const listen = (event,handler) => video.addEventListener(event,handler,{signal,passive:false});
  listen('contextmenu',e => e.preventDefault());
  listen('wheel',e => {
    e.preventDefault();
    send('gesture',{ zoom: Math.exp(Math.max(-1, Math.min(1,e.deltaY * (e.deltaMode ? .04 : .001)))) });
  });
  listen('pointerdown',e => {
    video.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,e);
  });
  listen('lostpointercapture',e => pointers.delete(e.pointerId));
  listen('pointermove',e => {
    const previous = pointers.get(e.pointerId);
    if (!previous || !video.clientHeight) return;
    pointers.set(e.pointerId,e);
    const dx = (e.clientX - previous.clientX) / video.clientHeight;
    const dy = (e.clientY - previous.clientY) / video.clientHeight;
    const other = [...pointers.values()].find(item => item.pointerId !== e.pointerId);
    if (other) {
      const distance = p => Math.max(1,Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY));
      send('gesture',{ pan:true,dx:dx/2,dy:dy/2,zoom:distance(previous)/distance(e) });
    } else send('gesture',{ pan:!!(e.buttons & 2) || e.ctrlKey,dx,dy });
  });
  const resize = () => send('size',[video.clientWidth,video.clientHeight]);
  const observer = new ResizeObserver(resize);
  observer.observe(video);
  return () => { controller.abort(); observer.disconnect(); };
}

export function moveCamera({ controls,renderer }, value) {
  const { dx,dy,pan,zoom } = value || {};
  if (Number.isFinite(zoom)) controls.dollyIn(Math.min(3,Math.max(.3,zoom)));
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || Math.abs(dx) > 2 || Math.abs(dy) > 2) return;
  if (pan) {
    const height = renderer.domElement.clientHeight;
    controls.pan(dx*height,dy*height);
  } else {
    controls.rotateLeft(2*Math.PI*dx);
    controls.rotateUp(2*Math.PI*dy);
  }
}
