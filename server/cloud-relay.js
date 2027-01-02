import { randomUUID } from 'node:crypto';
import { WebSocketServer } from 'ws';

// 只有已协商的会话可以切换传输。外部只收同源控制消息，画面必须来自本机渲染页。
// 会话标识和一次性渲染票据均在首条消息中传递，避免写入代理访问日志。
export function installRelay(server, admitted) {
  const clients = new WebSocketServer({ noServer:true,maxPayload:16384 });
  const workers = new WebSocketServer({ noServer:true,maxPayload:2 * 1024 * 1024 });
  const sessions = new Map(), pending = new Map();

  function upgrade(req,socket,head) {
    const internal = req.url === '/api/cloud/renderer';
    if (!internal && req.url !== '/api/cloud/relay') return;
    const allowed = internal
      ? ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(socket.remoteAddress) &&
        req.headers.origin === 'http://' + req.headers.host
      : admitted(req);
    if (!allowed) return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    const pool = internal ? workers : clients;
    if (pool.clients.size >= sessions.size + 2)
      return socket.end('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');
    pool.handleUpgrade(req,socket,head,ws => {
      const deadline = setTimeout(() => ws.terminate(),6000);
      ws.once('close',() => clearTimeout(deadline));
      ws.on('error',() => ws.terminate());
      ws.once('message',(data,binary) => {
        clearTimeout(deadline);
        if (binary || data.length > 128) return ws.close(1008);
        const key = data.toString();
        const session = (internal ? pending : sessions).get(key);
        if (!session || (internal ? session.worker : session.client)) return ws.close(1008);
        ws.once('close',session.stop);
        if (internal) {
          pending.delete(key);
          clearTimeout(session.timer);
          session.worker = ws;
          const client = session.client;
          client.on('message',(message,isBinary) => {
            if (isBinary || ws.bufferedAmount > 65536) return session.stop();
            ws.send(message,{binary:false});
          });
          ws.on('message',(message,isBinary) => {
            // 慢客户端限制在一小段缓冲内，避免丢掉视频的参考帧。
            if (client.bufferedAmount > 2 * 1024 * 1024) return session.stop();
            client.send(message,{binary:isBinary},() => {
              if (ws.isPaused && client.bufferedAmount < 65536) ws.resume();
            });
            if (client.bufferedAmount > 262144) ws.pause();
          });
          client.send('{"type":"relay"}');
        } else {
          session.client = ws;
          session.ticket = randomUUID();
          pending.set(session.ticket,session);
          session.timer = setTimeout(session.stop,8000);
          session.page.evaluate(ticket => window.atlasRelay(ticket),session.ticket).catch(session.stop);
        }
      });
    });
  }
  server.on('upgrade',upgrade);
  const heartbeat = setInterval(() => {
    for (const ws of clients.clients) {
      if (ws.awaitingPong) ws.terminate();
      else {
        ws.awaitingPong = true;
        ws.once('pong',() => { ws.awaitingPong = false; });
        ws.ping();
      }
    }
  },12000);
  heartbeat.unref();
  server.once('close',() => {
    clearInterval(heartbeat);
    server.off('upgrade',upgrade);
    for (const pool of [clients,workers]) {
      for (const socket of pool.clients) socket.terminate();
      pool.close();
    }
  });
  return {
    add(id,page,stop) { sessions.set(id,{page,stop}); },
    remove(id) {
      const session = sessions.get(id);
      if (!session) return;
      sessions.delete(id);
      clearTimeout(session.timer);
      pending.delete(session.ticket);
      session.client?.close();
      session.worker?.close();
    },
  };
}
