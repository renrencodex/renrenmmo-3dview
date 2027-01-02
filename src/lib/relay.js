// 直连不可用时复用渲染页面和控制协议。二进制消息的首字节区分图片、关键帧和差分帧。
const JPEG = 0, KEY = 1, DELTA = 2;

export function relayEncoder(socket) {
  let encoder, width, height, keyAt = 0, last = -Infinity, busy = false;
  let vp8 = !!(window.VideoEncoder && window.VideoFrame);
  function useImages() {
    vp8 = false;
    if (encoder && encoder.state !== 'closed') encoder.close();
  }
  function encoded(chunk) {
    if (socket.readyState !== WebSocket.OPEN) return;
    const packet = new Uint8Array(chunk.byteLength + 1);
    packet[0] = chunk.type === 'key' ? KEY : DELTA;
    chunk.copyTo(packet.subarray(1));
    socket.send(packet);
  }
  // WebGL 的默认绘图缓冲在合成后会清空，只采集刚完成渲染的帧。
  function draw(canvas) {
    const now = performance.now();
    if (socket.readyState !== WebSocket.OPEN || busy || socket.bufferedAmount > 196608 ||
        now - last < (vp8 ? 48 : 80) || canvas.width < 2 || canvas.height < 2) return;
    last = now;
    if (vp8) {
      try {
        if (!encoder || width !== canvas.width || height !== canvas.height) {
          encoder?.close();
          width = canvas.width;
          height = canvas.height;
          encoder = new VideoEncoder({output:encoded,error:useImages});
          encoder.configure({codec:'vp8',width,height,bitrate:2200000,framerate:20,latencyMode:'realtime'});
          keyAt = 0;
        }
        if (encoder.encodeQueueSize > 1) return;
        const frame = new VideoFrame(canvas,{timestamp:Math.round(now*1000)});
        const keyFrame = now >= keyAt;
        try { encoder.encode(frame,{keyFrame}); }
        finally { frame.close(); }
        if (keyFrame) keyAt = now+2000;
        return;
      } catch { useImages(); }
    }
    busy = true;
    canvas.toBlob(blob => {
      busy = false;
      if (blob && socket.readyState === WebSocket.OPEN) socket.send(new Blob([Uint8Array.of(JPEG),blob]));
    },'image/jpeg',.82);
  }
  return { draw,useImages,close:useImages };
}

export function relayPlayer(video,socket,playing,fail) {
  const canvas = document.createElement('canvas');
  canvas.className = video.className;
  canvas.setAttribute('aria-label','云端模型预览');
  video.hidden = true;
  video.after(canvas);
  const context = canvas.getContext('2d',{alpha:false});
  let decoder, fallback = false, active = true, shown = false, decoding = false, pending;
  function paint(frame,width,height) {
    if (active) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      context.drawImage(frame,0,0);
      if (!shown) { shown = true; playing(); }
    }
    frame.close();
  }
  function useImages() {
    if (fallback || !active) return;
    fallback = true;
    if (decoder && decoder.state !== 'closed') decoder.close();
    if (socket.readyState === WebSocket.OPEN) socket.send('{"type":"imageFrames"}');
  }
  async function image(bytes) {
    if (decoding) { pending = bytes; return; }
    decoding = true;
    try {
      const bitmap = await createImageBitmap(new Blob([bytes],{type:'image/jpeg'}));
      paint(bitmap,bitmap.width,bitmap.height);
    } catch { if (active) fail('浏览器无法解码云端画面。'); }
    finally {
      decoding = false;
      if (active && pending) {
        const next = pending;
        pending = null;
        image(next);
      }
    }
  }
  function frame(data) {
    const packet = new Uint8Array(data);
    if (packet[0] === JPEG) return image(packet.subarray(1));
    if (fallback) return;
    try {
      if (!decoder) {
        decoder = new VideoDecoder({output:f=>paint(f,f.displayWidth,f.displayHeight),error:useImages});
        decoder.configure({codec:'vp8',optimizeForLatency:true});
      }
      if (decoder.decodeQueueSize > 8) return useImages();
      decoder.decode(new EncodedVideoChunk({type:packet[0] === KEY ? 'key' : 'delta',
        timestamp:Math.round(performance.now()*1000),data:packet.subarray(1)}));
    } catch { useImages(); }
  }
  function close() {
    active = false;
    if (decoder && decoder.state !== 'closed') decoder.close();
    canvas.remove();
    video.hidden = false;
  }
  return { canvas,frame,close };
}
