import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { assetUrl } from './lib/assets.js';
import { createIsleFraming } from './lib/isleCamera.js';
import { ISLE_CAMP, ISLE_OUTCROPS, VEIN_BEDS, VEIN_SITES, mineDebris, quarryRim, QUARRY_TINT } from './lib/isleScenery.ts';
import { BANK_PADDING, channelAxes, makeWater, riverDetails, smoothBanks, SURFACE_Y } from './lib/isleSurface.ts';
import { splittingBlock, timberTree, isleSupplies } from './lib/forestScene.ts';
import { ValleyLight, WindowLights } from './lib/valleyLight.ts';
import { DAY_PERIODS, valleySky } from './lib/valleyClock.ts';
import { CampEffects } from './lib/campEffects.ts';
import { HarvestFx } from './lib/harvestFx.ts';
import { strikeNumber } from './lib/miningPose.ts';
import { assembleVein, exposedSeam, silverOre, veinBed, veinGem, veinStyle } from './lib/isleOre.ts';
import { environmentField, windMaterial, treeGrowth } from './lib/ecology.ts';
import meadowFlowers from './lib/meadowFlowers.json';
import './islePreview.css';

const url = file => assetUrl('@preview/' + file);
const locations = {
  村屋灯火: [-9.1,138.7,12],
  中央矿场: [0, 79.5, 13], 两岸矿脉: [23,120,6.8], 河湾: [-53, 75, 17], 废弃营地: [0, 104, 20], 碎石林: [0, 44, 24], 林间浅滩: [-42, 56, 23], 伐木与劈柴: [-20,119,8.5],
};

const house = {x:-14,z:135,w:6,d:4,door:'south'};
const smith = {id:'smith',kind:'forge',x:-5,z:138};
const hearth={id:'preview',kind:'hearth',x:-18.6,z:119.72,at:{x:-19.6,z:120.97}};
const standing={x:-21.8,z:118.55,treeHeight:4.8,at:{x:-21.8,z:119.68}};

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
  const obstacles = ISLE_OUTCROPS.map(([x,z,w,d,h])=>({kind:'rock',x:x+80,z,w,d,h}));
  const bank = [];
  for (let z=43;z<104;z+=3) {
    const x=spans[4*z+1]+1+Math.floor(rand()*4);
    const h = 3.6 + rand()*2.8;
    const shape = treeGrowth(542, x, z, z%2 ? 'CommonTree_3' : 'Birch_3', false, true);
    obstacles.push({kind:'tree',x,z,w:1,d:1,h});
    bank.push({ x:x-79.5,z:z+.5,h, ...shape });
  }
  const terrain = Uint8Array.from({length:size*size},(_,i)=>rgba[4*i+3]>127?1:0);
  const {mirrors,cover} = environmentField({size,seed:542,terrain,obstacles,bridges:[]},
    {Water:1,Road:2,Forest:3}, {Pine:1,Grove:2,Marsh:3,Canyon:4,Waste:5,Rift:6});
  const reflection = new THREE.DataTexture(mirrors,size,size);
  reflection.magFilter=reflection.minFilter=THREE.LinearFilter;
  reflection.needsUpdate=true;
  const flow = makeWater(geom,size,channelAxes(spans,size),shore,details,rand,reflection);
  flow.mesh.position.x = -size / 2;
  return { flow, details, shore, rand, reflection, bank, cover };
}

function populate(scene, [rocks, plants, camp, mineral, trees, core, log, bundle, pick, exterior, stalls, market, iron, gem], details, rand, bank, flow, windows, fire) {
  const sources = [rocks, plants, camp, trees, core, stalls, market].map(g => g.scene);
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
        if (child.isMesh) {
          child.castShadow = child.receiveShadow = true;
          const isTree = trees.scene.getObjectByName(name);
          if (isTree || plants.scene.getObjectByName(name)) {
            const wind = material => windMaterial(material, flow.clock, flow.detail, !!isTree, false);
            child.material = Array.isArray(child.material) ? child.material.map(wind) : wind(child.material);
          }
        }
      });
      templates.set(name, { group:new THREE.Group().add(object), size });
    }
    const { group, size } = templates.get(name), root = group.clone();
    if (width === null) {
      const max = name === 'Wagon' ? 2.8 : .95;
      root.scale.setScalar(Math.min(height / size.y, max / Math.hypot(size.x,size.z)));
    } else if (plants.scene.getObjectByName(name) || trees.scene.getObjectByName(name)) root.scale.set(width/size.y,height/size.y,depth/size.y);
    else root.scale.set(width/size.x, height/size.y, depth/size.z);
    root.rotation.y = yaw;
    root.position.set(x,y,z);
    scene.add(root);
    return root;
  };
  for (const {x,z,h,model,height,spread} of bank)
    place(model,x,0,z,z,h*spread,h*height,h*spread);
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
    const seam = exposedSeam(mineral.scene,{x,z,at:{x,z:z+1+d/2},rockHeight:h});
    seam.root.position.add(new THREE.Vector3(x,0,z));
    scene.add(seam.root);
    beds.push({vein,seam,kind});
    for (const p of mineDebris(x,z,x===0,rand))
      place('Pebble_Round_2',p.x,-.015,p.z,p.yaw,p.width,p.height,p.depth);
  }
  for (const kind of ['normal','rich']) {
    const rich = kind === 'rich';
    const x = rich ? 24.7 : 21.3, z = 120;
    const site = { x,z,at:{x,z:z+1},mine:kind,rockHeight:rich ? 2.4 : 1.25 };
    const bed = veinBed(site), style = veinStyle[kind];
    place(rich ? 'Rock_Medium_3' : 'Rock_Medium_1',bed.x,0,bed.z,.04,bed.scale*.94,bed.height*.92,bed.scale*.94);
    const vein = new THREE.Group().add(iron.scene.clone());
    if (rich) vein.add(veinGem(gem.scene));
    vein.position.set(bed.x,bed.height*style.height,bed.z);
    vein.scale.setScalar(style.scale);
    const seam = exposedSeam(iron.scene,site);
    seam.root.position.add(new THREE.Vector3(x,0,z));
    scene.add(vein,seam.root);
    beds.push({vein,seam,kind});
  }
  const fir=place('Pine_4',0,0,0,0,1,1,1);
  fir.removeFromParent();
  const tree=timberTree(standing,new THREE.Group().add(fir),log.scene);
  tree.root.position.set(standing.x,0,standing.z);
  const block=splittingBlock(hearth,log.scene,bundle.scene);
  block.root.position.set(hearth.x,0,hearth.z);
  place('FirePit',hearth.x,0,hearth.z,0,null,.65);
  for (let i=0;i<16;i++) {
    const angle=2*Math.PI*i/16;
    const h=3+rand()*3;
    place(i%2 ? 'Birch_4' : 'Pine_4',-20+Math.cos(angle)*8,0,119+Math.sin(angle)*8,angle,h,h,h);
  }
  const home = exterior.scene.getObjectByName('stonewatch_northwest').clone();
  home.position.set(house.x+house.w/2,0,house.z+house.d/2);
  home.traverse(c=>{if (c.isMesh) c.castShadow = c.receiveShadow = true;});
  windows.bind(home);
  scene.add(home);
  // 屋前草地展示游戏合包里的花丛，避开门口和铁匠摊位。
  meadowFlowers.filter(name => name.endsWith('_Group')).forEach((name, i) => {
    if (!plants.scene.getObjectByName(name)) return; // 旧扩展包仍可预览村屋。
    place(name, -10 + i * .84, .006, 139.65 + .28 * (i % 2), i * 2.4, .42, .42, .42);
  });
  const shop = place('Stall_Blacksmith',smith.x,0,smith.z,0,1,1,1);
  const dims = templates.get('Stall_Blacksmith').size;
  shop.scale.setScalar(1.8/dims.y);
  place('Anvil_Log',smith.x,0,smith.z+1,0,null,1);
  const lantern = place('Lantern_Wall',0,0,0,0,null,.46);
  fire.addLantern(smith,lantern);
  const supplies=isleSupplies(log.scene,bundle.scene,pick.scene);
  scene.add(tree.root,block.root,supplies.camp,supplies.quarry);
  return {beds,tree,block};
}

function disposeModels(roots) {
  const owned = new Set();
  for (const root of roots) root.traverse(obj => {
    if (!obj.isMesh) return;
    if (obj.isInstancedMesh) owned.add(obj);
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
  const [period,setPeriod] = useState(1);
  const [at, setAt] = useState('中央矿场'), [full,setFull] = useState(true);
  const [standingTree,setStandingTree] = useState(true);
  const [status,setStatus] = useState('正在载入河谷素材…');
  useEffect(() => {
    const canvas = surface.current;
    const renderer = new THREE.WebGLRenderer({canvas, antialias:true});
    renderer.setPixelRatio(Math.min(2,devicePixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(43,1,.1,260);
    const light = new ValleyLight(), windows = new WindowLights();
    scene.background = light.horizon;
    scene.fog = new THREE.Fog(0,45,105);
    const controls = new OrbitControls(camera,canvas);
    controls.maxPolarAngle = 1.4;
    controls.maxDistance = 66;
    controls.minDistance = 3;
    const sun = light.sun;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048,2048);
    Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:160});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = .035;
    scene.add(sun,sun.target,light.ambient);
    const {flow,details,shore,rand,reflection,bank,cover} = sampleWater();
    flow.detail.value = 2;
    scene.add(flow.mesh);
    const plane = new THREE.PlaneGeometry(160,160,160,160).rotateX(-Math.PI/2);
    const colors = [];
    for (let i=0; i<plane.attributes.position.count; i++) {
      const x = plane.attributes.position.getX(i), z = plane.attributes.position.getZ(i);
      const tint = quarryRim(x,z+.5,rand());
      const index = 4*(Math.min(159,Math.max(0,z+80))*160+Math.min(159,x+80));
      const moss = cover[index]/255, shade = cover[index+1]/255;
      colors.push(...QUARRY_TINT.map((n,c) => (1-tint*n)*(1-.42*shade)*(1-[.88,.3,.65][c]*moss)));
    }
    plane.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    const soil = new THREE.MeshStandardMaterial({vertexColors:true,color:0xdcc39c});
    const floor = new THREE.Mesh(plane,soil);
    floor.receiveShadow = true; floor.position.z = 80; scene.add(floor);
    let stopped = false, beds = [], tree, block, location, lastStrike = 0, cut=false, previous=0;
    const fitAspect = createIsleFraming(controls);
    const resize = new ResizeObserver(() => {
      const {clientWidth:w,clientHeight:h} = canvas;
      if (!w || !h) return;
      renderer.setSize(w,h,false);
      camera.aspect = w/h;
      camera.updateProjectionMatrix();
      fitAspect(location);
    });
    resize.observe(canvas);
    const fire=new CampEffects(scene,[hearth],url,[house]), lit=new Set();
    const chips = new HarvestFx(scene);
    const loader = new GLTFLoader(), files = ['nature_rocks.glb','nature_plants.glb','props_camp.glb','item_refined_iron.glb','nature_trees.glb',
      'props_core.glb','item_wood_log.glb','item_firewood.glb','pickaxe_bronze.glb',
      'village_exteriors.glb','props_smith.glb','props_market.glb','item_iron_ore.glb','item_raw_gem.glb'];
    const roots = [];
    const texture = new THREE.TextureLoader().load(url('dirt.webp'));
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set(37,37);
    soil.map = texture;
    show.current = (place,visible,part,standingTree) => {
      const {start,end} = DAY_PERIODS[part];
      light.apply(valleySky((start + end) * 30000));
      light.reflect(flow);
      windows.update(light.lamps);
      scene.fog.color.copy(light.horizon);
      const [cx,cz] = locations[place];
      light.focus(cx,cz);
      if (location !== place) {
        const [x,z,d] = locations[place];
        controls.target.set(x,place==='伐木与劈柴' ? 1.55 : .4,z);
        camera.position.set(x + d * .56,d * .74,z+d*.85);
        if (place==='村屋灯火') {
          controls.target.y=1.35;
          camera.position.set(x+2,5.65,z+11);
        }
        if (place==='两岸矿脉') {
          controls.target.y=1.05;
          camera.position.set(x+1,3.6,z+6.2);
        }
        location = place;
        fitAspect(place, true);
      }
      if (tree && cut===standingTree) {
        cut=!standingTree;
        if (cut) { tree.fell(performance.now()); lit.add(hearth.id); }
        else lit.clear();
      }
      for (const bed of beds) bed.vein.visible = visible;
    };
    show.current(at,full,period,standingTree);
    Promise.all(files.map(async file => {
      const model = await loader.loadAsync(url(file));
      if (stopped) disposeModels([model.scene]);
      else roots.push(model.scene);
      return model;
    })).then(models => {
      if (stopped) return;
      ({beds,tree,block}=populate(scene,models,details,rand,bank,flow,windows,fire));
      setStatus('');
    }).catch(error => { if (!stopped) setStatus('请检查铁心洲扩展预览包。' + error.message); });
    renderer.setAnimationLoop(time => {
      flow.clock.value = time / 1000;
      const beat = strikeNumber(flow.clock.value);
      for (const {vein,seam,kind} of beds) {
        if ((kind==='core' || kind==='normal' || kind==='rich') && vein.visible && beat>lastStrike) {
          seam.hit(time,1+(beat-1)%4);
          chips.hit(seam.point,kind,time,false);
        }
        seam.update(time,!vein.visible);
      }
      if (tree && block) {
        if (location==='伐木与劈柴' && beat>lastStrike) {
          const target=cut ? block : tree;
          target.hit(time);
          chips.hit(target.point,'wood',time,false);
        }
        tree.update(time,cut);
        block.update(time,cut);
      }
      fire.update(controls.target.x,controls.target.z,Math.min(.1,(time-previous)/1000),false,lit,light.lamps);
      previous=time;
      lastStrike = beat;
      chips.update(time);
      renderer.render(scene,camera);
    });
    return () => {
      stopped=true; show.current=null;
      renderer.setAnimationLoop(null); resize.disconnect(); controls.dispose();
      fire.dispose(); windows.dispose(); disposeModels([...roots,scene]); plane.dispose();
      chips.dispose(); flow.dispose(); shore.dispose(); reflection.dispose(); sun.shadow.dispose(); renderer.dispose();
    };
  }, []);
  useEffect(() => { show.current?.(at,full,period,standingTree); }, [at,full,status,period,standingTree]);
  return <main className="isle-preview">
    <canvas ref={surface} aria-label="铁心洲三维组合预览"/>
    <header><a href="?view=assets">‹ 返回素材浏览</a><strong>铁心洲</strong>
      {Object.keys(locations).map(key => <button key={key} aria-pressed={at===key} onClick={()=>setAt(key)}>{key}</button>)}
      {at==='伐木与劈柴' && <button onClick={()=>setStandingTree(!standingTree)}>{standingTree ? '伐倒并点火' : '恢复林木'}</button>}
      {at!=='村屋灯火' && at!=='伐木与劈柴' && <button onClick={()=>setFull(!full)}>{full ? '显示采尽状态' : '恢复矿石'}</button>}
    </header>
    <nav aria-label="昼夜预览">
      {DAY_PERIODS.map(({name},i)=><button key={name} aria-pressed={period===i} onClick={()=>setPeriod(i)}>{name}</button>)}
    </nav>
    <footer role="status">{status || '拖动旋转 · 滚轮或双指缩放 · 右键平移'}</footer>
  </main>;
}
