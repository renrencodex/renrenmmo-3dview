import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { assetUrl } from './lib/assets.js';
import { ISLE_CAMP, ISLE_OUTCROPS, VEIN_BEDS, VEIN_SITES, mineDebris, quarryRim, QUARRY_TINT } from './lib/isleScenery.ts';
import { BANK_PADDING, channelAxes, makeWater, riverDetails, smoothBanks, SURFACE_Y } from './lib/isleSurface.ts';
import { assembleVein, silverOre, veinStyle } from './lib/isleOre.ts';
import './islePreview.css';

const url = file => assetUrl('@preview/' + file);
const locations = {
  中央矿场: [0, 79.5, 13], 河湾: [-53, 75, 17], 废弃营地: [0, 104, 20], 碎石林: [0, 44, 24],
};

// 预览只需要一个固定河湾。种子和缓流样本不参与游戏地图生成。
function sampleWater() {
  const size = 160, spans = new Uint16Array(size * 4), rgba = new Uint8Array(size * size * 4);
  const positions = [];
  for (let z = 0; z < size; z++) {
    const x = Math.round(28 + 6 * Math.sin(z / 11));
    spans.set([x - 9, x + 9], z * 4);
    for (let i = 0; i < size; i++)
      rgba[4 * (z * size + i) + 3] = THREE.MathUtils.clamp(128 + (9 - Math.abs(i + .5 - x)) * 50, 0, 255);
    const a = x - 9 - BANK_PADDING, b = x + 9 + BANK_PADDING, y = SURFACE_Y;
    positions.push(a,y,z, a,y,z+1, b,y,z, b,y,z, a,y,z+1, b,y,z+1);
  }
  smoothBanks(rgba, size);
  const shore = new THREE.DataTexture(rgba,size,size);
  shore.minFilter = shore.magFilter = THREE.LinearFilter;
  shore.needsUpdate = true;
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geom.setAttribute('runningWater', new THREE.Float32BufferAttribute(new Float32Array(positions.length/3).fill(1),1));
  geom.computeVertexNormals();
  let n = 17;
  const rand = () => (n = n * 16807 % 2147483647) / 2147483647;
  const details = riverDetails(spans,size,(x,z) => rgba[4*(z*size+x)+3] > 128,rand);
  const flow = makeWater(geom,size,channelAxes(spans,size),shore,details,rand);
  flow.mesh.position.x = -size / 2;
  return { flow, details, shore, rand };
}

function populate(scene, [rocks, plants, camp, mineral], details, rand) {
  const sources = [rocks, plants, camp].map(g => g.scene);
  const templates = new Map();
  const place = (name,x,y,z,yaw,width,height,depth) => {
    if (!templates.has(name)) {
      const source = sources.map(s => s.getObjectByName(name)).find(Boolean);
      if (!source) throw Error('缺少模型 ' + name);
      const object = source.clone();
      const box = new THREE.Box3().setFromObject(object), size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      object.position.sub(new THREE.Vector3(center.x,box.min.y,center.z));
      object.traverse(child => {
        if (child.isMesh) child.castShadow = child.receiveShadow = true;
      });
      templates.set(name, { group:new THREE.Group().add(object), size });
    }
    const { group, size } = templates.get(name), root = group.clone();
    if (width === null) {
      const max = name === 'Wagon' ? 2.8 : .95;
      root.scale.setScalar(Math.min(height / size.y, max / Math.hypot(size.x,size.z)));
    } else if (plants.scene.getObjectByName(name)) root.scale.set(width/size.y,height/size.y,depth/size.y);
    else root.scale.set(width/size.x, height/size.y, depth/size.z);
    root.rotation.y = yaw;
    root.position.set(x,y,z);
    scene.add(root);
  };
  for (const {name,position:[x,y,z],yaw,size} of details) {
    if (z > 43 && z < 107) place(name,x-80,y,z,yaw,...size);
  }
  for (const [x,z,w,d,h] of ISLE_OUTCROPS) {
    place(Math.max(w,d)>2.1 ? 'Rock_Big_1' : 'Rock_Medium_1',x+w/2,0,z+d/2,.08,w*.94,h*.92,d*.94);
  }
  for (const [name,x,z,height,yaw] of ISLE_CAMP) place(name,x+.5,0,z+.5,yaw,null,height);
  silverOre(mineral.scene);
  const beds = [];
  for (const [, x, row] of VEIN_SITES) {
    const z = row + .5;
    const kind = x === 0 ? 'core' : 'refined';
    const { w,d,h } = VEIN_BEDS[kind], style = veinStyle[kind];
    place(x===0?'Rock_Big_1':'Rock_Medium_1',x,0,z,.08,w*.94,h*.92,d*.94);
    const vein = assembleVein(mineral.scene, x===0);
    vein.position.set(x,h*style.height,z);
    vein.scale.setScalar(style.scale);
    scene.add(vein);
    beds.push(vein);
    for (const p of mineDebris(x,z,x===0,rand))
      place('Pebble_Round_2',p.x,-.015,p.z,p.yaw,p.width,p.height,p.depth);
  }
  return beds;
}

function disposeModels(roots) {
  const owned = new Set();
  for (const root of roots) root.traverse(obj => {
    if (!obj.isMesh) return;
    owned.add(obj.geometry);
    for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
      owned.add(m);
      for (const value of Object.values(m)) if (value?.isTexture) owned.add(value);
    }
  });
  owned.forEach(item => item.dispose());
}

export default function IslePreview() {
  const surface = useRef(null), show = useRef(null);
  const [at, setAt] = useState('中央矿场'), [full,setFull] = useState(true);
  const [status,setStatus] = useState('正在载入河谷素材…');
  useEffect(() => {
    const canvas = surface.current;
    const renderer = new THREE.WebGLRenderer({canvas, antialias:true});
    renderer.setPixelRatio(Math.min(2,devicePixelRatio));
    renderer.shadowMap.enabled = true;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(43,1,.1,260);
    scene.background = new THREE.Color(0xb5c2be);
    scene.fog = new THREE.Fog(0xb5c2be,45,105);
    const controls = new OrbitControls(camera,canvas);
    controls.maxPolarAngle = 1.4;
    controls.maxDistance = 66;
    controls.minDistance = 3;
    const sun = new THREE.DirectionalLight(0xffefd5,2.3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048,2048);
    Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:160});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = .035;
    scene.add(sun,sun.target,new THREE.HemisphereLight(0xfffdf6,0xcab78d,1.56));
    const {flow,details,shore,rand} = sampleWater();
    scene.add(flow.mesh);
    const plane = new THREE.PlaneGeometry(160,160,160,160).rotateX(-Math.PI/2);
    const colors = [];
    for (let i=0; i<plane.attributes.position.count; i++) {
      const x = plane.attributes.position.getX(i), z = plane.attributes.position.getZ(i);
      const tint = quarryRim(x,z+.5,rand());
      colors.push(...QUARRY_TINT.map(n => 1 - tint*n));
    }
    plane.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    const soil = new THREE.MeshStandardMaterial({vertexColors:true,color:0xdcc39c});
    const floor = new THREE.Mesh(plane,soil);
    floor.receiveShadow = true; floor.position.z = 80; scene.add(floor);
    const resize = new ResizeObserver(() => {
      const {clientWidth:w,clientHeight:h} = canvas;
      if (!w || !h) return;
      renderer.setSize(w,h,false);
      camera.aspect = w/h;
      camera.updateProjectionMatrix();
    });
    resize.observe(canvas);
    let stopped = false, beds = [], location;
    const loader = new GLTFLoader(), files = ['nature_rocks.glb','nature_plants.glb','props_camp.glb','item_refined_iron.glb'];
    const roots = [];
    const texture = new THREE.TextureLoader().load(url('dirt.webp'));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(37,37);
    soil.map = texture;
    show.current = (place,visible) => {
      if (location !== place) {
        const [x,z,d] = locations[place];
        controls.target.set(x,.4,z);
        camera.position.set(x + d * .56,d * .74,z+d*.85);
        sun.target.position.set(x,0,z); sun.position.set(x-35,60,z+25);
        controls.update(); location = place;
      }
      for (const bed of beds) bed.visible = visible;
    };
    show.current(at,full);
    Promise.all(files.map(async file => {
      const model = await loader.loadAsync(url(file));
      if (stopped) disposeModels([model.scene]);
      else roots.push(model.scene);
      return model;
    })).then(models => {
      if (stopped) return;
      beds = populate(scene,models,details,rand);
      setStatus('');
    }).catch(error => { if (!stopped) setStatus('请检查铁心洲扩展预览包。' + error.message); });
    renderer.setAnimationLoop(time => {
      flow.clock.value = time / 1000;
      renderer.render(scene,camera);
    });
    return () => {
      stopped=true; show.current=null;
      renderer.setAnimationLoop(null); resize.disconnect(); controls.dispose();
      disposeModels(roots); floor.material.dispose(); plane.dispose(); texture.dispose();
      flow.dispose(); shore.dispose(); sun.shadow.dispose(); renderer.dispose();
    };
  }, []);
  useEffect(() => { show.current?.(at,full); }, [at,full,status]);
  return <main className="isle-preview">
    <canvas ref={surface} aria-label="铁心洲三维组合预览"/>
    <header><a href="?view=assets">‹ 返回素材浏览</a><strong>铁心洲</strong>
      {Object.keys(locations).map(key => <button key={key} aria-pressed={at===key} onClick={()=>setAt(key)}>{key}</button>)}
      <button onClick={()=>setFull(!full)}>{full ? '显示采尽状态' : '恢复矿石'}</button>
    </header>
    <footer role="status">{status || '拖动旋转 · 滚轮或双指缩放 · 右键平移'}</footer>
  </main>;
}
