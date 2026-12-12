import { FileLoader, LoadingManager } from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { assetUrl } from './assets.js';

// Unreal and Godot exports can include solid proxy meshes covering the
// painted surfaces. Standalone collision assets must still be inspectable.
export function hideCollisionMeshes(root) {
  const meshes = root.getObjectsByProperty('isMesh', true);
  const proxies = meshes.filter(mesh => /^UCX_|-(?:conv)?colonly$/i.test(mesh.name));
  if (proxies.length < meshes.length) {
    for (const proxy of proxies) proxy.visible = false;
  }
}

// Some Blender exports contain the original author's Windows path. Keep
// ordinary relative references intact, including references to subfolders.
export function textureUrl(url, directory) {
  if (!url.startsWith(directory)) return url;
  const path = url.slice(directory.length);
  if (!/^[a-z]:[\\/]/i.test(path)) return url;
  return directory + encodeURIComponent(path.split(/[\\/]/).pop());
}

export function preparePropMaterials(object, blender, missingImages) {
  const materials = new Set();
  object.traverse(node => {
    if (Array.isArray(node.material)) node.material.forEach(m => materials.add(m));
    else if (node.material) materials.add(node.material);
  });
  for (const material of materials) {
    if (!material) continue;
    if (missingImages) {
      // Three samples an empty texture as black. Retain the authored diffuse
      // color when an image really is unavailable, even after the pack lookup.
      for (const [key, texture] of Object.entries(material)) {
        if (texture?.isTexture && !texture.image) {
          material[key] = null;
          texture.dispose();
        }
      }
    }
    if (!blender || !material.isMeshPhongMaterial) continue;
    // Flat Blender colors were stored as linear values. Undo the sRGB decode
    // applied by the legacy loaders to those numbers, never to the maps.
    if (!material.map && !material.vertexColors) material.color.convertLinearToSRGB();
    // Blender's default white specular tint can obscure the entire diffuse
    // texture under the preview lights. Keep a modest dielectric highlight.
    const { r, g, b } = material.specular;
    const peak = Math.max(r, g, b);
    if (!material.specularMap && peak > 0.04) material.specular.multiplyScalar(0.04 / peak);
  }
}

export async function loadPropModel(assetPath) {
  const directory = assetUrl(assetPath.slice(0, assetPath.lastIndexOf('/') + 1));
  const url = assetUrl(assetPath);
  const images = new LoadingManager();
  images.setURLModifier(ref => textureUrl(ref, directory));
  let ready, missingImages = false;
  images.onStart = () => { ready = new Promise(resolve => { images.onLoad = resolve; }); };
  images.onError = () => { missingImages = true; };

  let object, blender = false;
  if (/\.fbx$/i.test(assetPath)) {
    const buffer = await new FileLoader().setResponseType('arraybuffer').loadAsync(url);
    blender = new TextDecoder().decode(buffer.slice(0, 1024)).includes('Blender (stable FBX IO)');
    object = new FBXLoader(images).parse(buffer, directory);
  } else {
    const [geometry, source] = await Promise.all([
      new FileLoader().loadAsync(url),
      new FileLoader().loadAsync(url.replace(/\.obj$/i, '.mtl')).catch(() => null),
    ]);
    const loader = new OBJLoader();
    if (source) {
      blender = /^# Blender\b/m.test(source);
      const materials = new MTLLoader(images).parse(source, directory);
      for (const info of Object.values(materials.materialsInfo)) {
        // The OBJ exporter labels normal maps as height maps.
        if (!info.norm && /_normal\.png$/i.test(info.map_bump)) {
          info.norm = info.map_bump;
          delete info.map_bump;
        }
      }
      loader.setMaterials(materials);
    }
    object = loader.parse(geometry);
  }

  // Both parsers return before their dependent images finish decoding.
  await ready;
  preparePropMaterials(object, blender, missingImages);
  return { object, animations: object.animations || [] };
}
