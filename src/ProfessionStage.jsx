import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { helmetFrame } from './lib/armorFocus.ts';
import { assetUrl } from './lib/assets.js';
import { dressProfession, modelPaths } from './lib/professionModel.js';
import { read, save } from './lib/workspace.js';
import { restoreCamera, rememberCamera, StageTools, Timeline } from './StageTools.jsx';

function dispose(model) {
  const resources = new Set();
  model.traverse(node => {
    if (node.skeleton) resources.add(node.skeleton);
    if (node.geometry) resources.add(node.geometry);
    if (node.material) {
      for (const mat of [node.material].flat()) {
        resources.add(mat);
        for (const value of Object.values(mat)) if (value?.isTexture) resources.add(value);
      }
    }
  });
  for (const value of resources) value.dispose();
}

const loader = new GLTFLoader();

function frame(ctx, zoom = false) {
  if (!ctx) return;
  const { controls, camera, scale } = ctx;
  if (ctx.skill === 'split_wood') {
    // 留出斧头高举和木墩底部的空间，侧前方能同时看清双手与刃尖。
    controls.target.set(0,(zoom ? 1.23 : 1.10)*scale,.36);
    const distance = (zoom ? 2.05 : Math.max(4.78,3.45 / camera.aspect))*Math.max(.93,scale);
    camera.position.set(1,.22,.85).normalize().multiplyScalar(distance).add(controls.target);
  } else {
    controls.target.set(0, (zoom ? 1.28 : 1.04)*scale, .08);
    const distance = (zoom ? 1.85 : Math.max(3.68, 3.05 / camera.aspect)) * scale;
    camera.position.set(.46,.12,1).normalize().multiplyScalar(distance).add(controls.target);
  }
  controls.update();
}

// 用当前角色头骨跟随动作。进入特写时记下全身视角，旋转、平移和滚轮仍由原控件处理。
function trackHelmet(ctx) {
  const { head, model, camera, controls } = ctx;
  if (!head || !model) return;
  const span = helmetFrame(model.root, head.point);
  if (!span) return;
  const distance = span / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * Math.min(1, camera.aspect));
  const offset = head.offset.subVectors(camera.position, controls.target);
  if (head.distance) {
    controls.target.add(head.point).sub(head.last);
    offset.multiplyScalar(distance / head.distance);
  } else {
    controls.target.copy(head.point);
    offset.setLength(distance);
  }
  head.last.copy(head.point);
  head.distance = distance;
  camera.position.copy(controls.target).add(offset);
}

export default function ProfessionStage({ kind, body, gear, action, playback, steel }) {
  const canvas = useRef(null);
  const context = useRef(null);
  const options = useRef(playback);
  options.current = playback;
  const [closeUp, setCloseUp] = useState(false);
  const [busy,setBusy] = useState(true);
  const [distant,setDistant] = useState(false);
  const [lodNote,setLodNote] = useState('');
  const showLod = useRef(false);
  showLod.current = distant;
  const [error,setError] = useState('');
  const [ended,setEnded] = useState(false);
  const [duration,setDuration] = useState(0);
  const [attempt,retry] = useState(0);
  const cameraKey = 'profession.' + kind + (action.id==='split_wood' ? '.split_wood' : '');
  const cursor = cameraKey + '.cursor';
  const skill = action.id;
  const gearKey = Object.values(gear).map(item => item.id).join('/');
  useEffect(() => {
    setCloseUp(false);
    const el = canvas.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas:el, alpha:true, antialias:true }); }
    catch { setError('浏览器无法启动 WebGL，请启用硬件加速。'); return; }
    const camera = new THREE.PerspectiveCamera(36, 1, .025, 45);
    const controls = new OrbitControls(camera, el);
    controls.enableDamping = true;
    controls.minDistance = .45;
    controls.maxDistance = 10;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff8e4,0x9bb4bd,1.7));
    for (const [x,y,z,color,strength] of [[4,5,3,0xffedc8,2.4],[-2,3,-4,0xa1daff,3]]) {
      const light = new THREE.DirectionalLight(color, strength);
      light.position.set(x,y,z);
      scene.add(light);
    }
    const saved = read(cursor);
    const ctx = { scene, controls, camera, time:saved.skill === skill && Number.isFinite(saved.time) ? saved.time : 0,
      skill, scale:body.scale, ended:false, cache:new Map(), replay:playback.replayId };
    context.current = ctx;
    controls.addEventListener('end', () => rememberCamera(ctx));
    function resize() {
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(1.6, devicePixelRatio));
      renderer.setSize(el.clientWidth, el.clientHeight, false);
    }
    resize();
    frame(ctx);
    restoreCamera(ctx,cameraKey);
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    let previous = performance.now();
    renderer.setAnimationLoop(() => {
      const now = performance.now();
      const dt = Math.min(.08, (now - previous) / 1000);
      previous = now;
      const { paused, speed, loop } = options.current;
      if (ctx.model && !paused && !ctx.ended && !ctx.changing) {
        ctx.time += dt * speed;
        const end = ctx.model.duration;
        if (ctx.time >= end) {
          if (loop) ctx.time %= end;
          else { ctx.time = end; ctx.ended = true; setEnded(true); }
        }
        ctx.model.sample(ctx.time);
      }
      if (ctx.model && (showLod.current || ctx.lodNote)) {
        const note = ctx.model.previewLod(showLod.current);
        if (note !== ctx.lodNote) { ctx.lodNote = note; setLodNote(note); }
      }
      trackHelmet(ctx);
      controls.update();
      renderer.render(scene,camera);
    });
    const persist = () => { rememberCamera(ctx); save(cursor,{ skill:ctx.skill, time:ctx.time }); };
    window.addEventListener('pagehide',persist);
    return () => {
      window.removeEventListener('pagehide',persist);
      persist();
      context.current = null;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      controls.dispose();
      ctx.model?.dispose();
      for (const pending of ctx.cache.values()) pending.then(gltf => dispose(gltf.scene), () => {});
      renderer.dispose();
    };
  }, [cameraKey,attempt]);

  useEffect(() => {
    const ctx = context.current;
    if (!ctx) return;
    let active = true;
    ctx.changing = true;
    setBusy(true);
    setError('');
    const paths = modelPaths(body,gear,action,steel);
    function load(path) {
      if (!ctx.cache.has(path)) ctx.cache.set(path,loader.loadAsync(assetUrl(path)).catch(error => {
        ctx.cache.delete(path);
        throw error;
      }));
      return ctx.cache.get(path);
    }
    Promise.all(paths.map(load)).then(results => {
      if (!active) return;
      const model = dressProfession(new Map(paths.map((p,i) => [p,results[i]])),body,gear,action,steel);
      const time = skill === ctx.skill ? Math.min(ctx.time,model.duration) : 0;
      model.sample(time);
      ctx.model?.dispose();
      ctx.scene.add(model.root);
      Object.assign(ctx,{ model, skill, time, scale:body.scale, changing:false, ended:false });
      setEnded(false);
      setDuration(model.duration);
      setBusy(false);
      for (const [path,pending] of ctx.cache) {
        if (paths.includes(path)) continue;
        ctx.cache.delete(path);
        pending.then(gltf => dispose(gltf.scene), () => {});
      }
    }).catch(error => {
      if (!active) return;
      setError('职业装配失败 · ' + error.message);
      setBusy(false);
    });
    return () => { active = false; };
  }, [body,gearKey,skill,attempt,steel]);

  function inspect(enabled) {
    const ctx = context.current;
    if (!ctx || enabled === !!ctx.head) return;
    const { camera, controls } = ctx;
    if (enabled) {
      rememberCamera(ctx);
      ctx.head = {
        home:camera.position.clone(), target:controls.target.clone(),
        last:new THREE.Vector3(), point:new THREE.Vector3(), offset:new THREE.Vector3(), distance:0,
      };
      // 只记住进特写前的视角，重进图鉴时不会误用上一件头盔的镜头。
      ctx.cameraKey = null;
      trackHelmet(ctx);
    } else {
      camera.position.copy(ctx.head.home);
      controls.target.copy(ctx.head.target);
      ctx.cameraKey = cameraKey;
      ctx.head = null;
    }
    controls.update();
    setCloseUp(enabled);
  }
  function preset(detail) {
    inspect(false);
    frame(context.current,detail);
    rememberCamera(context.current);
  }
  function seek(time) {
    const ctx = context.current;
    if (!ctx) return;
    ctx.time = time;
    ctx.ended = false;
    ctx.model?.sample(time);
    setEnded(false);
  }
  useEffect(() => {
    const ctx = context.current;
    if (ctx && ctx.replay !== playback.replayId) {
      ctx.replay = playback.replayId;
      seek(0);
    }
  },[playback.replayId]);
  return <>
    <div className="stage profession-stage">
      <canvas ref={canvas} aria-label="职业装配预览"/>
      {error ? <div className="stage-error">{error}<button onClick={() => retry(attempt+1)}>重试</button></div>
        : busy && <div className="stage-loading">正在装配模型…</div>}
      <div className="stage-hint">拖动旋转 · 滚轮缩放 · 右键平移</div>
      <StageTools context={context} reset={() => preset(false)} detail={() => preset(true)}>
        <button disabled={busy || !!error} aria-pressed={closeUp} onClick={event => {
          inspect(!closeUp);
          const menu = event.currentTarget.closest('details');
          if (menu) menu.open = false;
        }}>头部特写</button>
        <button aria-pressed={distant} onClick={() => setDistant(!distant)}>远景网格</button>
        {distant && <small aria-live="polite">{lodNote}</small>}
      </StageTools>
    </div>
    <Timeline {...{ playback,seek,duration }} disabled={busy || !!error} sample={() => context.current?.time} finished={ended}>
      {action.shot && <>
        <strong>{action.label}</strong>
        <button title="暂停在下一次松弦" onClick={() => {
          const { count, releaseMs, cycleMs } = action.shot;
          const times = Array.from({length:count}, (_,i) => (releaseMs + i*cycleMs)/1000);
          playback.setPaused(true);
          seek(times.find(t => t > context.current.time + .001) ?? times[0]);
        }}>松弦帧</button>
      </>}
    </Timeline>
  </>;
}
