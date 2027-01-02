import { randomUUID, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { installRelay } from './cloud-relay.js';

// 只在显式启用并收到同源的 WebRTC 会话请求后启动浏览器。
// 渲染进程只访问当前服务的回环地址，不接受客户端指定的页面或 ICE 服务。
const offerLimit = 64 * 1024;

export function cloudSettings(env = process.env) {
  if (env.ATLAS_CLOUD !== '1') return null;
  const limit = Number(env.ATLAS_CLOUD_LIMIT || 2);
  const iceServers = JSON.parse(env.ATLAS_CLOUD_ICE || '[]');
  if (!Number.isInteger(limit) || limit < 1 || limit > 8) throw Error('ATLAS_CLOUD_LIMIT 需要是 1 至 8 的整数');
  if (!Array.isArray(iceServers) || iceServers.some(entry => !entry?.urls ||
      ![entry.urls].flat().every(url => typeof url === 'string' && /^(stun|turn|turns):/.test(url))))
    throw Error('ATLAS_CLOUD_ICE 需要是 ICE 服务器数组');
  const access = env.ATLAS_CLOUD_ACCESS_FILE ? readFileSync(env.ATLAS_CLOUD_ACCESS_FILE,'utf8').trim() : null;
  if (access !== null && !/^[A-Za-z0-9_-]{24,128}$/.test(access))
    throw Error('ATLAS_CLOUD_ACCESS_FILE 需要 24 至 128 个字符的随机访问码');
  return { limit, iceServers, access, relay:env.ATLAS_CLOUD_RELAY === '1', software:env.ATLAS_CLOUD_SOFTWARE === '1' };
}

// 公网图鉴可以只转发云端会话，由独立的回环服务管理浏览器、席位和访问码。
export function cloudProxy(env = process.env) {
  const port = env.ATLAS_CLOUD_PROXY_PORT;
  if (!port) return;
  if (env.ATLAS_CLOUD === '1' || !/^\d+$/.test(port) || +port < 1024 || +port > 65535)
    throw Error('ATLAS_CLOUD_PROXY_PORT 需要独立的本机渲染端口，不能同时开启 ATLAS_CLOUD');
  return { '^/api/cloud/(access|offer|close|relay)$':{ target:'http://127.0.0.1:'+port,ws:true } };
}

function sameOrigin(req) {
  const origin = URL.parse(req.headers.origin || '');
  return origin && ['http:', 'https:'].includes(origin.protocol) && origin.host === req.headers.host &&
    (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin');
}

function reply(res, status, data) {
  if (res.headersSent || res.destroyed) return;
  res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store' });
  res.end(JSON.stringify(data));
}

async function sessionBody(req,pathname) {
  if (Number(req.headers['content-length']) > offerLimit) return null;
  let length = 0;
  const chunks = [];
  for await (const chunk of req.iterator({ destroyOnReturn:false })) {
    length += chunk.length;
    if (length > offerLimit) return null;
    chunks.push(chunk);
  }
  const { type,sdp,session,code,initial } = JSON.parse(Buffer.concat(chunks));
  if (pathname === '/api/cloud/access') return { code:typeof code === 'string' ? code : '' };
  if (pathname === '/api/cloud/close') return typeof session === 'string' && session.length === 36 ? { session } : null;
  if (type !== 'offer' || typeof sdp !== 'string' || !sdp.startsWith('v=0') ||
      !/^m=video /m.test(sdp) || !/^m=application /m.test(sdp)) return null;
  const offer = {type,sdp};
  // 只允许提前提交展台选择，仍由渲染页按当前素材索引验证。
  if (initial && ['character','asset'].includes(initial.mode)) {
    const select = JSON.stringify({type:'select',value:initial});
    if (select.length <= 16384) offer.select = select;
  }
  return offer;
}

async function launch(software) {
  const { chromium } = await import('playwright');
  return chromium.launch({ args:software ? ['--enable-unsafe-swiftshader'] : ['--enable-gpu'] });
}

export function cloudService(server, settings, start = launch) {
  let browser, idle;
  const sessions = new Map();
  const cookie = '__Host-atlas-cloud=' + randomUUID();
  const admitted = req => !settings.access || (req.headers.cookie || '').split(/;\s*/).includes(cookie);
  const relay = settings?.relay ? installRelay(server, req => sameOrigin(req) && admitted(req)) : null;
  function shutdown() {
    clearTimeout(idle);
    const previous = browser;
    browser = null;
    previous?.then(instance => instance.close()).catch(() => {});
  }
  if (settings) server?.once('close', () => {
    for (const stop of sessions.values()) stop();
    shutdown();
  });

  async function negotiate(res, {select,...offer}) {
    clearTimeout(idle);
    const id = randomUUID();
    let page, timer;
    function stop() {
      if (!sessions.delete(id)) return;
      relay?.remove(id);
      clearTimeout(timer);
      page?.close().catch(() => {});
      if (!sessions.size) idle = setTimeout(shutdown,60000).unref();
    }
    sessions.set(id,stop);
    timer = setTimeout(() => {
      reply(res, 504, { error:'云端渲染器启动超时' });
      stop();
    }, 30000);
    res.once('close', () => { if (!res.writableFinished) stop(); });
    try {
      if (!browser) {
        const reset = () => { if (browser === pending) browser = null; };
        const pending = start(settings.software).then(instance => {
          instance.once('disconnected',reset);
          return instance;
        }, error => { reset(); throw error; });
        browser = pending;
      }
      const instance = await browser;
      if (!sessions.has(id)) return;
      page = await instance.newPage({ viewport:{ width:960,height:640 }, serviceWorkers:'block' });
      if (!sessions.has(id)) return await page.close();
      const lost = () => {
        reply(res,503,{error:'云端渲染器已关闭，请重试'});
        stop();
      };
      page.once('crash',lost);
      page.once('close',lost);
      const { port,address } = server.address();
      const origin = 'http://' + (address.includes(':') ? '[::1]' : '127.0.0.1') + ':' + port;
      await page.route('**/*', route => {
        const request = route.request();
        const url = new URL(request.url());
        return url.origin === origin && request.method() === 'GET' ? route.continue() : route.abort();
      });
      await page.exposeFunction('atlasDisconnect',stop);
      await page.addInitScript(() => { window.atlasRenderer = true; });
      await page.goto(origin, { waitUntil:'domcontentloaded' });
      await page.waitForFunction(() => typeof window.atlasAnswer === 'function');
      const answer = await page.evaluate(args => window.atlasAnswer(args), {
        offer,iceServers:settings.iceServers,...(relay && {relay:true}),...(select && {select}),
      });
      if (!sessions.has(id)) return;
      clearTimeout(timer);
      timer = setTimeout(stop, 30 * 60 * 1000);
      if (relay) relay.add(id,page,stop);
      reply(res,200,{...answer,session:id,...(relay && {relay:true}),...(select && {prepared:true})});
    } catch (error) {
      if (sessions.has(id)) console.error('云端预览启动失败',error.message);
      stop();
      reply(res,503,{error:'云端渲染器不可用，请检查 Chromium 和 WebGL'});
    }
  }

  return async function handle(req,res,pathname = req.url) {
    if (!settings) return reply(res,404,{error:'云端预览未启用'});
    if (req.method !== 'POST') return reply(res,405,{error:'仅支持 POST'});
    if (!sameOrigin(req)) return reply(res,403,{error:'仅允许同源预览'});
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''))
      return reply(res,415,{error:'需要 JSON 请求'});
    const access = pathname === '/api/cloud/access';
    if (!access && !admitted(req)) return reply(res,401,{error:'请先输入云端访问码。'});
    const body = await sessionBody(req,pathname).catch(() => null);
    if (!body) {
      req.resume();
      return reply(res,400,{error:'无效的视频会话请求'});
    }
    if (res.destroyed) return;
    if (access) {
      if (admitted(req)) return reply(res,200,{granted:true});
      const code = Buffer.from(body.code);
      const granted = code.length === settings.access.length && timingSafeEqual(code,Buffer.from(settings.access));
      if (granted) res.setHeader('Set-Cookie',cookie+'; Path=/; HttpOnly; Secure; SameSite=Strict');
      return reply(res,200,{granted});
    }
    if (pathname === '/api/cloud/close') {
      sessions.get(body.session)?.();
      return reply(res,200,{closed:true});
    }
    if (sessions.size >= settings.limit) return reply(res,429,{error:'云端预览席位已满，请稍后重试'});
    await negotiate(res,body);
  };
}
