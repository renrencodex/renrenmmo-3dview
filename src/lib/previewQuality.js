import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const qualityLevels = {
  high: { label: '高清', minRatio: 1.5, maxRatio: 2, shadowSize: 2048, anisotropy: 8 },
  smooth: { label: '流畅', minRatio: 1, maxRatio: 1.25, shadowSize: 1024, anisotropy: 4 },
};
const preferenceKey = 'material-atlas.quality';

export function readQuality() {
  try {
    const value = localStorage.getItem(preferenceKey);
    if (Object.hasOwn(qualityLevels, value)) return value;
  } catch { /* Private browsing can disable local storage. */ }
  return 'auto';
}

export function saveQuality(value) {
  try { localStorage.setItem(preferenceKey, value); } catch { /* Keep the in-memory setting. */ }
}

export function deviceQuality() {
  return navigator.userAgentData?.mobile || window.matchMedia('(pointer: coarse) and (max-width: 1024px)').matches
    ? 'smooth' : 'high';
}

// Ignore shader compilation and texture uploads on first display. Two slow
// seconds in a row trigger a single downgrade, without oscillating every frame.
export function createFrameMonitor() {
  let warmup = true, elapsed = 0, frames = 0, slowSeconds = 0;
  return delta => {
    if (delta <= 0) {
      elapsed = frames = slowSeconds = 0;
      return false;
    }
    elapsed += delta;
    frames++;
    if (elapsed < 1) return false;
    slowSeconds = !warmup && frames / elapsed < 30 ? slowSeconds + 1 : 0;
    warmup = false;
    elapsed = frames = 0;
    return slowSeconds >= 2;
  };
}

export function createLighting(renderer, scene) {
  const gl = renderer.getContext();
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const software = !!info && /SwiftShader|llvmpipe|softpipe|software renderer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const sky = new THREE.HemisphereLight('#eff6ff', '#a08069', 1.4);
  const key = new THREE.DirectionalLight('#fff0da', 4.1);
  key.position.set(-3.6, 7, 5.5);
  key.castShadow = true;
  const shadow = key.shadow;
  shadow.autoUpdate = false;
  // A fixed volume around the stage includes the full jump and the second
  // character, so moving limbs never cause the texel grid to shift.
  Object.assign(shadow.camera, { left: -3.5, right: 3.5, top: 4.2, bottom: -2.8, near: 1, far: 18 });
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -0.00008;
  shadow.normalBias = 0.005;
  const rim = new THREE.DirectionalLight('#c6e4ff', 2.4);
  rim.position.set(4, 4, -5);
  const fill = new THREE.DirectionalLight('#ffe5cf', 0.52);
  fill.position.set(4, 1, 3);
  scene.add(sky, key, key.target, rim, fill);

  let environment;
  return {
    shadow, software,
    game(enabled, high) {
      // 软件光栅化时保留脚下的接触阴影，避免每帧再绘制大尺寸光照阴影图。
      renderer.shadowMap.enabled = high || !software;
      scene.environment = renderer.shadowMap.enabled && environment ? environment.texture : null;
      sky.intensity = scene.environment ? 1.4 : 2.6;
      key.target.position.y = enabled ? 0.85 : 0;
      key.castShadow = !enabled || high;
      shadow.needsUpdate = true;
    },
    // Build just once, on first successful model load. Keep the transparent
    // canvas background and use the studio only for diffuse/specular light.
    prepare(high) {
      if (environment || (software && !high)) return;
      if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) return;
      const room = new RoomEnvironment();
      const generator = new THREE.PMREMGenerator(renderer);
      try {
        environment = generator.fromScene(room, 0.025);
        scene.environmentIntensity = 0.34;
      } finally {
        generator.dispose();
        room.traverse(node => { if (node.isInstancedMesh) node.dispose(); });
        room.dispose();
      }
    },
    dispose() {
      scene.environment = null;
      environment?.dispose();
      shadow.dispose();
    },
  };
}

export function resizePreview({ renderer, camera, quality, worker }, host) {
  const width = Math.max(1, host.clientWidth);
  const height = Math.max(1, host.clientHeight);
  const ratio = worker ? 1 : THREE.MathUtils.clamp(window.devicePixelRatio || 1, quality.minRatio, quality.maxRatio);
  renderer.setDrawingBufferSize(width, height, ratio);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

export function filterTextures(root, anisotropy) {
  root.traverse(node => {
    if (!node.isMesh) return;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      if (!material?.isMeshStandardMaterial && !material?.isMeshPhongMaterial && !material?.isMeshLambertMaterial) continue;
      for (const texture of Object.values(material)) {
        if (!texture?.isTexture || texture.anisotropy === anisotropy || !texture.generateMipmaps) continue;
        texture.anisotropy = anisotropy;
        texture.needsUpdate = true;
      }
    }
  });
}

export function applyQuality(context, level, host) {
  const quality = qualityLevels[level];
  const { shadow } = context.lighting;
  context.quality = quality;
  context.anisotropy = Math.min(quality.anisotropy, context.renderer.capabilities.getMaxAnisotropy() || 1);
  shadow.mapSize.setScalar(quality.shadowSize);
  shadow.radius = quality.shadowSize / 512;
  shadow.needsUpdate = true;
  resizePreview(context, host);
  filterTextures(context.root, context.anisotropy);
}
