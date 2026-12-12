import assert from 'node:assert/strict';
import test from 'node:test';
import { Color, Group, Mesh, MeshPhongMaterial, Texture } from 'three';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { hideCollisionMeshes, preparePropMaterials, textureUrl } from '../src/lib/propLoader.js';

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
