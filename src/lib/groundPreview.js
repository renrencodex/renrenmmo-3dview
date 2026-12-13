import * as THREE from 'three';
import { assetUrl } from './assets.js';
import { groundShader, sole } from './groundSurface.js';

// 只认本次已挂上角色的鞋。完整套装缺件时会回退到全身模型，选项里仍保留原鞋子。
export function mountedShoes(staged, paths, valid, slots) {
  const shoes = slots?.Feet && valid[paths.indexOf(slots.Feet)]?.object;
  return shoes?.parent === staged ? shoes : null;
}

// 四通道与游戏地形遮罩一致。查看器原地播放动画，用固定深浅的样本比较左右脚和鞋底。
const samples = {
  grass: [[0,0,0], [.91,.95,.88]],
  forest: [[0,0,0], [.68,.83,.79]],
  dirt: [[1,0,0], [.92,.92,.82]],
  wet: [[1,0,.79], [.83,.85,.68]],
  stone: [[0,1,0], [.95,.91,.75]],
};

function previewMaterial(name, maps, high) {
  const [blend, region] = samples[name];
  const material = new THREE.MeshStandardMaterial();
  material.customProgramCacheKey = () => 'ground-preview';
  material.onBeforeCompile = shader => {
    for (const key of ['Grass', 'Dirt', 'Stone', 'Field', 'Slabs'])
      shader.uniforms['u' + key] = { value: maps[key.toLowerCase()] };
    shader.uniforms.uGroundQuality = { value: high ? 2 : 0 };
    shader.uniforms.uSampleBlend = { value: new THREE.Vector4(...blend, 0) };
    shader.uniforms.uSampleRegion = { value: new THREE.Vector4(...region, .49) };
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vGround;
      uniform vec4 uSampleBlend, uSampleRegion;
      ${groundShader.uniforms}`)
      .replace('#include <map_fragment>', `
        vec2 metres = vGround;
        vec4 region = uSampleRegion, blend = uSampleBlend;
        ${groundShader.surface}`)
      .replace('#include <roughnessmap_fragment>', groundShader.roughness)
      .replace('#include <normal_fragment_maps>', groundShader.normal);
  };
  return material;
}

function samplePrints(name, boots, atlas) {
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(sole.width, sole.length).rotateX(-Math.PI/2),
    new THREE.ShaderMaterial({
      uniforms: { uSoles: { value: atlas } }, vertexShader: sole.vertex, fragmentShader: sole.fragment,
      transparent: true, premultipliedAlpha: true, blending: THREE.MultiplyBlending, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    }), 4);
  const stamp = new THREE.InstancedBufferAttribute(new Float32Array(mesh.count * 3), 3);
  const strength = (sole[name] ?? sole.grass).opacity;
  for (let i = 0; i < mesh.count; i++) {
    const side = i % 2 ? 1 : -1;
    stamp.setXYZ(i, side, Number(boots), strength * (1 - .18*i));
    mesh.setMatrixAt(i, new THREE.Matrix4().makeRotationY(1.05).setPosition(-.45 - i*.38 + side*.055, .004, .57 - i*.21 - side*.09));
  }
  mesh.geometry.setAttribute('stamp', stamp);
  mesh.renderOrder = -2;
  return mesh;
}

export function showGround(floor, name, high, boots, loader = new THREE.TextureLoader()) {
  const group = new THREE.Group();
  let active = true;
  const maps = {};
  function dispose() {
    if (!active) return;
    active = false;
    group.removeFromParent();
    for (const child of group.children) {
      child.geometry.dispose();
      child.material.dispose();
      if (child.isInstancedMesh) child.dispose();
    }
    for (const t of Object.values(maps)) t.dispose();
  }
  const files = ['grass', 'dirt', 'stone', 'slabs', 'field', 'soles'];
  const ready = Promise.all(files.map(async file => {
    const t = await loader.loadAsync(assetUrl('@preview/' + file + '.webp'));
    if (!active) return t.dispose();
    if (['grass','dirt','stone'].includes(file)) t.colorSpace = THREE.SRGBColorSpace;
    if (file !== 'soles') t.wrapS = t.wrapT = THREE.RepeatWrapping;
    maps[file] = t;
  })).then(() => {
    if (!active) return false;
    const tile = new THREE.Mesh(new THREE.CircleGeometry(2.64, 96).rotateX(-Math.PI/2), previewMaterial(name, maps, high));
    tile.position.y = .001;
    tile.receiveShadow = true;
    group.add(tile);
    if (name !== 'stone') group.add(samplePrints(name, boots, maps.soles));
    floor.add(group);
    return true;
  }).catch(error => { dispose(); throw error; });
  return { ready, dispose };
}
