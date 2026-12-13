import assert from 'node:assert/strict';
import test from 'node:test';
import { BoxGeometry, Color, Group, Mesh, MeshPhongMaterial, MeshStandardMaterial, NoColorSpace, SRGBColorSpace, Texture } from 'three';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { hideCollisionMeshes, preparePropMaterials, textureUrl, upgradePropMaterials, usePackedOcclusion } from '../src/lib/propLoader.js';

test('legacy Windows texture references stay under the model URL', () => {
  const dir = '/asset/Sample%20Pack/OBJ/';
  for (const path of ['C:/Example/Textures/Brown Bag.png', 'D:\\Source\\Textures\\Brown Bag.png']) {
    assert.equal(textureUrl(dir + path, dir), dir + 'Brown%20Bag.png');
  }
  for (const path of [dir + 'maps/Cloth.png', dir + '../Textures/Cloth.png', 'blob:embedded']) {
    assert.equal(textureUrl(path, dir), path);
  }
});

test('Blender flat colors stay linear even when meshes share an OBJ material', () => {
  const data = 'newmtl Leather\nKd 0.110062 0.059954 0.040874\nKs 0.5 0.5 0.5';
  const material = new MTLLoader().parse(data, '').create('Leather');
  const object = new Group();
  object.add(new Mesh(undefined, material), new Mesh(undefined, material));
  preparePropMaterials(object, true, false);
  const expected = new Color(0.110062, 0.059954, 0.040874);
  assert.ok(material.color.toArray().every((v, i) => Math.abs(v - expected.toArray()[i]) < 1e-5));
  assert.ok(material.specular.r > 0 && material.specular.r <= 0.04);
});

test('failed image slots are removed without dropping loaded maps or changing valid tints', () => {
  const loaded = new Texture({ width: 1, height: 1 });
  const textured = new MeshPhongMaterial({ color: 0x997755, map: loaded, normalMap: new Texture() });
  const untextured = new MeshPhongMaterial({ color: 0x209051, map: new Texture() });
  const vertex = new MeshPhongMaterial({ color: 0x10ce37, vertexColors: true });
  const materials = [textured, untextured, vertex];
  const before = materials.map(m => m.color.clone());
  preparePropMaterials(new Mesh(undefined, materials), true, true);
  assert.equal(textured.map, loaded);
  assert.equal(textured.normalMap, null);
  assert.ok(textured.color.equals(before[0]));
  assert.equal(untextured.map, null);
  assert.ok(untextured.color.equals(before[1].convertLinearToSRGB()));
  assert.ok(vertex.color.equals(before[2]));
  const plain = new MeshPhongMaterial({ color: 0x445566 });
  preparePropMaterials(new Mesh(undefined, plain), false, false);
  assert.equal(plain.color.getHex(), 0x445566);
});

test('collision shells cannot occlude painted models but remain visible on their own', () => {
  const root = new Group();
  const model = new Mesh(), unreal = new Mesh(), godot = new Mesh();
  model.name = 'Barrel';
  unreal.name = 'UCX_Barrel_1';
  godot.name = 'Barrel_1-convcolonly';
  root.add(unreal, godot);
  hideCollisionMeshes(root);
  assert.ok(unreal.visible && godot.visible);
  root.add(model);
  hideCollisionMeshes(root);
  assert.ok(model.visible && !unreal.visible && !godot.visible);
});

test('glTF only reuses named linear ORM for occlusion on a matching UV channel', () => {
  const surface = new Texture();
  const material = new MeshStandardMaterial({ roughnessMap: surface, metalnessMap: surface });
  const mesh = new Mesh(new BoxGeometry(), material);
  for (const name of ['', 'T_Body_Roughness.png', 'T_Other_MR', 'T_ORM_preview.png']) {
    surface.name = name;
    usePackedOcclusion(mesh, material);
    assert.equal(material.aoMap, null);
  }
  surface.name = 'T_Knight_ORM';
  surface.channel = 1;
  usePackedOcclusion(mesh, material);
  assert.equal(material.aoMap, null);
  surface.channel = 0;
  surface.colorSpace = SRGBColorSpace;
  usePackedOcclusion(mesh, material);
  assert.equal(material.aoMap, null);
  surface.colorSpace = NoColorSpace;
  usePackedOcclusion(mesh, material);
  assert.equal(material.aoMap, surface);
  assert.equal(material.aoMapIntensity, 0.75);
  const authored = new Texture();
  material.aoMap = authored;
  material.aoMapIntensity = 0.25;
  usePackedOcclusion(mesh, material);
  assert.equal(material.aoMap, authored);
  assert.equal(material.aoMapIntensity, 0.25);
});

function legacySurface() {
  const map = new Texture({ src: 'http://localhost/asset/Pack%20A/FBX/Iron_BaseColor.png' });
  map.repeat.set(2, 3);
  map.offset.set(0.3, 0.25);
  map.colorSpace = SRGBColorSpace;
  return new MeshPhongMaterial({
    map, vertexColors: true, color: 0xcca977, emissive: 0xffffff, emissiveIntensity: 0,
  });
}

test('shared FBX material with zero emission uses one packed texture and retains tint, UVs and normals', async () => {
  const original = legacySurface();
  original.normalMap = new Texture();
  const mesh = new Mesh(new BoxGeometry(), original);
  const other = new Mesh(new BoxGeometry(), [original, original]);
  const group = new Group().add(mesh, other);
  const requested = [];
  const maps = { 'pack a/fbx/iron_basecolor.png': { orm: 'Pack A/Iron_ORM.png', normal: 'Pack A/Iron_Normal.png' } };
  await upgradePropMaterials(group, maps, { async loadAsync(url) { requested.push(url); return new Texture(); } });
  const mat = mesh.material;
  assert.ok(mat.isMeshStandardMaterial);
  assert.ok(other.material.every(m => m === mat));
  assert.equal(mat.map, original.map);
  assert.ok(mat.color.equals(original.color) && mat.vertexColors);
  assert.equal(mat.normalMap, original.normalMap);
  assert.equal(mat.metalness, 1);
  assert.equal(mat.roughnessMap, mat.metalnessMap);
  assert.equal(mat.roughnessMap.colorSpace, NoColorSpace);
  assert.ok(mat.roughnessMap.repeat.equals(mat.map.repeat));
  assert.ok(mat.roughnessMap.offset.equals(mat.map.offset));
  usePackedOcclusion(mesh, mat);
  assert.equal(mat.aoMap, mat.roughnessMap);
  assert.deepEqual(requested, ['/asset/Pack%20A/Iron_ORM.png']);
});

test('roughness-only maps are nonmetallic and unavailable maps retain the working diffuse color', async () => {
  const maps = { 'pack a/fbx/iron_basecolor.png': { roughness: 'Pack A/Iron_Roughness.png', normal: 'Pack A/Iron_Normal.png' } };
  const mesh = new Mesh(new BoxGeometry(), legacySurface());
  const loader = { async loadAsync(path) {
    if (path.includes('Normal')) throw Error('missing');
    return new Texture();
  } };
  await upgradePropMaterials(mesh, maps, loader);
  const material = mesh.material;
  usePackedOcclusion(mesh, material);
  assert.equal(material.metalness, 0);
  assert.equal(material.metalnessMap, null);
  assert.equal(material.aoMap, null);
  assert.equal(material.normalMap, null);
  assert.ok(material.roughnessMap && material.map);
  const fallback = legacySurface();
  mesh.material = fallback;
  await upgradePropMaterials(mesh, maps, { async loadAsync() { throw Error('missing'); } });
  assert.equal(mesh.material, fallback);
  for (const props of [{ transparent: true }, { emissiveIntensity: 1 }, { map: null }]) {
    const skipped = Object.assign(legacySurface(), props);
    mesh.material = skipped;
    await upgradePropMaterials(mesh, maps, loader);
    assert.equal(mesh.material, skipped);
  }
});
