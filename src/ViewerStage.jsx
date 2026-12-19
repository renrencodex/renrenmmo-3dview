import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { hideCollisionMeshes, loadPropModel, usePackedOcclusion } from './lib/propLoader.js';
import {
  applyQuality, createFrameMonitor, createLighting, deviceQuality, filterTextures,
  qualityLevels, readQuality, resizePreview, saveQuality,
} from './lib/previewQuality.js';
import { createStageFloor, groundHeight } from './lib/stageFloor.js';
import { LoaderCircle, ScanFace } from './icons.jsx';
import { StageTools, Timeline, rememberCamera, restoreCamera } from './StageTools.jsx';
import { read, save, useMemory } from './lib/workspace.js';
import { assetUrl, displayName, modelUrl } from './lib/assets.js';
import { bindPose, retargetClip } from './lib/retarget.js';
import { bindClothing, gameSocket, handModel, shieldFingers } from './lib/equipmentFit.js';
import grips from '../generated/shield-grips.json';
import { coverBody, mountShield } from './lib/characterFit.js';
import { mountedShoes, showGround } from './lib/groundPreview.js';
import { gameMaterials, showGameMaterials } from './lib/gamePreview.js';
import { gameRunRate, gameSideStep, runGait, sideClip } from './lib/gameGait.js';
import { bounceOffset, creatureGait, creatureRate } from './lib/creatureGait.ts';
import { StridePose } from './lib/stridePose.ts';
import { createAxePlayer, fitAxe } from './lib/axe.js';
import { createStaffPlayer } from './lib/staff.js';
import { createMagic } from './lib/magic.js';
import { loadOpponent } from './lib/combat.js';

const gltfLoader = new GLTFLoader();
THREE.Cache.enabled = true;
const characterAnimationCache = new Map();
const sourcePoses = new WeakMap();
const sharedTextures = new WeakMap();
const textureOwners = new WeakMap();
const creatureModels = new Map([
  ['动物/Wolf.glb', 'wolf'], ['动物/Bull.glb', 'bull'],
  ['怪物/大型/Demon.glb', 'demon'], ['怪物/大型/BlueDemon.glb', 'demonAzure'],
  ['怪物/大型/MushroomKing.glb', 'mushroomKing'],
  ['怪物/团状/GreenBlob.glb', 'slime'], ['怪物/团状/PinkBlob.glb', 'slimeRose'],
  ['怪物/团状/GreenSpikyBlob.glb', 'slimeThorn'],
  ['怪物/团状/Mushnub.glb', 'mushroom'], ['怪物/团状/Mushnub_Evolved.glb', 'mushroomBloom'],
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
      if (!texture?.isTexture || !texture.source?.data || typeof texture.source.data !== 'object') continue;
      const image = texture.source.data;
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

function getCharacterAnimations(assetPath) {
  if (!characterAnimationCache.has(assetPath)) {
    const request = loadModel(assetPath).then(result => {
      if (!assetPath.startsWith('@animations/')) {
        const source = bindPose(result.object);
        for (const clip of result.animations) sourcePoses.set(clip, source);
      }
      disposeRoot(result.object);
      return result.animations;
    }).catch(error => {
      characterAnimationCache.delete(assetPath);
      throw error;
    });
    characterAnimationCache.set(assetPath, request);
  }
  return characterAnimationCache.get(assetPath);
}

function sampleTime(context) {
  if (!context) return 0;
  if (context.motionPlayer) return context.motionPlayer.time;
  return context.duration ? (context.mixers[0]?.time || 0) % context.duration : 0;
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
  if (!actor.clips.has(clip)) actor.clips.set(clip,retargetClip(clip,sourcePoses.get(clip),actor.rest));
  const mixer = new THREE.AnimationMixer(actor.root);
  mixer.clipAction(gameSideStep(actor.clips.get(clip), context.gameBody)).play();
  mixer.setTime(time);
  context.mixers = [mixer];
  context.duration = clip.duration;
  context.ended = false;
  context.holdShield?.();
}

async function loadModel(assetPath, materialMaps) {
  const extension = assetPath.split('.').pop().toLowerCase();
  if (extension === 'gltf' || extension === 'glb') {
    const gltf = await gltfLoader.loadAsync(modelUrl(assetPath));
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
    return scaledBox.max.y - scaledBox.min.y;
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

export default function ViewerStage({ mode, gameView, groundPreview, asset, character, equipment, handItems, selection, animationLibrary, materialMaps, motion = {}, playback, cameraKey = mode }) {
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
  const characterAnimationRef = useRef(characterAnimation);
  const [loading, setLoading] = useState(false);
  const [animationLoading, setAnimationLoading] = useState(false);
  const [entries, setEntries] = useState(null);
  const [surfaceStatus, setSurfaceStatus] = useState('');
  const [propLoading, setPropLoading] = useState(false);
  const [propError, setPropError] = useState('');
  const [error, setError] = useState('');
  const [clips, setClips] = useState([]);
  const [activeClip, setActiveClip] = useState(0);
  const [pace, setPace] = useState(0);
  const clip = clips[activeClip];
  const creature = mode === 'asset' && creatureModels.get(asset?.path);
  const gait = creature && ['Gallop', 'Run', 'Walk'].includes(clip?.name) ? creatureGait(creature) : undefined;
  const [showGrid, setShowGrid] = useMemory('grid', true);
  const [ground, setGround] = useMemory('ground', '');
  const [strideDegrees, setStrideDegrees] = useMemory('stride', 0);
  const showStride = mode === 'character' && gameView && !!runGait(characterAnimation);
  const [groundFailed, setGroundFailed] = useState(false);
  const surface = gameView && groundPreview ? ground : '';
  const [boots, setBoots] = useState(false);
  const [retry, setRetry] = useState(0);
  const [quality, setQuality] = useState(readQuality);
  const [autoLevel, setAutoLevel] = useState(deviceQuality);
  const level = quality === 'auto' ? autoLevel : quality;
  const previewPath = asset?.previewPath || null;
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

    const scene = new THREE.Scene();
    const lighting = createLighting(renderer, scene);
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

    const context = { renderer, scene, lighting, camera, controls, root, grid, floor, mixers: [], actor: null, characterClips: null, animations: [], animationPaused, playbackSpeed: animationSpeed, frame: null };
    contextRef.current = context;
    controls.addEventListener('end', () => rememberCamera(context));
    const observer = new ResizeObserver(() => resizePreview(context, host));
    observer.observe(host);
    const clock = new THREE.Timer();
    clock.connect(document);
    renderer.setAnimationLoop(() => {
      clock.update();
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
      // 只在渲染这帧时应用，暂停、换动作和切回原素材均不改变混合器的输入。
      const strides = context.strideAngle && context.strides;
      const hop = context.hop;
      try {
        if (hop && context.duration) root.position.z = bounceOffset(hop, sampleTime(context) / context.duration, context.assetHeight);
        if (strides) {
          if (context.motionPlayer?.applyStride) context.motionPlayer.applyStride(strides, context.strideAngle);
          else for (const pose of strides) pose.apply(context.strideAngle);
        }
        if (lighting.shadow.needsUpdate) stageFloor.update(root.children[0]);
        renderer.render(scene, camera);
      } finally {
        if (hop) root.position.z = 0;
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
    const resume = context.clipKey === key ? sampleTime(context) : animationPaused ? read('cursor.' + key, 0) : 0;
    context.clipKey = key;
    context.duration = 0;
    context.ended = false;
    context.mixers = [];
    context.preview?.dispose();
    context.holdShield = null;
    context.strides = null;
    context.hop = null;
    setEntries(null);
    context.motionPlayer = null;
    context.hasOpponent = false;
    context.waitingForOpponent = false;
    context.characterClips = null;
    setFinishLabel('');
    if (!modelVisible) {
      context.mixers = [];
      context.actor = null;
      context.characterClips = null;
      disposeRoot(context.root);
      context.root.clear();
      setBoots(false);
      context.floor.visible = false;
      context.grid.visible = false;
      setClips([]);
      setLoading(false);
      setAnimationLoading(false);
      setError('');
      return;
    }
    setLoading(true);
    setAnimationLoading(false);
    setError('');
    setClips([]);
    const staged = new THREE.Group();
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
    const requests = paths.map(path => loadModel(held.has(path) ? '@preview/' + held.get(path).file : path, materialMaps));
    if (customMotion) requests.push(getCharacterAnimations(motion.rig.path));
    Promise.allSettled(requests).then(async results => {
      const rigClips = customMotion && results.pop();
      // 完整套装原本只加载头部。任何一件缺失时，改用全身补回没能覆盖的区域。
      if (loadIdRef.current === token && onlyHead && (results[0].status === 'rejected' ||
          bodySlots.some(slot => results[paths.indexOf(selection.slots[slot])].status === 'rejected'))) {
        if (results[0].status === 'fulfilled') disposeRoot(results[0].value.object);
        onlyHead = false;
        paths[0] = character.full;
        [results[0]] = await Promise.allSettled([loadModel(character.full, materialMaps)]);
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
        THREE.Cache.clear();
        setLoading(false);
        setError('持物动作预览加载失败，请检查人物、动作文件和道具。');
        return;
      }
      valid.forEach(item => {
        if (!item) return;
        decorateMeshes(item.object, context.anisotropy);
      });
      THREE.Cache.clear();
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
        context.actor = { root:base.object, rest:bindPose(base.object), clips:new Map() };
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
        setEntries(gameMaterials(base.object, parts, character.id));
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
        context.assetHeight = fitSingleModel(staged);
        const animationList = valid[0].animations;
        if (animationList.length) {
          const mixer = new THREE.AnimationMixer(valid[0].object);
          const index = Math.min(animationList.length - 1, read('clip.' + previewPath, 0));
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
      context.lighting.prepare();
      disposeRoot(context.root);
      context.root.clear();
      context.root.add(staged);
      setBoots(Boolean(shoes));
      context.lighting.shadow.needsUpdate = true;
      context.floor.visible = true;
      context.grid.visible = gridPreferenceRef.current;
      const frameKey = mode === 'character' ? character?.id + (staff ? ':staff' : customMotion ? ':axe' : '') : '';
      if (mode === 'asset' || framedKeyRef.current !== frameKey) {
        frameCamera(context, staged);
        restoreCamera(context, cameraKey + '.' + (frameKey || previewPath));
        framedKeyRef.current = frameKey;
      }
      setError(failures.length ? `${failures.length} 个部件加载失败，已显示其余模型。` : '');
      setLoading(false);
      if (mode === 'character' && !customMotion && animationLibrary?.path && context.actor) {
        setAnimationLoading(true);
        getCharacterAnimations(animationLibrary.path).then(animationClips => {
          if (loadIdRef.current !== token) return;
          context.characterClips = animationClips;
          setClips(animationClips.map(({ name, duration }) => ({ name, duration })));
          playCharacterClip(context, characterAnimationRef.current,
            characterAnimationRef.current === characterAnimation ? resume : 0);
          setAnimationLoading(false);
        }).catch(animationError => {
          if (loadIdRef.current !== token) return;
          setError(`动作库加载失败：${animationError.message}`);
          setAnimationLoading(false);
        });
      }
    }).catch(error => {
      if (!staged.parent) disposeRoot(staged);
      if (loadIdRef.current !== token) return;
      setLoading(false);
      setError('模型装配失败 · ' + error.message);
    });
    return () => { loadIdRef.current++; };
  }, [loadKey, modelVisible, animationLibrary?.path, customMotion, materialMaps, retry]);

  // 比较两种效果时保留动作时间、暂停、镜头和当前道具。
  useEffect(() => {
    const context = contextRef.current;
    setSurfaceStatus('');
    if (!context || !gameView || !entries) return;
    const high = level === 'high';
    const preview = showGameMaterials(entries, high, context.anisotropy);
    context.preview = preview;
    setSurfaceStatus('loading');
    preview.ready.then(applied => {
      if (applied && context.preview === preview) {
        context.lighting.game(true, high);
        setSurfaceStatus('');
      }
    }).catch(() => {
      if (context.preview === preview) setSurfaceStatus('failed');
    });
    return () => {
      preview.dispose();
      context.preview = null;
      context.lighting.game(false);
    };
  }, [entries, level, gameView]);

  useEffect(() => {
    const context = contextRef.current;
    setGroundFailed(false);
    if (!context || !surface) return;
    const preview = showGround(context.floor, surface, level === 'high', boots);
    let active = true;
    preview.ready.catch(() => { if (active) setGroundFailed(true); });
    return () => { active = false; preview.dispose(); };
  }, [surface, level, boots]);

  useEffect(() => {
    gridPreferenceRef.current = showGrid;
    const context = contextRef.current;
    if (context) context.grid.visible = showGrid && modelVisible;
  }, [showGrid, modelVisible]);
  useEffect(() => {
    characterAnimationRef.current = characterAnimation;
    const context = contextRef.current;
    if (!context) return;
    setFinishLabel('');
    if (mode === 'character') {
      context.clipKey = cameraKey + '.' + characterAnimation;
      if (context.characterClips) playCharacterClip(context, characterAnimation);
    } else if (context.mixers.length) seekTime(context, 0);
  }, [characterAnimation, mode, playback.replayId]);
  useEffect(() => { motionRef.current = motion; }, [motion]);
  useEffect(() => {
    const context = contextRef.current;
    const player = context?.motionPlayer;
    if (!customMotion || !player) return;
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
    const player = contextRef.current?.motionPlayer;
    const variant = motion.variant;
    setPropError('');
    if (!customMotion || !player || loading) return;
    if (player.hasProp(variant.path)) {
      player.setVariant(variant);
      return;
    }
    let active = true;
    setPropLoading(true);
    loadModel(variant.path, materialMaps).then(({ object }) => {
      if (!active || player !== contextRef.current?.motionPlayer) {
        disposeRoot(object);
        return;
      }
      decorateMeshes(object, contextRef.current.anisotropy);
      player.mount(variant.path, staff ? object : fitAxe(object, variant, motion.rig.scale));
      player.setVariant(variant);
    }).catch(() => {
      if (active) setPropError('道具加载失败，保留之前的道具。');
    }).finally(() => {
      if (active) setPropLoading(false);
    });
    return () => { active = false; setPropLoading(false); };
  }, [customMotion, staff, motion.variant, motion.rig, loading, loadKey, materialMaps]);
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
    setAnimationLoading(true);
    getCharacterAnimations(animationLibrary.path)
      .then(clips => active && loadOpponent(modelUrl(opponentPath), clips))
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
          setAnimationLoading(false);
        }
      });
    return () => {
      active = false;
      context.waitingForOpponent = false;
      setAnimationLoading(false);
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
        : gait && pace ? creatureRate(gait, clip.name === 'Walk', clip.duration, 1, pace) : 1;
      context.playbackSpeed = animationSpeed * rate;
      context.hop = pace && gait?.bounce ? gait : null;
      context.lighting.shadow.needsUpdate = true;
    }
  }, [animationPaused, animationSpeed, mode, gameView, character?.id, characterAnimation, playback.loop, gait, pace, clip]);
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
    if (value === 'auto') setAutoLevel(deviceQuality());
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
    save('clip.' + previewPath, index);
    setActiveClip(index);
    playback.setPaused(false);
  }
  // 混合器在渲染后的 effect 中切换，播放条必须直接按本次选择取时长。
  const selectedClip = mode === 'character'
    ? clips.find(clip => clip.name === characterAnimation)
    : clips[activeClip];
  const duration = customMotion ? motion.clip.duration
    : selectedClip?.duration || animationLibrary?.durations?.[characterAnimation] || 0;

  return (
    <><div className="stage">
      <div className="stage-glow" />
      <div ref={hostRef} className="stage-canvas" style={{ visibility: modelVisible ? 'visible' : 'hidden' }} />
      {imageVisible && <div className="image-preview"><img src={assetUrl(asset.path)} alt={asset.name} /></div>}
      {!modelVisible && !imageVisible && <div className="empty-preview">
        <div className="empty-preview-icon"><ScanFace size={34} strokeWidth={1.4} /></div>
        <h2>{asset ? displayName(asset.name) : '选择一个素材'}</h2>
        <p>{asset?.previewPath ? '此资源有对应的导出模型，可在资源详情中打开。' : '该格式暂不支持浏览器内预览。'}</p>
      </div>}
      {loading && <div className="stage-loading"><LoaderCircle className="spin" size={18} /> 正在装载模型…</div>}
      {!loading && animationLoading && mode === 'character' && <div className="stage-loading"><LoaderCircle className="spin" size={18} /> 正在载入动作…</div>}
      {!loading && !animationLoading && propLoading && <div className="stage-loading"><LoaderCircle className="spin" size={18} /> 正在载入道具…</div>}
      {!loading && !animationLoading && !propLoading && surfaceStatus === 'loading' &&
        <div className="stage-loading"><LoaderCircle className="spin" size={18} /> 正在加载游戏材质…</div>}
      {!error && !propError && surfaceStatus === 'failed' &&
        <div className="stage-error">游戏材质加载失败，已保留原材质。重新选择游戏效果可重试。</div>}
      {groundFailed && !error && !propError && <div className="stage-error">地表加载失败，已保留展台。</div>}
      {(error || propError) && <div className="stage-error">{error || propError}
        <button onClick={() => setRetry(n => n + 1)}>重试</button></div>}
      {modelVisible && <>
        <div className="stage-hint">拖动旋转 · 滚轮缩放 · 右键平移</div>
        <StageTools context={contextRef} reset={resetView} detail={mode === 'character' ? () => {
          const ctx = contextRef.current;
          const hand = ctx?.root.getObjectByName(selection.leftHand && !customMotion ? 'hand_l' : 'hand_r');
          if (!hand) return;
          const target = hand.getWorldPosition(new THREE.Vector3());
          const offset = ctx.camera.position.clone().sub(ctx.controls.target).normalize().multiplyScalar(1.55);
          ctx.controls.target.copy(target);
          ctx.camera.position.copy(target).add(offset);
          ctx.controls.update();
          rememberCamera(ctx);
        } : undefined}>
          {gait && <label className="quality-picker">
            <select aria-label="怪物步频" value={pace} onChange={event => setPace(Number(event.target.value))}>
              <option value="0">原始步频</option>
              <option value="2">步频 · 2 米/秒</option>
              <option value="3.5">步频 · 3.5 米/秒</option>
            </select>
          </label>}
          {showStride && <label className="quality-picker stride-picker">
            <select aria-label="跑步偏转" value={strideDegrees} onChange={event => setStrideDegrees(Number(event.target.value))}>
              <option value="0">原步向</option>
              <option value="45">左偏 45°</option>
              <option value="-45">右偏 45°</option>
            </select>
          </label>}
          {gameView && groundPreview && <label className="quality-picker ground-picker">
            <select aria-label="预览地表" value={ground} onChange={event => setGround(event.target.value)}>
              <option value="">展台</option>
              <option value="grass">草地</option>
              <option value="forest">林地</option>
              <option value="dirt">泥路</option>
              <option value="wet">湿岸</option>
              <option value="stone">石板</option>
            </select>
          </label>}
          <label className="quality-picker">
            <span>画质</span>
            <select aria-label="画质" value={quality} onChange={event => chooseQuality(event.target.value)}>
              <option value="auto">自动 · {qualityLevels[autoLevel].label}</option>
              {Object.entries(qualityLevels).map(([key, preset]) => <option key={key} value={key}>{preset.label}</option>)}
            </select>
          </label>
          <button aria-pressed={showGrid} onClick={() => setShowGrid(!showGrid)}>展台网格</button>
        </StageTools>
      </>}
    </div>
    {(customMotion || mode === 'character' && animationLibrary || clips.length > 0) &&
      <Timeline playback={mode === 'character' ? playback : { ...playback,
        next: clips.length > 1 ? delta => changeClip((activeClip + delta + clips.length) % clips.length) : null }}
        note={finishLabel || (staff && phase !== playback.label ? phase : '')} disabled={loading || animationLoading || !duration}
        sample={() => sampleTime(contextRef.current)}
        seek={t => { setFinishLabel(''); seekTime(contextRef.current,t); }}
        duration={duration} finished={!!finishLabel}>
        {mode === 'asset' && <select aria-label="模型内置动作" value={activeClip} onChange={e => changeClip(Number(e.target.value))}>
          {clips.map(clip => <option key={clip.index} value={clip.index}>{clip.name}</option>)}
        </select>}
      </Timeline>}
    </>
  );
}
