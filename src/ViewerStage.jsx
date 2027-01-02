import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { hideCollisionMeshes, loadPropModel, usePackedOcclusion } from './lib/propLoader.js';
import { createPreviewResources, textureKey, textureSlots } from './lib/previewResources.js';
import {
  applyQuality, createFrameMonitor, createLighting, deviceQuality, filterTextures,
  readQuality, resizePreview, saveQuality,
} from './lib/previewQuality.js';
import { createStageFloor, groundHeight } from './lib/stageFloor.js';
import { pointCamera, rememberCamera, restoreCamera, stopCameraInertia } from './StageTools.jsx';
import StageView from './StageView.jsx';
import CloudStage from './CloudStage.jsx';
import { moveCamera } from './lib/cloud.js';
import { parameters, read, save, useMemory } from './lib/workspace.js';
import { bindPose, humanPoses, retargetClip } from './lib/retarget.ts';
import { bindClothing, gameSocket, handModel, shieldFingers } from './lib/equipmentFit.js';
import grips from '../generated/shield-grips.json';
import { coverBody, mountShield } from './lib/characterFit.js';
import { mountedShoes, showGround } from './lib/groundPreview.js';
import { gameMaterials, showGameMaterials } from './lib/gamePreview.js';
import { gameRunRate, gameSideStep, runGait, sideClip } from './lib/gameGait.js';
import { creatureRate } from './lib/creatureGait.ts';
import { StridePose } from './lib/stridePose.ts';
import { createAxePlayer, fitAxe } from './lib/axe.js';
import { createStaffPlayer } from './lib/staff.js';
import { createMagic } from './lib/magic.js';
import { loadOpponent } from './lib/combat.js';

const sourcePoses = new WeakMap();
const sharedTextures = new WeakMap();
const textureOwners = new WeakMap();
// 图鉴原片段名对应游戏的 Walk 或 Move。软泥和小菇只有一个移动片段。
const walkingCreatures = new Set([
  '动物/Wolf.glb', '动物/Bull.glb', '怪物/大型/Demon.glb', '怪物/大型/BlueDemon.glb', '怪物/大型/MushroomKing.glb',
]);
const hoppingCreatures = new Set([
  '怪物/团状/GreenBlob.glb', '怪物/团状/PinkBlob.glb', '怪物/团状/GreenSpikyBlob.glb',
  '怪物/团状/Mushnub.glb', '怪物/团状/Mushnub_Evolved.glb',
]);

function textureSignature(texture) {
  return [
    texture.colorSpace, texture.channel, texture.mapping,
    texture.wrapS, texture.wrapT, texture.magFilter, texture.minFilter,
    texture.flipY, texture.generateMipmaps, texture.premultiplyAlpha,
    texture.repeat.x, texture.repeat.y, texture.offset.x, texture.offset.y,
    texture.center.x, texture.center.y, texture.rotation,
  ].join('|');
}

function shareModelTextures(root) {
  const materials = new Set();
  root.traverse(child => {
    const values = Array.isArray(child.material) ? child.material : child.material ? [child.material] : [];
    values.forEach(material => materials.add(material));
  });
  for (const material of materials) {
    for (const [key, texture] of Object.entries(material)) {
      if (!texture?.isTexture) continue;
      const image = textureKey(texture);
      if (!image || typeof image !== 'object') continue;
      let choices = sharedTextures.get(image);
      if (!choices) {
        choices = new Map();
        sharedTextures.set(image, choices);
      }
      const signature = textureSignature(texture);
      let canonical = choices.get(signature);
      if (!canonical) {
        canonical = texture;
        choices.set(signature, canonical);
        textureOwners.set(canonical, { count: 0, image, choices, signature });
      } else if (canonical !== texture) {
        material[key] = canonical;
        texture.dispose();
      }
      textureOwners.get(canonical).count++;
    }
  }
}

async function getCharacterAnimations(assetPath, resources, signal, name) {
  const cache = resources.animations;
  const key = JSON.stringify([assetPath,name]);
  let clips = cache.get(key);
  if (!clips) {
    const { scene, animations } = await resources.gltf(assetPath,signal,{clip:name});
    try {
      signal.throwIfAborted();
      const source = assetPath.startsWith('@animations/Human/') ? humanPoses(scene)
        : !assetPath.startsWith('@animations/') ? bindPose(scene) : null;
      if (source) for (const clip of animations) sourcePoses.set(clip,source);
      clips = animations;
    } finally { disposeRoot(scene); }
  }
  cache.delete(key);
  cache.set(key,clips);
  if (cache.size > 8) cache.delete(cache.keys().next().value);
  return clips;
}

function sampleTime(context) {
  if (!context) return 0;
  if (context.motionPlayer) return context.motionPlayer.time;
  return context.duration ? (context.mixers[0]?.time || 0) % context.duration : 0;
}
function captureView(context) {
  if (!context?.cameraKey || context.awaitingTextures) return null;
  return {
    cameraKey:context.cameraKey, key:context.clipKey, clip:context.assetClip, time:sampleTime(context),
    position:context.camera.position.toArray(), target:context.controls.target.toArray(),
  };
}

function seekTime(context, time) {
  if (!context) return;
  context.ended = false;
  if (context.motionPlayer) context.motionPlayer.seek(time);
  else {
    for (const mixer of context.mixers) mixer.setTime(Math.max(0, Math.min(time, context.duration - 1e-5)));
    context.holdShield?.();
  }
  context.lighting.shadow.needsUpdate = true;
}

function playCharacterClip(context, clipName, time = 0) {
  const clip = context.characterClips?.find(item => item.name === clipName);
  if (!clip) return;
  for (const previous of context.mixers) previous.stopAllAction();
  const { actor } = context;
  if (!actor.clips.has(clip)) {
    const sources = sourcePoses.get(clip);
    actor.clips.set(clip,retargetClip(clip,sources[actor.gender] || sources,actor.rest));
  }
  const mixer = new THREE.AnimationMixer(actor.root);
  mixer.clipAction(gameSideStep(actor.clips.get(clip), context.gameBody)).play();
  mixer.setTime(time);
  context.mixers = [mixer];
  context.duration = clip.duration;
  context.ended = false;
  context.holdShield?.();
}

async function loadModel(assetPath, materialMaps, resources, signal, identities) {
  const extension = assetPath.split('.').pop().toLowerCase();
  if (extension === 'gltf' || extension === 'glb') {
    const gltf = await resources.gltf(assetPath,signal,{identities});
    return { object: gltf.scene, animations: gltf.animations || [] };
  }
  if (extension === 'fbx' || extension === 'obj') return loadPropModel(assetPath, materialMaps);
  throw new Error('此文件格式不支持三维预览');
}

function decorateMeshes(root, anisotropy) {
  hideCollisionMeshes(root);
  root.traverse(child => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) {
      if (!material) continue;
      material.side = THREE.DoubleSide;
      usePackedOcclusion(child, material);
    }
  });
  shareModelTextures(root);
  filterTextures(root, anisotropy);
}

function disposeRoot(root) {
  if (!root) return;
  const geometries = new Set();
  const materials = new Set();
  const skeletons = new Set();
  root.traverse(child => {
    if (child.isInstancedMesh) child.dispose();
    if (child.skeleton) skeletons.add(child.skeleton);
    if (child.geometry && !child.isSprite) geometries.add(child.geometry);
    const values = Array.isArray(child.material) ? child.material : child.material ? [child.material] : [];
    values.forEach(mat => materials.add(mat));
  });
  materials.forEach(mat => {
    for (const value of Object.values(mat)) {
      if (!value?.isTexture) continue;
      const owner = textureOwners.get(value);
      if (!owner) {
        value.dispose();
        continue;
      }
      owner.count--;
      if (owner.count === 0) {
        owner.choices.delete(owner.signature);
        if (!owner.choices.size) sharedTextures.delete(owner.image);
        textureOwners.delete(value);
        value.dispose();
      }
    }
    mat.dispose();
  });
  // The bone texture belongs to the skeleton, not the mesh material.
  skeletons.forEach(skeleton => skeleton.dispose());
  geometries.forEach(item => item.dispose());
}

function fitSingleModel(root) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  const longest = Math.max(size.x, size.y, size.z);
  if (Number.isFinite(longest) && longest > 0) {
    root.scale.multiplyScalar(2.8 / longest);
    root.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(root);
    const center = scaledBox.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y += groundHeight - scaledBox.min.y;
  }
}

function positionCharacter(root) {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (!box.isEmpty()) {
    const center = box.getCenter(new THREE.Vector3());
    root.position.x -= center.x;
    root.position.z -= center.z;
    root.position.y += groundHeight - box.min.y;
  }
}

function frameTwoHanded(context, jump, reset) {
  const { camera, controls, rigScale: scale } = context;
  const distance = airborne => Math.max(airborne ? 4.8 : 4.08, 3.96 / camera.aspect) * scale;
  const height = airborne => (airborne ? 1.4 : 1.09) * scale;
  if (reset) {
    // View across the support arm so both palms remain visible in profile.
    controls.target.set(0, height(jump), 0.53 * scale);
    camera.position.set(0.95, 0.235, 0.23).multiplyScalar(distance(jump)).add(controls.target);
    camera.near = 0.01;
    camera.far = 150;
    camera.updateProjectionMatrix();
  } else {
    // Allow room for the full arc without losing the user's orbit or pan.
    camera.position.sub(controls.target).multiplyScalar(distance(jump) / distance(context.jumpView));
    controls.target.y += height(jump) - height(context.jumpView);
    camera.position.add(controls.target);
  }
  context.jumpView = jump;
  controls.update();
}

function frameCamera(context, root) {
  stopCameraInertia(context.controls);
  if (context.motionPlayer && context.staff) {
    const { camera, controls, rigScale:scale, staffView } = context;
    const wide = staffView === 'target' || staffView === 'area';
    // Leave headroom for the overhead cast as well as the ground glyph.
    const height = { solo: 4.18, run: 4.05, target: 5.07, area: 6.12 }[staffView];
    const distance = Math.max(height, (wide ? 5.98 : 3.2)/camera.aspect) * scale;
    controls.target.set(0, (wide ? 1.12 : 1.22)*scale, (wide ? 0.27 : -1.02)*scale);
    // View the stride from the free arm side so the moving staff clears the face.
    if (staffView === 'run') camera.position.set(0.58, 0.16, 0.80);
    else camera.position.set(wide ? -0.94 : -0.58, 0.24, wide ? 0.21 : 0.79);
    camera.position.multiplyScalar(distance).add(controls.target);
    camera.near = 0.01;
    camera.far = 150;
    camera.updateProjectionMatrix();
    controls.update();
    return;
  }
  if (context.motionPlayer) {
    frameTwoHanded(context, context.jumpView, true);
    return;
  }
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) return;
  const center = box.getCenter(new THREE.Vector3());
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const distance = Math.max(sphere.radius * 3.15, 3.8);
  context.controls.target.copy(center);
  context.camera.position.set(center.x + distance * 0.46, center.y + distance * 0.28, center.z + distance * 0.89);
  context.camera.near = Math.max(0.01, distance / 200);
  context.camera.far = Math.max(100, distance * 30);
  context.camera.updateProjectionMatrix();
  context.controls.update();
  context.frame = { center: center.clone(), distance };
}

function staffViewFor(clip) {
  if (clip.name === 'Staff_Run') return 'run';
  if (clip.name === 'Staff_Area') return 'area';
  return clip.target ? 'target' : 'solo';
}

export default function ViewerStage(props) {
  const [remote,setRemote] = useMemory('cloud', saved => {
    const render = parameters().get('render');
    return render ? render === 'cloud' : saved === true;
  });
  const model = props.mode === 'character' || /\.(glb|gltf|obj|fbx)$/i.test(props.asset?.previewPath);
  const [initialView, setInitialView] = useState(null);
  function switchMode(view) {
    setInitialView(view);
    setRemote(!remote);
  }
  if (model && remote) return <CloudStage {...props} {...{initialView,switchMode}}/>;
  return <LocalStage {...props} initialView={initialView} switchMode={model && props.cloud ? switchMode : null}/>;
}

export function LocalStage({ worker, switchMode, initialView, mode, lite, gameView, groundPreview, asset, character, poster, equipment, handItems, selection, animationLibrary, materialMaps, motion = {}, playback, cameraKey = mode }) {
  const { animation: characterAnimation, paused: animationPaused, speed: animationSpeed } = playback;
  const customMotion = mode === 'character' && !!motion.clip;
  const staff = customMotion && motion.kind === 'staff';
  const [phase, setPhase] = useState('');
  const opponentPath = customMotion && (motion.clip.impactFrames || motion.clip.target) && motion.opponent && motion.opponentPath;
  const motionRef = useRef(motion);
  const [finishLabel, setFinishLabel] = useState('');
  const hostRef = useRef(null);
  const contextRef = useRef(null);
  const loadIdRef = useRef(0);
  const framedKeyRef = useRef('');
  const gridPreferenceRef = useRef(true);
  const [loading, setLoading] = useState(false);
  const [keepFrame, setKeepFrame] = useState(false);
  const [opponentLoading, setOpponentLoading] = useState(false);
  const [received, setReceived] = useState(null);
  const libraryPath = mode === 'character' && !customMotion && animationLibrary?.path;
  const clipName = animationLibrary?.perClip ? characterAnimation : null;
  const pack = libraryPath && received?.path === libraryPath && received.name === clipName ? received : null;
  const animationLoading = opponentLoading || !!(libraryPath && !pack);
  const [surfaces, setSurfaces] = useState(null);
  const [original, setOriginal] = useState(false);
  const [surfaceStatus, setSurfaceStatus] = useState('');
  const [propLoading, setPropLoading] = useState(false);
  const [propError, setPropError] = useState('');
  const [error, setError] = useState('');
  const [clips, setClips] = useState([]);
  const [activeClip, setActiveClip] = useState(0);
  const [pace, setPace] = useState(0);
  const clip = clips[activeClip];
  const walk = walkingCreatures.has(asset?.path) && clip?.name === 'Walk';
  const showPace = mode === 'asset' && (walk ||
    (walkingCreatures.has(asset?.path) && ['Gallop', 'Run'].includes(clip?.name)) ||
    (hoppingCreatures.has(asset?.path) && clip?.name === 'Walk'));
  const [showGrid, setShowGrid] = useMemory('grid', true);
  const [ground, setGround] = useMemory('ground', '');
  const [strideDegrees, setStrideDegrees] = useMemory('stride', 0);
  const showStride = mode === 'character' && gameView && !!runGait(characterAnimation);
  const [groundFailed, setGroundFailed] = useState(false);
  const surface = gameView && groundPreview ? ground : '';
  const [boots, setBoots] = useState(false);
  const [retry, setRetry] = useState(0);
  const [quality, setQuality] = useState(readQuality);
  const [deviceLevel] = useState(deviceQuality);
  const [autoLevel, setAutoLevel] = useState(deviceLevel);
  const level = quality === 'auto' ? autoLevel : quality;
  const previewPath = asset?.previewPath || null;
  const canChoose = lite && (mode === 'character' || (asset?.litePreview && !previewPath?.startsWith('@')));
  // 自适应降档只调整渲染负担，已加载的高清预览贴图无需再传一份小图。
  const textureLevel = quality === 'auto' ? deviceLevel : quality;
  const size = canChoose && original ? 0 : textureLevel === 'high' ? 1024 : 512;
  useEffect(() => setOriginal(false), [previewPath]);
  const previewExt = previewPath?.split('.').pop().toLowerCase();
  const modelVisible = mode === 'character' ? Boolean(character) : ['gltf', 'glb', 'fbx', 'obj'].includes(previewExt);
  const imageVisible = mode === 'asset' && asset?.kind === 'image';
  const loadKey = useMemo(() => mode === 'character'
    ? JSON.stringify({ id: character?.id, selection, variants: customMotion && motion.library.variants })
    : `asset:${previewPath}`, [mode, character?.id, selection, previewPath, customMotion, motion.library]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setError('浏览器无法启动 WebGL。请启用硬件加速后重试。');
      return;
    }
    host.appendChild(renderer.domElement);
    if (worker) renderer.setClearColor(0x273830,1);

    const scene = new THREE.Scene();
    const lighting = createLighting(renderer, scene);
    if (lighting.software) setAutoLevel('smooth');
    const camera = new THREE.PerspectiveCamera(42, host.clientWidth / host.clientHeight, 0.01, 150);
    camera.position.set(2.2, 2.0, 4.6);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.7;
    controls.maxDistance = 80;
    controls.target.set(0, 1, 0);
    controls.update();

    const stageFloor = createStageFloor(scene, renderer);
    const { floor, grid } = stageFloor;
    const root = new THREE.Group();
    scene.add(root);

    const context = { worker, renderer, scene, lighting, camera, controls, root, grid, floor, mixers: [], actor: null, characterClips: null, animations: [], animationPaused, playbackSpeed: animationSpeed, frame: null, resources:createPreviewResources(lite) };
    contextRef.current = context;
    let lastDraw = 0, changed = true;
    controls.addEventListener('change', () => { changed = true; });
    controls.addEventListener('end', () => rememberCamera(context));
    const observer = new ResizeObserver(() => { changed = true; resizePreview(context, host); });
    observer.observe(host);
    const clock = new THREE.Timer();
    clock.connect(document);
    renderer.setAnimationLoop(() => {
      clock.update();
      if (!context.root.children.length || context.awaitingTextures) return;
      const delta = clock.getDelta();
      if (!context.animationPaused && !context.ended) {
        if (context.mixers.length || context.motionPlayer) lighting.shadow.needsUpdate = true;
        if (context.mixers.length && !context.loop && context.duration &&
            sampleTime(context) + delta * context.playbackSpeed >= context.duration) {
          seekTime(context, context.duration);
          context.ended = true;
          setFinishLabel('已完成');
        } else {
          for (const mixer of context.mixers) mixer.update(delta * context.playbackSpeed);
        }
        context.holdShield?.();
        if (!context.waitingForOpponent) {
          context.motionPlayer?.update(context.skipDelta ? 0 : Math.min(delta, 0.1) * context.playbackSpeed);
        }
        context.skipDelta = false;
      }
      controls.update();
      // 暂停或静态模型不必持续占用云端 GPU。保留低频刷新并立即响应镜头和材质变化。
      if (worker) {
        const now = performance.now();
        if (!changed && !lighting.shadow.needsUpdate && now - lastDraw < 1000) return;
        changed = false;
        lastDraw = now;
      }
      // 只在渲染这帧时应用，暂停、换动作和切回原素材均不改变混合器的输入。
      const strides = context.strideAngle && context.strides;
      try {
        if (strides) {
          if (context.motionPlayer?.applyStride) context.motionPlayer.applyStride(strides, context.strideAngle);
          else for (const pose of strides) pose.apply(context.strideAngle);
        }
        if (lighting.shadow.needsUpdate) {
          stageFloor.update(root.children[0]);
          if (!renderer.shadowMap.enabled) lighting.shadow.needsUpdate = false;
        }
        renderer.render(scene, camera);
        worker?.draw?.(renderer.domElement);
      } finally {
        if (strides) {
          for (const pose of strides) pose.restore();
          context.motionPlayer?.restoreStride?.();
        }
      }
      if (context.monitor?.(document.hidden ? 0 : delta)) {
        context.monitor = null;
        setAutoLevel('smooth');
      }
    });

    const persist = () => {
      rememberCamera(context);
      if (context.clipKey) save('cursor.' + context.clipKey, sampleTime(context));
    };
    window.addEventListener('pagehide', persist);
    return () => {
      window.removeEventListener('pagehide', persist);
      persist();
      observer.disconnect();
      renderer.setAnimationLoop(null);
      context.motionPlayer = null;
      clock.dispose();
      context.preview?.dispose();
      context.resources.clear();
      stageFloor.dispose();
      lighting.dispose();
      disposeRoot(scene);
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      contextRef.current = null;
    };
  }, []);

  // A UI change can replace a prop or set a pose while paused. Between
  // changes, both shadow maps are independent of orbit and zoom.
  useEffect(() => {
    if (contextRef.current) contextRef.current.lighting.shadow.needsUpdate = true;
  });

  useEffect(() => {
    const context = contextRef.current;
    if (context) applyQuality(context, level, hostRef.current);
  }, [level]);
  useEffect(() => {
    const context = contextRef.current;
    if (!context) return;
    context.monitor = quality === 'auto' && level === 'high' && modelVisible && context.root.children.length &&
      !loading && !animationLoading && !propLoading ? createFrameMonitor() : null;
  }, [quality, level, modelVisible, loading, animationLoading, propLoading]);

  useEffect(() => {
    const context = contextRef.current;
    if (!context) return;
    const token = ++loadIdRef.current;
    const key = cameraKey + '.' + (mode === 'asset' ? previewPath : characterAnimation);
    const view = !context.cameraKey && initialView?.key === key ? initialView : null;
    const resume = view ? view.time : context.clipKey === key ? sampleTime(context)
      : animationPaused ? read('cursor.' + key, 0) : 0;
    context.clipKey = key;
    context.duration = 0;
    context.ended = false;
    context.mixers = [];
    context.holdShield = null;
    context.strides = null;
    setSurfaces(null);
    context.propSlots = new Map();
    setSurfaceStatus('');
    context.motionPlayer = null;
    context.hasOpponent = false;
    context.waitingForOpponent = false;
    context.characterClips = null;
    setFinishLabel('');
    if (!modelVisible) {
      context.mixers = [];
      context.actor = null;
      context.characterClips = null;
      context.preview?.dispose();
      disposeRoot(context.root);
      context.root.clear();
      setBoots(false);
      context.floor.visible = false;
      context.grid.visible = false;
      setClips([]);
      setLoading(false);
      setOpponentLoading(false);
      setError('');
      return;
    }
    setKeepFrame(mode === 'character' && context.actor && framedKeyRef.current?.split(':')[0] === character.id);
    setLoading(true);
    setOpponentLoading(false);
    setError('');
    setClips([]);
    const staged = new THREE.Group();
    let entries = [], baseSlots, firstProp;
    const controller = new AbortController();
    const { signal } = controller;
    const identities = new Map();
    const load = path => loadModel(path,materialMaps,context.resources,signal,identities);
    const hands = customMotion ? [motion.variant.path] : [selection?.rightHand, selection?.leftHand].filter(Boolean);
    const paths = mode === 'character'
      ? [...Object.values(selection.slots || {}), ...selection.accessories, selection.hair, ...hands].filter(Boolean)
      : [previewPath];
    const bodySlots = ['Body', 'Arms', 'Legs', 'Feet'];
    let onlyHead = mode === 'character' && character.head && bodySlots.every(slot => selection.slots[slot]);
    if (mode === 'character') paths.unshift(onlyHead ? character.head : character.full);

    const body = equipment?.bodies.find(b => b.id === character?.id);
    const held = new Map();
    if (body && !customMotion) {
      for (const path of hands) {
        const id = handItems.find(item => item.path === path)?.itemId;
        const item = equipment.items.find(item => item.id === id);
        if (item) held.set(path,item);
      }
    }
    const requests = paths.map(path => load(held.has(path) ? '@preview/' + held.get(path).file : path));
    if (customMotion) requests.push(getCharacterAnimations(motion.rig.path,context.resources,signal));
    Promise.allSettled(requests).then(async results => {
      const rigClips = customMotion && results.pop();
      // 完整套装原本只加载头部。任何一件缺失时，改用全身补回没能覆盖的区域。
      if (loadIdRef.current === token && onlyHead && (results[0].status === 'rejected' ||
          bodySlots.some(slot => results[paths.indexOf(selection.slots[slot])].status === 'rejected'))) {
        if (results[0].status === 'fulfilled') disposeRoot(results[0].value.object);
        onlyHead = false;
        paths[0] = character.full;
        [results[0]] = await Promise.allSettled([load(character.full)]);
      }
      if (loadIdRef.current !== token) {
        results.forEach(result => { if (result.status === 'fulfilled') disposeRoot(result.value.object); });
        return;
      }
      const failures = results.filter(result => result.status === 'rejected');
      const valid = results.map(result => result.status === 'fulfilled' ? result.value : null);
      let shoes = null;
      if (customMotion && (!valid[0] || valid.slice(-hands.length).includes(null) ||
          !motion.library.clips.every(({ name }) => rigClips.value?.some(clip => clip.name === name)))) {
        valid.forEach(item => disposeRoot(item?.object));
        setLoading(false);
        setError('持物动作预览加载失败，请检查人物、动作文件和道具。');
        return;
      }
      valid.forEach(item => {
        if (!item) return;
        decorateMeshes(item.object, context.anisotropy);
      });
      if (mode === 'character') {
        context.mixers = [];
        context.animations = [];
        context.characterClips = null;
        context.actor = null;
        const base = valid[0];
        if (!base) {
          valid.forEach(item => disposeRoot(item?.object));
          setLoading(false);
          setError('人物模型加载失败，请重新选择体型。');
          return;
        }
        const parts = [], mounts = [];
        if (!onlyHead) {
          const covered = Object.entries(selection.slots).filter(([, file]) => valid[paths.indexOf(file)]).map(([key]) => key);
          coverBody(base.object, character.id, new Set(covered));
        }
        staged.add(base.object);
        context.actor = { root:base.object, gender:character.gender, rest:bindPose(base.object), clips:new WeakMap() };
        const handStart = paths.length - hands.length;
        const props = new Map();
        for (let index = 1; index < valid.length; index++) {
          const item = valid[index];
          if (!item) continue;
          const itemPath = paths[index];
          if (customMotion && index >= handStart) {
            props.set(itemPath, staff ? item.object : fitAxe(item.object, motion.variant, motion.rig.scale));
          } else if (index >= handStart) {
            mounts.push([itemPath,item.object]);
          } else {
            // 与游戏一致，保留每个部件自己的逆绑定矩阵，所有蒙皮引用人物的同一组骨骼。
            item.object.traverse(mesh => { if (mesh.isSkinnedMesh) bindClothing(base.object,mesh); });
            staged.add(item.object);
            parts.push(item.object);
          }
        }
        shoes = mountedShoes(staged, paths, valid, selection.slots);
        context.strides = [StridePose.fromModel(base.object)].filter(Boolean);
        entries = gameMaterials(base.object, parts, character.id);
        positionCharacter(staged);
        for (const [path, object] of mounts) {
          const item = held.get(path);
          if (item) {
            const socket = gameSocket(base.object,body,item.socket);
            socket.add(handModel(object,item,body,null,false));
            if (item.kind === 'shield') context.holdShield = shieldFingers(base.object,grips.characters[character.id].fingers);
          } else if (path === selection.leftHand) {
            context.holdShield = mountShield(base.object,object,path,character.id,[]);
            if (!context.holdShield) disposeRoot(object);
          } else disposeRoot(object);
        }
        context.holdShield?.();
        if (customMotion) {
          // 播放器会把所有换过的道具留在挂点下。分开管理贴图，调精度时只读取手上这一件。
          baseSlots = textureSlots(staged,entries);
          firstProp = textureSlots(props.get(motion.variant.path),[]);
          context.propSlots.set(motion.variant.path,firstProp);
          context.rigScale = motion.rig.scale;
          context.jumpView = !!motionRef.current.clip.takeoffFrame;
          context.staff = staff;
          if (staff) context.staffView = staffViewFor(motionRef.current.clip);
          const complete = next => setFinishLabel(next === 'Axe_1H_Rest' ? '休息中' : '已完成 · 待机');
          if (staff) {
            staged.position.z -= 1.12 * motion.rig.scale;
            context.motionPlayer = createStaffPlayer(base.object, [], props, rigClips.value,
              motion.rig, createMagic(motion.library.particles), complete, setPhase);
          } else {
            context.motionPlayer = createAxePlayer(base.object, [], props, rigClips.value, complete);
            context.motionPlayer.setGameBody(context.gameBody);
          }
          context.motionPlayer.play({ ...motionRef.current, variant: motion.variant });
          context.lastAction = motionRef.current.clip.name;
          context.lastReplay = motionRef.current.replay;
          // Place the animated shoes on the surface, independent of the rest pose
          // bounds, which can include a cloak or other long clothing.
          const feet = shoes || (!onlyHead && base.object);
          if (feet) {
            context.motionPlayer.sampleGround?.();
            staged.updateMatrixWorld(true);
            const box = new THREE.Box3();
            feet.traverse(child => { if (child.isSkinnedMesh) box.expandByObject(child, true); });
            if (!box.isEmpty()) staged.position.y += groundHeight - box.min.y;
          }
          context.motionPlayer.ground(groundHeight - staged.position.y);
          if (resume && motionRef.current.clip.name === characterAnimation) context.motionPlayer.seek(resume);
          context.skipDelta = true;
        }
      } else if (valid[0]) {
        staged.add(valid[0].object);
        let visibleMeshes = 0;
        let bones = 0;
        valid[0].object.traverse(node => {
          if (node.isMesh) visibleMeshes++;
          if (node.isBone) bones++;
        });
        if (!visibleMeshes && bones) {
          const skeleton = new THREE.SkeletonHelper(valid[0].object);
          skeleton.material.dispose();
          skeleton.material = new THREE.LineBasicMaterial({ color: '#d8be86', depthTest: false });
          staged.add(skeleton);
        }
        fitSingleModel(staged);
        const animationList = valid[0].animations;
        if (animationList.length) {
          const mixer = new THREE.AnimationMixer(valid[0].object);
          const index = Math.min(animationList.length - 1, view?.clip ?? read('clip.' + previewPath, 0));
          context.assetClip = index;
          context.duration = animationList[index].duration;
          mixer.clipAction(animationList[index]).play();
          if (resume) mixer.setTime(resume);
          context.mixers = [mixer];
          context.animations = animationList;
          setClips(animationList.map((clip, index) => ({
            name: clip.name || `动画 ${index + 1}`, index, duration:clip.duration,
          })));
          setActiveClip(index);
        } else {
          context.mixers = [];
          context.animations = [];
        }
      }
      if (!staged.children.length) {
        setError(failures[0]?.reason?.message || '模型未能加载');
        setLoading(false);
        return;
      }
      context.preview?.dispose();
      context.preview = null;
      disposeRoot(context.root);
      context.root.clear();
      staged.visible = false;
      context.awaitingTextures = true;
      context.root.add(staged);
      setBoots(Boolean(shoes));
      context.lighting.shadow.needsUpdate = true;
      context.floor.visible = true;
      context.grid.visible = gridPreferenceRef.current;
      const frameKey = mode === 'character' ? character?.id + (staff ? ':staff' : customMotion ? ':axe' : '') : '';
      if (mode === 'asset' || framedKeyRef.current !== frameKey) {
        frameCamera(context, staged);
        restoreCamera(context, cameraKey + '.' + (frameKey || previewPath),view);
        framedKeyRef.current = frameKey;
      }
      setError(failures.length ? `${failures.length} 个部件加载失败，已显示其余模型。` : '');
      setSurfaces({ staged, entries, slots:baseSlots || textureSlots(staged,entries), firstProp,
        token, resume, characterAnimation, replay:playback.replayId });
    }).catch(error => {
      if (!staged.parent) disposeRoot(staged);
      if (loadIdRef.current !== token) return;
      setLoading(false);
      setError('模型装配失败 · ' + error.message);
    });
    return () => { loadIdRef.current++; controller.abort(); };
  }, [loadKey, modelVisible, customMotion, materialMaps, retry]);

  // 材质和分辨率切换只更新贴图，不重建角色、相机或时间轴。
  useEffect(() => {
    const context = contextRef.current;
    if (!context || !surfaces || surfaces.token !== loadIdRef.current) return;
    const { entries,slots,staged,firstProp } = surfaces;
    const controller = new AbortController();
    const { signal } = controller;
    const high = level === 'high';
    let next, committed = false;
    async function update(game) {
      if (game) next = showGameMaterials(entries,high,context.anisotropy,context.resources.gameLoader(signal),true);
      const pending = Promise.all([
        context.resources.prepare(slots,game,size,signal),
        !staged.visible && firstProp ? context.resources.prepare(firstProp,false,size,signal) : null,
        next?.ready,
      ]);
      // 先启动贴图请求，让网络传输与摄影棚反射的预热并行。
      context.lighting.prepare(high);
      const [apply,applyProp] = await pending;
      if (signal.aborted || !staged.parent) return;
      context.preview?.dispose();
      apply();
      applyProp?.();
      next?.apply();
      context.preview = next;
      committed = true;
      context.lighting.game(Boolean(game),high);
      context.lighting.shadow.needsUpdate = true;
      staged.visible = true;
      context.awaitingTextures = false;
      setLoading(false);
      setSurfaceStatus('');
    }
    setSurfaceStatus('loading');
    update(gameView).catch(async () => {
      if (signal.aborted) return;
      next?.dispose();
      next = null;
      if (gameView) {
        try {
          await update(false);
          if (!signal.aborted) setSurfaceStatus('failed');
          return;
        } catch { /* 原图也无法读取时提供重试入口。 */ }
      }
      if (!signal.aborted) {
        setSurfaceStatus('unavailable');
        setLoading(false);
      }
    });
    return () => {
      controller.abort();
      if (!committed) next?.dispose();
    };
  }, [surfaces, size, level, gameView]);

  useEffect(() => {
    const context = contextRef.current;
    setGroundFailed(false);
    if (!context || !surface) return;
    const controller = new AbortController();
    const preview = showGround(context.floor, surface, level === 'high', boots, context.resources.gameLoader(controller.signal));
    let active = true;
    preview.ready.catch(() => { if (active) setGroundFailed(true); });
    return () => { active = false; controller.abort(); preview.dispose(); };
  }, [surface, level, boots]);

  useEffect(() => {
    gridPreferenceRef.current = showGrid;
    const context = contextRef.current;
    if (context) context.grid.visible = showGrid && modelVisible;
  }, [showGrid, modelVisible]);
  // 片段和装配并行传输。只有当前装配与当前片段都就绪后才绑定，换动作无需重建人物。
  useEffect(() => {
    const context = contextRef.current;
    if (!context || !libraryPath) {
      setReceived(null);
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    getCharacterAnimations(libraryPath,context.resources,signal,clipName).then(clips => {
      if (!signal.aborted) setReceived({path:libraryPath,name:clipName,clips});
    }).catch(error => {
      if (!signal.aborted) setReceived({path:libraryPath,name:clipName,error:'动作库加载失败 · ' + error.message});
    });
    return () => controller.abort();
  }, [libraryPath,clipName,retry]);

  useEffect(() => {
    const context = contextRef.current;
    if (!context || !pack?.clips || surfaces?.token !== loadIdRef.current || !context.actor) return;
    const resume = !context.characterClips && surfaces.characterAnimation === characterAnimation &&
      surfaces.replay === playback.replayId ? surfaces.resume : 0;
    context.characterClips = pack.clips;
    context.clipKey = cameraKey + '.' + characterAnimation;
    setFinishLabel('');
    playCharacterClip(context,characterAnimation,resume);
  }, [surfaces,pack,characterAnimation,cameraKey,playback.replayId]);
  useEffect(() => {
    const context = contextRef.current;
    if (mode === 'asset' && context?.mixers.length) {
      setFinishLabel('');
      seekTime(context,0);
    }
  }, [mode,playback.replayId]);
  useEffect(() => { motionRef.current = motion; }, [motion]);
  useEffect(() => {
    const context = contextRef.current;
    const player = context?.motionPlayer;
    if (!customMotion || !player) return;
    context.clipKey = cameraKey + '.' + characterAnimation;
    setFinishLabel('');
    const time = player.time;
    const preserve = context.lastAction === motion.clip.name && context.lastReplay === motion.replay;
    player.play(motionRef.current);
    if (preserve) player.seek(time);
    context.lastAction = motion.clip.name;
    context.lastReplay = motion.replay;
    if (staff && context.staffView !== staffViewFor(motion.clip)) {
      context.staffView = staffViewFor(motion.clip);
      frameCamera(context, context.root);
    }
    const jump = !!motion.clip.takeoffFrame;
    if (!staff && jump !== context.jumpView) frameTwoHanded(context, jump, false);
    context.skipDelta = true;
  }, [customMotion, staff, motion.clip, motion.loop, motion.replay]);
  useEffect(() => {
    if (motion.finish) contextRef.current?.motionPlayer?.finish?.();
  }, [motion.finish]);
  useEffect(() => {
    const context = contextRef.current;
    const player = context?.motionPlayer;
    const variant = motion.variant;
    setPropError('');
    if (!customMotion || !player || loading) return;
    const known = context.propSlots.get(variant.path);
    if (known && !known.size) {
      player.setVariant(variant);
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    let object;
    async function equip() {
      if (!known) {
        setPropLoading(true);
        ({ object } = await loadModel(variant.path,materialMaps,context.resources,signal,new Map()));
        signal.throwIfAborted();
        decorateMeshes(object,context.anisotropy);
      }
      const slots = known || textureSlots(object,[]);
      const apply = await context.resources.prepare(slots,false,size,signal);
      if (signal.aborted || player !== context.motionPlayer) return;
      apply();
      if (object) {
        player.mount(variant.path, staff ? object : fitAxe(object,variant,motion.rig.scale));
        context.propSlots.set(variant.path,slots);
        object = null;
      }
      player.setVariant(variant);
      context.lighting.shadow.needsUpdate = true;
    }
    equip().catch(() => {
      if (!signal.aborted) setPropError('道具加载失败，保留之前的道具。');
    }).finally(() => {
      disposeRoot(object);
      if (!signal.aborted) setPropLoading(false);
    });
    return () => { controller.abort(); setPropLoading(false); };
  }, [customMotion, staff, motion.variant, motion.rig, loading, loadKey, materialMaps, size]);
  useEffect(() => {
    const player = contextRef.current?.motionPlayer;
    player?.setPreview(motionRef.current);
  }, [motion.stump, motion.opponent, motion.effects]);
  useEffect(() => {
    const context = contextRef.current;
    const player = context?.motionPlayer;
    if (!opponentPath || !player || loading || context.hasOpponent) return;
    // A preview-only character can be hidden or changed without reloading the
    // main model. Delay the first strike until its counterpart is ready.
    let active = true;
    context.waitingForOpponent = true;
    setOpponentLoading(true);
    const controller = new AbortController();
    const readClips = name => getCharacterAnimations(animationLibrary.path,context.resources,controller.signal,name);
    const animations = animationLibrary.perClip
      ? Promise.all([readClips('Idle_Loop'),readClips('Hit_Chest')]).then(packs => packs.flat())
      : readClips();
    animations.then(clips => active && loadOpponent(opponentPath,clips,context.resources,controller.signal))
      .then(partner => {
        if (!active || context.motionPlayer !== player) {
          disposeRoot(partner?.object);
          return;
        }
        player.setOpponent(partner);
        context.hasOpponent = true;
      }).catch(() => {
        if (active) setError('对手加载失败，仍可预览角色动作。');
      }).finally(() => {
        if (active) {
          context.waitingForOpponent = false;
          context.skipDelta = true;
          setOpponentLoading(false);
        }
      });
    return () => {
      active = false;
      controller.abort();
      context.waitingForOpponent = false;
      setOpponentLoading(false);
    };
  }, [loading, opponentPath, animationLibrary?.path, loadKey]);
  useEffect(() => {
    const context = contextRef.current;
    if (context) {
      context.animationPaused = animationPaused;
      context.loop = playback.loop;
      const body = gameView ? character?.id : undefined;
      if (context.gameBody !== body) {
        context.gameBody = body;
        context.motionPlayer?.setGameBody?.(body);
        if (context.characterClips && sideClip(characterAnimation)) {
          playCharacterClip(context, characterAnimation, context.mixers[0]?.time ?? 0);
        }
      }
      const rate = mode === 'character' ? gameRunRate(body, characterAnimation)
        : showPace && pace ? creatureRate(walk, pace) : 1;
      context.playbackSpeed = animationSpeed * rate;
      context.lighting.shadow.needsUpdate = true;
    }
  }, [animationPaused, animationSpeed, mode, gameView, character?.id, characterAnimation, playback.loop, showPace, pace, walk]);
  useEffect(() => {
    const context = contextRef.current;
    if (!context) return;
    context.strideAngle = showStride ? strideDegrees * Math.PI / 180 : 0;
    context.lighting.shadow.needsUpdate = true;
  }, [showStride, strideDegrees]);

  function resetView() {
    const context = contextRef.current;
    if (context?.root.children.length) frameCamera(context, context.root);
  }
  function chooseQuality(value) {
    if (value === 'auto') setAutoLevel(contextRef.current?.lighting.software ? 'smooth' : deviceLevel);
    setQuality(value);
    saveQuality(value);
  }
  function changeClip(index) {
    const context = contextRef.current;
    const mixer = context?.mixers[0];
    if (!mixer || !context.animations?.[index]) return;
    mixer.stopAllAction();
    mixer.clipAction(context.animations[index]).reset().play();
    mixer.setTime(0);
    context.duration = context.animations[index].duration;
    context.ended = false;
    setFinishLabel('');
    context.assetClip = index;
    save('clip.' + previewPath, index);
    setActiveClip(index);
  }
  // 混合器在渲染后的 effect 中切换，播放条必须直接按本次选择取时长。
  const selectedClip = mode === 'character'
    ? pack?.clips?.find(clip => clip.name === characterAnimation)
    : clips[activeClip];
  const duration = customMotion ? motion.clip.duration
    : selectedClip?.duration || animationLibrary?.durations?.[characterAnimation] || 0;


  function detail() {
    const ctx = contextRef.current;
    const hand = ctx?.root.getObjectByName(selection?.leftHand && !customMotion ? 'hand_l' : 'hand_r');
    if (!hand) return;
    stopCameraInertia(ctx.controls);
    const target = hand.getWorldPosition(new THREE.Vector3());
    const offset = ctx.camera.position.clone().sub(ctx.controls.target).normalize().multiplyScalar(1.55);
    ctx.controls.target.copy(target);
    ctx.camera.position.copy(target).add(offset);
    ctx.controls.update();
    rememberCamera(ctx);
  }

  function command(type,value) {
    const ctx = contextRef.current;
    if (!ctx) return;
    switch (type) {
      case 'gesture': moveCamera(ctx,value); break;
      case 'reset': resetView(); rememberCamera(ctx); break;
      case 'detail': detail(); break;
      case 'auto': ctx.controls.autoRotate = !!value; break;
      case 'point': pointCamera(ctx,value); break;
      case 'grid': setShowGrid(!!value); break;
      case 'original': setOriginal(!!value); break;
      case 'retry': setRetry(n => n + 1); break;
      case 'quality': if (['auto','high','smooth'].includes(value)) chooseQuality(value); break;
      case 'pace': if ([0,.6,1].includes(value)) setPace(value); break;
      case 'stride': if ([0,45,-45].includes(value)) setStrideDegrees(value); break;
      case 'ground': if (['','grass','forest','dirt','wet','stone'].includes(value)) setGround(value); break;
      case 'clip': if (mode === 'asset' && Number.isInteger(value)) changeClip(value); break;
      case 'seek':
        if (Number.isFinite(value) && duration) {
          setFinishLabel('');
          seekTime(ctx,Math.max(0,Math.min(duration,value)));
        }
        break;
    }
    if (worker && ['point','reset','detail','seek'].includes(type)) worker.view(captureView(ctx));
  }
  const state = {
    loading, animationLoading, propLoading, surfaceStatus, propError, groundFailed,
    error:error || pack?.error || (surfaceStatus === 'unavailable' ? '贴图加载失败，请重试或切换精度。' : ''),
    canChoose, original, showPace, pace, showStride, strideDegrees, ground, quality, autoLevel,
    showGrid, activeClip, duration, modelVisible, imageVisible, keepFrame:!!keepFrame,
    clips:mode === 'asset' ? clips : [], timeline:!!(customMotion || mode === 'character' && animationLibrary || clips.length),
    note:finishLabel || (staff && phase !== playback.label ? phase : ''), finished:!!finishLabel,
  };
  useEffect(() => {
    if (!worker) return;
    worker.command = command;
    worker.status(state);
  });
  useEffect(() => {
    if (!worker) return;
    const id = setInterval(() => worker.view(captureView(contextRef.current)),80);
    return () => clearInterval(id);
  }, [worker]);

  const canvas = <div ref={hostRef} className="stage-canvas" style={{ visibility:modelVisible ? 'visible' : 'hidden' }}/>;
  if (worker) return canvas;
  return <StageView {...{ mode,asset,poster,gameView,groundPreview,playback,state,command }}
    switchMode={switchMode && (() => switchMode(captureView(contextRef.current)))}
    sample={() => sampleTime(contextRef.current)}>{canvas}</StageView>;
}
