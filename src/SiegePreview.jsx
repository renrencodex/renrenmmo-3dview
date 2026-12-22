import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SiegeModels, siegeLabels } from './lib/siegeModels.ts';
import './siege.css';

const names = { tower:'防御塔', barrier:'路障', ballista:'弩车', catapult:'投石车', ram:'攻城锤' };
const details = {
  tower:'架空射台，三层塔檐下沿留有射孔。两侧悬挂阵营旗。',
  barrier:'两段交叉木桩和加固铁箍，尖端向外，留出步行间隙。',
  ballista:'双臂弩弓安装在四轮车架上，箭簇沿弹道转向。',
  catapult:'斜撑三角架、投臂和配重。石弹越过高处再落向目标。',
  ram:'车架推进时拉起锤头，放开悬锤撞击拒马，随后回撤。',
};

function stage(host) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(37, 1, .06, 80);
  const renderer = new THREE.WebGLRenderer({ antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.shadowMap.enabled = true;
  host.appendChild(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * .49;
  controls.minDistance = 2;
  controls.maxDistance = 64;
  const light = new THREE.DirectionalLight(0xffeed8, 2.75);
  light.position.set(4, 9, 4);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left:-5, right:5, top:6, bottom:-5, near:.1, far:24 });
  light.shadow.normalBias = .025;
  const rim = new THREE.DirectionalLight(0xaad5ff, 2);
  rim.position.set(-3, 5, -7);
  scene.add(light, rim, new THREE.HemisphereLight(0xeef7ff, 0xb3997a, 1.72));
  const models = new SiegeModels(), pedestals = [];
  for (const [color, y, h, r] of [[0x293a3e,-.15,.24,1],[0xc28f4b,-.065,.034,1.004],[0x687472,-.024,.048,.988]]) {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,80), new THREE.MeshStandardMaterial({ color }));
    disc.position.y = y;
    disc.receiveShadow = true;
    scene.add(disc);
    pedestals.push(disc);
  }
  let current, kind, west, radius, flight, start, frame, obstacle;
  function render() { renderer.render(scene,camera); }
  function finish() {
    cancelAnimationFrame(frame);
    if (obstacle) {
      obstacle.removeFromParent();
      obstacle = undefined;
      for (const disc of pedestals) { disc.position.x = 0; disc.scale.set(radius,1,radius); }
    }
    if (flight) {
      flight.sample(10);
      flight.root.removeFromParent();
      flight = undefined;
    }
  }
  function home() {
    finish();
    if (!current) return;
    // 以真实顶点取景，横屏让出轮底，竖屏避免斜置的车身与长臂越过左右边缘。
    const direction = new THREE.Vector3(.57, kind === 'tower' ? .34 : .49, .92).normalize();
    new THREE.Box3().setFromObject(current).getCenter(controls.target);
    camera.position.copy(controls.target).add(direction);
    camera.lookAt(controls.target);
    const inverse = camera.quaternion.clone().invert(), point = new THREE.Vector3();
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov * .5));
    let distance = 2;
    current.traverse(mesh => {
      if (!mesh.isMesh) return;
      const positions = mesh.geometry.getAttribute('position');
      for (let i = 0; i < positions.count; i++) {
        point.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld).sub(controls.target).applyQuaternion(inverse);
        distance = Math.max(distance,point.z + 1.24 * Math.max(Math.abs(point.y), Math.abs(point.x) / camera.aspect) / half);
      }
    });
    camera.position.copy(direction).multiplyScalar(distance).add(controls.target);
    controls.update();
    render();
  }
  function resize() {
    if (!host.clientWidth || !host.clientHeight) return;
    camera.aspect = host.clientWidth / host.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(host.clientWidth,host.clientHeight);
    home();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  controls.addEventListener('change', render);
  return {
    home,
    select(machine, side) {
      current?.removeFromParent();
      kind = machine; west = side;
      current = models.create(kind,west);
      current.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      scene.add(current);
      radius = kind === 'barrier' ? 3.86 : kind === 'tower' ? 2.55 : 2.38;
      for (const disc of pedestals) disc.scale.set(radius,1,radius);
      resize();
    },
    launch() {
      finish();
      const side = west ? 1 : -1;
      const end = (kind === 'ram' ? 5 : kind === 'catapult' ? 10 : 7) * side;
      if (kind === 'ram') {
        obstacle = models.create('barrier',!west);
        obstacle.position.x = end;
        obstacle.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
        scene.add(obstacle);
        for (const disc of pedestals) { disc.position.x = end * .5; disc.scale.set(5.6,1,4.5); }
      }
      const height = kind === 'tower' ? 3.51 : kind === 'catapult' ? 2.7 : 1.35;
      flight = models.flight(kind, new THREE.Vector3(0,height,0), new THREE.Vector3(end,.96,0), current, obstacle);
      scene.add(flight.root);
      controls.target.set(end * .45,kind === 'catapult' ? 3.4 : siegeLabels[kind] * .42,0);
      // 撞击时还需容纳拒马在镜头近侧的整排尖桩。
      const range = Math.max(kind === 'ram' ? 11.4 : 8, (Math.abs(end)+radius) * 1.83 / Math.min(1.5,camera.aspect));
      camera.position.set(.14,.34,1).normalize().multiplyScalar(Math.min(64,range)).add(controls.target);
      controls.update();
      start = performance.now();
      function frameAt(now) {
        if (flight.sample((now - start) / 1000)) frame = requestAnimationFrame(frameAt);
        else finish();
        render();
      }
      frame = requestAnimationFrame(frameAt);
    },
    dispose() {
      finish();
      observer.disconnect();
      controls.dispose();
      models.dispose();
      for (const disc of pedestals) { disc.geometry.dispose(); disc.material.dispose(); }
      light.shadow.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}

export default function SiegePreview() {
  const host = useRef(), live = useRef();
  const [kind, select] = useState('tower'), [west, setWest] = useState(true);
  useEffect(() => {
    live.current = stage(host.current);
    return () => live.current.dispose();
  }, []);
  useEffect(() => { live.current.select(kind,west); }, [kind,west]);
  return <main className="siege-preview">
    <header>
      <a href="?view=assets">‹ 素材浏览</a><strong>北二桥 · 攻防器械</strong>
      <div>{['西岸','东岸'].map((text,i)=><button key={text} aria-pressed={west === !i}
        onClick={()=>setWest(!i)}>{text}</button>)}</div>
    </header>
    <section ref={host} aria-label="旋转或缩放三维模型" />
    <footer>
      <nav>{Object.entries(names).map(([k,n])=><button key={k} aria-pressed={kind === k} onClick={()=>select(k)}>{n}</button>)}</nav>
      <div><p>{details[kind]}</p>
        <button onClick={()=>live.current.home()}>重置视角</button>
        {kind !== 'barrier' && <button className="action" onClick={()=>live.current.launch()}>
          {kind === 'ram' ? '演示撞击' : '演示弹道'}</button>}
      </div>
    </footer>
  </main>;
}
