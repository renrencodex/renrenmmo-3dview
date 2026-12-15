import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { assetUrl } from './lib/assets.js';
import { ProfessionPose } from './lib/professionPose.ts';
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

const durations = { powerShot:.85, flurry:1.2, arrowRain:.85, backstep:.4, shieldBash:.52, taunt:.63, bastion:1.15 };
const loader = new GLTFLoader();
const load = name => loader.loadAsync(assetUrl('@preview/' + name + '.glb'));

function frame(ctx, zoom = false) {
  if (!ctx?.center) return;
  const { controls, camera, center, height } = ctx;
  controls.target.copy(center);
  if (zoom) controls.target.y += height * .13;
  const distance = height * (zoom ? .9 : Math.max(ctx.socket ? 2.4 : 2, 1.35 / camera.aspect));
  camera.position.set(.46,.11,1).multiplyScalar(distance).add(controls.target);
  controls.update();
}

export default function ProfessionStage({ kind, sex, tier, skill, playback }) {
  const canvas = useRef(null);
  const context = useRef(null);
  const options = useRef(playback);
  options.current = playback;
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(kind === 'bow');
  const [error, setError] = useState('');
  const [ended, setEnded] = useState(false);
  const [attempt, retry] = useState(0);
  const cameraKey = 'profession.' + kind;
  const cursor = cameraKey + '.cursor';
  useEffect(() => {
    const el = canvas.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas:el, alpha:true, antialias:true }); }
    catch { setError('浏览器无法启动 WebGL，请启用硬件加速。'); return; }
    const camera = new THREE.PerspectiveCamera(36, 1, .025, 45);
    const controls = new OrbitControls(camera, el);
    controls.enableDamping = true;
    controls.minDistance = .45;
    controls.maxDistance = 10;
    const scene = new THREE.Scene(), base = new THREE.Group();
    scene.add(base, new THREE.HemisphereLight(0xfff8e4,0x9bb4bd,1.7));
    for (const [x,y,z,color,strength] of [[4,5,3,0xffedc8,2.4],[-2,3,-4,0xa1daff,3]]) {
      const light = new THREE.DirectionalLight(color, strength);
      light.position.set(x,y,z);
      scene.add(light);
    }
    const ctx = { controls, camera, time:0, ended:false };
    context.current = ctx;
    controls.addEventListener('end', () => rememberCamera(ctx));
    function resize() {
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.setSize(el.clientWidth, el.clientHeight, false);
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    setReady(false);
    setError('');
    let active = true;
    const files = kind === 'mail' ? [sex + '_mail'] : ['human_' + sex,kind === 'bow' ? 'quiver' : 'item_shield_1'];
    Promise.allSettled(files.map(load)).then(results => {
      if (!active || results.some(r => r.status === 'rejected')) {
        for (const result of results) if (result.value) dispose(result.value.scene);
        if (active) setError('职业模型读取失败，请检查同步状态。');
        return;
      }
      const [body, extra] = results.map(r => r.value);
      const root = body.scene;
      base.add(root);
      if (extra) {
        const item = extra.scene;
        ctx.socket = root.getObjectByName('Shield_L');
        if (kind === 'bow') {
          const spine = root.getObjectByName('spine_02');
          spine.getWorldQuaternion(item.quaternion).invert();
          item.position.set(-.04,.045,-.21).applyQuaternion(item.quaternion);
          item.rotateZ(.41);
          spine.add(item);
        } else {
          item.position.fromArray(item.userData.shieldGrip.position).negate();
          ctx.socket.add(item);
        }
        ctx.pose = new ProfessionPose(root);
        ctx.mixer = new THREE.AnimationMixer(root);
        ctx.mixer.clipAction(body.animations.find(a => a.name === 'Idle_Loop')).play();
        ctx.mixer.update(0);
      }
      const bounds = new THREE.Box3().setFromObject(root, true);
      ctx.center = bounds.getCenter(new THREE.Vector3());
      ctx.height = bounds.getSize(new THREE.Vector3()).y;
      frame(ctx);
      restoreCamera(ctx, cameraKey);
      setReady(true);
    }).catch(() => { if (active) setError('职业模型与挂点不匹配'); });
    let previous = performance.now();
    renderer.setAnimationLoop(() => {
      const now = performance.now();
      const dt = Math.min(.05, (now - previous) / 1000);
      previous = now;
      const { paused, speed, loop } = options.current;
      if (ctx.pose && ctx.skill && (kind !== 'bow' || ctx.bow)) {
        if (!paused && !ctx.ended && !ctx.changing) {
          ctx.time += dt * speed;
          const end = durations[ctx.skill];
          if (ctx.time >= end) {
            if (loop) ctx.time %= end;
            else { ctx.time = end; ctx.ended = true; setEnded(true); }
          }
        }
        // 任意时间点从基础待机重新采样，避免反向拖动时叠加上一帧的关节变换。
        ctx.pose.restore();
        ctx.mixer.setTime(ctx.time);
        ctx.pose.start(ctx.skill);
        ctx.pose.apply(ctx.time, base, ctx.bow);
      }
      controls.update();
      renderer.render(scene,camera);
    });
    const persist = () => { rememberCamera(ctx); save(cursor, { skill:ctx.skill, time:ctx.time }); };
    window.addEventListener('pagehide', persist);
    return () => {
      active = false;
      window.removeEventListener('pagehide', persist);
      if (ctx.center) persist();
      context.current = null;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      controls.dispose();
      dispose(base);
      renderer.dispose();
    };
  }, [kind,sex,attempt]);

  useEffect(() => {
    const ctx = context.current;
    if (!ready || kind !== 'bow' || !ctx?.socket) return;
    let active = true;
    ctx.changing = true;
    setBusy(true);
    setError('');
    load('item_bow_' + tier).then(({ scene }) => {
      if (!active) { dispose(scene); return; }
      if (ctx.bow) { ctx.bow.removeFromParent(); dispose(ctx.bow); }
      ctx.socket.add(scene);
      ctx.bow = scene;
    }).catch(() => { if (active) setError('新弓加载失败，已保留原画面。'); })
      .finally(() => { if (active) { ctx.changing = false; setBusy(false); } });
    return () => { active = false; };
  }, [ready,tier,kind]);
  function seek(time) {
    const ctx = context.current;
    if (!ctx) return;
    ctx.time = time;
    ctx.ended = false;
    setEnded(false);
  }
  useEffect(() => {
    const ctx = context.current;
    if (!ctx) return;
    const saved = read(cursor);
    ctx.skill = skill;
    seek(playback.paused && saved.skill === skill ? saved.time : 0);
  }, [skill,playback.replayId,attempt]);
  return <>
    <div className="stage profession-stage">
      <canvas ref={canvas} aria-label="职业装配预览"/>
      {error ? <div className="stage-error">{error}<button onClick={() => retry(attempt+1)}>重试</button></div>
        : (!ready || busy) && <div className="stage-loading">正在装配模型…</div>}
      <div className="stage-hint">拖动旋转 · 滚轮缩放 · 右键平移</div>
      <StageTools context={context} reset={() => frame(context.current)} detail={() => frame(context.current,true)}/>
    </div>
    {skill && <Timeline {...{ playback,seek }} duration={durations[skill]} disabled={!ready || busy || !!error}
      sample={() => context.current?.time} finished={ended}/>}
  </>;
}
