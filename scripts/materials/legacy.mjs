import fs from 'node:fs';
import path from 'node:path';
import { resolveObjectURL } from 'node:buffer';
import { Loader, LoadingManager, Texture, MeshStandardMaterial } from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { assetUrl } from '../../src/lib/assets.js';
import { preparePropMaterials, upgradePropMaterials, usePackedOcclusion } from '../../src/lib/propLoader.js';

// Node has Blob but no DOM. Keep the source image bytes, even for 4K atlases.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};

function standard(material, mesh) {
  let result = material;
  if (!result.isMeshStandardMaterial) {
    result = new MeshStandardMaterial({roughness:0.78});
    for (const key of ['name','color','map','vertexColors','normalMap','normalScale','side',
      'transparent','opacity','alphaTest','emissive','emissiveIntensity','emissiveMap','aoMap']) {
      if (material[key] != null) result[key] = material[key];
    }
    result.emissive.multiplyScalar(result.emissiveIntensity);
    result.emissiveIntensity = 1;
  }
  if (result.roughnessMap && !result.metalnessMap) result.metalnessMap = result.roughnessMap;
  if (result.normalMap && !mesh.geometry.hasAttribute('tangent')) result.normalScale.y = -Math.abs(result.normalScale.y);
  usePackedOcclusion(mesh, result);
  return result;
}

export async function legacyModel(file, catalog, resolve) {
  const dir = path.posix.dirname(file.path);
  const manager = new LoadingManager();
  const pending = [];
  const loader = new Loader(manager);
  loader.load = url => {
    if (url.startsWith('data:')) return new Texture({uri:url});
    if (url.startsWith('blob:')) {
      const image = {};
      const blob = resolveObjectURL(url);
      pending.push(blob.arrayBuffer().then(data=>{
        image.uri = 'data:'+blob.type+';base64,'+Buffer.from(data).toString('base64');
        URL.revokeObjectURL(url);
      }));
      return new Texture(image);
    }
    const relative = url.startsWith('/asset/') ? decodeURIComponent(url.slice(7))
      : path.posix.join(dir,path.posix.basename(url.replaceAll('\\','/')));
    const ref = resolve(relative,true);
    if (!ref) {
      console.warn('Missing image',file.path,relative);
      return new Texture();
    }
    const texture = new Texture({uri:ref.path, src:'http://localhost'+assetUrl(ref.path)});
    texture.name = ref.name;
    return texture;
  };
  loader.loadAsync = async url => loader.load(url);
  manager.addHandler(/.*/,loader);
  let object, blender;
  const data = fs.readFileSync(file.absolute);
  if (file.extension === '.fbx') {
    blender = data.subarray(0,1024).includes('Blender (stable FBX IO)');
    object = new FBXLoader(manager).parse(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
  } else {
    const obj = new OBJLoader(manager);
    const mtl = resolve(file.path.replace(/\.obj$/i,'.mtl'),true);
    if (mtl) {
      const text = fs.readFileSync(mtl.absolute,'utf8');
      blender = /^# Blender\b/m.test(text);
      const materials = new MTLLoader(manager).parse(text,'');
      for (const info of Object.values(materials.materialsInfo)) {
        if (!info.norm && /_normal\.png$/i.test(info.map_bump)) {
          info.norm = info.map_bump;
          delete info.map_bump;
        }
      }
      obj.setMaterials(materials);
    }
    // OBJLoader mixes loose edges into triangle attributes when they share
    // an object. Give each edge its own line primitive, retaining the faces.
    const text = data.toString('utf8');
    let edge = 0;
    object = obj.parse(text.replace(/^l .+$/gm, line => 'o Edge_' + (++edge) + '\n' + line + '\no Faces_' + edge));
  }
  await Promise.all(pending);
  preparePropMaterials(object,blender,true);
  await upgradePropMaterials(object,catalog.materialMaps,loader);
  const seen = new Set();
  const replacements = new Map();
  for (const mesh of object.getObjectsByProperty('isMesh',true)) {
    // FBX AllSame can include unused materials but no per-face groups.
    if (Array.isArray(mesh.material) && !mesh.geometry.groups.length) mesh.material = mesh.material[0];
    if (!seen.has(mesh.geometry)) {
      seen.add(mesh.geometry);
      for (const [attr, uv] of Object.entries(mesh.geometry.attributes)) {
        if (!/^uv\d*$/.test(attr)) continue;
        for (let i=0; i<uv.count; i++) uv.setY(i,1-uv.getY(i));
      }
    }
    const replace = m => {
      if (!replacements.has(m)) replacements.set(m,standard(m,mesh));
      return replacements.get(m);
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(replace) : replace(mesh.material);
  }
  const exporter = new GLTFExporter().register(writer => {
    const ids = new Map();
    writer.processImage = image => {
      const images = writer.json.images ??= [];
      if (!ids.has(image.uri)) {
        ids.set(image.uri,images.length);
        images.push({uri:image.uri});
      }
      return ids.get(image.uri);
    };
    return {
      afterParse() {
        const json = writer.json;
        // Empty collision markers carry a transform but no drawable primitive.
        const drawable = object.getObjectsByProperty('isMesh',true).filter(m => m.geometry.attributes.position?.count);
        if (json.nodes?.filter(n=>n.mesh != null).length < drawable.length) {
          throw Error('Exporter lost a mesh');
        }
        // FBX joint order need not start with the root. Omit an invalid
        // optional skeleton hint, preserving every joint and inverse bind.
        const parent = new Map();
        json.nodes?.forEach((node,i) => node.children?.forEach(child => parent.set(child,i)));
        for (const skin of json.skins || []) {
          const belowRoot = joint => {
            while (joint != null && joint !== skin.skeleton) joint = parent.get(joint);
            return joint != null;
          };
          if (!skin.joints.every(belowRoot)) delete skin.skeleton;
        }
        for (const material of json.materials || []) {
          if (!material.emissiveFactor) continue;
          const strength = Math.max(...material.emissiveFactor);
          if (strength <= 1) continue;
          material.emissiveFactor = material.emissiveFactor.map(n => n / strength);
          material.extensions ??= {};
          material.extensions.KHR_materials_emissive_strength = {emissiveStrength:strength};
          writer.extensionsUsed.KHR_materials_emissive_strength = true;
        }
      },
    };
  });
  const glb = await exporter.parseAsync(object,{binary:true, onlyVisible:false, animations:object.animations});
  return Buffer.from(glb);
}
