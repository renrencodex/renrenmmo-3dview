import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import AtlasNav from './AtlasNav.jsx';
import { assetUrl } from './lib/assets.js';
import { ProfessionPose } from './lib/professionPose.ts';
import './professions.css';

const bows = ['白蜡短弓', '绿荫猎弓', '风语长弓', '暮影猎弓', '苍鹰之翼', '龙牙战弓', '裂隙追风弓'];
const actions = {
  bow: { powerShot: '强力射击', flurry: '疾风连射', arrowRain: '箭雨', backstep: '后跃' },
  shield: { shieldBash: '盾击', taunt: '群体嘲讽', bastion: '神圣壁垒' },
};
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

function Viewer({ kind, sex, tier, action }) {
  const canvas = useRef(null), motion = useRef(null);
  const [status, setStatus] = useState('');
  useEffect(() => {
    const el = canvas.current;
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: el, alpha: true, antialias: true }); }
    catch { setStatus('无法创建 WebGL 预览'); return; }
    setStatus('正在加载模型…');
    let active = true, mixer, pose, bow, elapsed = 0, next = .7;
    const scene = new THREE.Scene();
    let previous = performance.now();
    const camera = new THREE.PerspectiveCamera(36, 1, .025, 45);
    const orbit = new OrbitControls(camera, el);
    orbit.enablePan = false;
    orbit.enableDamping = true;
    orbit.minDistance = .75;
    orbit.maxDistance = 8;
    const base = new THREE.Group();
    scene.add(base, new THREE.HemisphereLight(0xfff8e4, 0x9bb4bd, 1.7));
    for (const [x,y,z,color,strength] of [[4,5,3,0xffedc8,2.4],[-2,3,-4,0xa1daff,3]]) {
      const light = new THREE.DirectionalLight(color, strength);
      light.position.set(x,y,z);
      scene.add(light);
    }
    function resize() {
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(2, devicePixelRatio));
      renderer.setSize(el.clientWidth, el.clientHeight, false);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    resize();
    const loader = new GLTFLoader();
    const files = kind === 'mail' ? [sex + '_mail.glb'] : ['human_' + sex + '.glb',
      ...(kind === 'bow' ? ['item_bow_' + tier + '.glb', 'quiver.glb'] : ['item_shield_1.glb'])];
    const models = [];
    Promise.all(files.map(file => loader.loadAsync(assetUrl('@preview/' + file)).then(model => {
      if (!active) dispose(model.scene);
      else models.push(model.scene);
      return model;
    }))).then(([body, hand, bag]) => {
      if (!active) return;
      const root = body.scene;
      base.add(root);
      if (hand) {
        const socket = root.getObjectByName('Shield_L');
        if (bag) {
          bow = hand.scene;
          const spine = root.getObjectByName('spine_02');
          const quiver = bag.scene;
          spine.getWorldQuaternion(quiver.quaternion).invert();
          quiver.position.set(-.04,.045,-.21).applyQuaternion(quiver.quaternion);
          quiver.rotateZ(.41);
          spine.add(quiver);
        } else hand.scene.position.fromArray(hand.scene.userData.shieldGrip.position).negate();
        socket.add(hand.scene);
        pose = new ProfessionPose(root);
        mixer = new THREE.AnimationMixer(root);
        mixer.clipAction(body.animations.find(a => a.name === 'Idle_Loop')).play();
        mixer.update(0);
        next = elapsed + .5;
      }
      const bounds = new THREE.Box3().setFromObject(root, true);
      const center = bounds.getCenter(new THREE.Vector3());
      const height = bounds.getSize(new THREE.Vector3()).y;
      orbit.target.set(0, center.y, 0);
      camera.position.set(height * .94, center.y + height * .21, height * (hand ? 2.08 : 1.75));
      orbit.update();
      setStatus('');
    }).catch(() => { if (active) setStatus('请先同步职业预览素材并重启图鉴服务'); });
    motion.current = () => { next = elapsed; };
    renderer.setAnimationLoop(() => {
      const now = performance.now();
      const dt = Math.min(.05, (now - previous) / 1000);
      previous = now;
      elapsed += dt;
      if (pose) {
        pose.restore();
        mixer.update(dt);
        if (elapsed >= next) { pose.start(action.current); next = elapsed + 2.5; }
        pose.apply(dt, base, bow);
      }
      orbit.update();
      renderer.render(scene, camera);
    });
    return () => {
      active = false;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      orbit.dispose();
      // 模型挂载后只需释放共同根，加载失败则释放已解码部分。
      for (const model of models) if (!model.parent || model.parent === base) dispose(model);
      renderer.dispose();
    };
  }, [kind, sex, tier, action]);
  return <div className="profession-stage">
    <canvas ref={canvas} aria-label="职业装配预览" />
    {status ? <span role="status">{status}</span> :
      <footer>拖动旋转 · 滚轮或双指缩放 {kind !== 'mail' && <button onClick={() => motion.current?.()}>重播动作</button>}</footer>}
  </div>;
}

export default function Professions() {
  const [kind, choose] = useState('bow'), [sex, change] = useState('male'), [tier, equip] = useState(1);
  const [skill, play] = useState('powerShot');
  const current = useRef(skill);
  const select = id => { current.current = id; play(id); };
  return <div className="profession-page">
    <header className="topbar"><AtlasNav professions /></header>
    <main>
      <Viewer kind={kind} sex={sex} tier={tier} action={current} />
      <section>
        <small>人人大陆　/　装配与动作</small>
        <h1>{kind === 'bow' ? bows[tier - 1] : kind === 'shield' ? '骑士持盾' : '战士锁甲'}</h1>
        <p>{kind === 'mail' ? '查看锁环编织、护肩与护腿的材质细节。' :
          kind === 'bow' ? '检查左手握弓、右手拉弦与背部箭袋的位置。' : '检查盾牌握把、手腕朝向与上身姿态。'}</p>
        <div>{Object.entries({ bow: '游侠 · 弓', shield: '骑士 · 盾', mail: '战士 · 锁甲' }).map(([id,label]) =>
          <button key={id} aria-pressed={kind === id} onClick={() => { choose(id); select(Object.keys(actions[id] ?? {})[0]); }}>{label}</button>)}</div>
        <h2>体型</h2>
        <div>{['male','female'].map(id => <button key={id} aria-pressed={sex === id} onClick={() => change(id)}>{id === 'male' ? '男' : '女'}</button>)}</div>
        {kind === 'bow' && <><h2>弓的阶级</h2>
          <div>{bows.map((name,i) => <button key={name} title={name} aria-pressed={i+1 === tier} onClick={() => equip(i+1)}>{i+1}</button>)}</div></>}
        {actions[kind] && <><h2>循环动作</h2>
          <div>{Object.entries(actions[kind]).map(([id,label]) => <button key={id} aria-pressed={id === skill} onClick={() => select(id)}>{label}</button>)}</div></>}
      </section>
    </main>
  </div>;
}
