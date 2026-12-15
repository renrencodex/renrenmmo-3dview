import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { NodeIO } from '@gltf-transform/core';
import { BufferAttribute, BufferGeometry, MeshStandardMaterial, SkinnedMesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { getMaterialRoot, readModelJSON, modelPath } from '../server/material-paths.js';
import { characterIds } from '../server/characters.js';
import { coverBody, mountShield } from '../src/lib/characterFit.js';
import { readGeometry } from '../scripts/axe/props.mjs';
import grips from '../generated/shield-grips.json' with {type: 'json'};

const root = getMaterialRoot();
const model = relative => modelPath(path.join(root, relative), fs.existsSync);
const bodyFile = id => model('Universal Base Characters[Source]/Base Characters/Exports/Godot - UE/' + id + '_FullBody.glb');
const loader = new GLTFLoader();
async function skeleton(file) {
  const { asset, nodes, skins, scenes, scene } = readModelJSON(file);
  const data = { asset, scenes, scene, nodes: nodes.map(({mesh, skin, ...node}) => node),
    skins: skins.map(({joints}) => ({joints})) };
  return (await loader.parseAsync(JSON.stringify(data), '')).scene;
}

test('五面原盾的实际握带截面贴合掌心，手指和手套在六种骨架上同步', async () => {
  for (const name of ['Round', 'Round_2', 'Heater', 'Heater_2', 'Celtic_Golden']) {
    const file = 'Medieval Weapons Pack by Quaternius/FBX/Shield_' + name + '.glb';
    const source = await readGeometry(model(file));
    // 从真实几何反查握把两面，避免用代码中的校准常数验证自身。
    const points = new Map();
    source.traverse(mesh => {
      if (!mesh.isMesh) return;
      const positions = mesh.geometry.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        const v = new Vector3().fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
        if (v.x > 28 && v.x < 51 && Math.abs(v.y) < 65 && v.z < 0) points.set(v.toArray().join(), v);
      }
    });
    const back = [...points.values()].sort((a, b) => a.z - b.z)[0];
    const corners = [...points.values()].filter(v => Math.abs(v.y - back.y) < 0.01);
    assert.equal(corners.length, 4, name);
    const center = corners.reduce((a, p) => a.add(p), new Vector3()).divideScalar(4);
    for (const id of characterIds) {
      const character = await skeleton(bodyFile(id));
      const sleeve = await skeleton(model('Modular Character Outfits - Fantasy[Source]/Exports/glTF (Godot-Unreal)/Modular Parts/' +
        id.split('_')[1] + '_Knight_Arms.glb'));
      const shield = source.clone();
      const hold = mountShield(character, shield, file, id, [sleeve]);
      const hand = character.getObjectByName('hand_l');
      const socket = character.getObjectByName('Shield_L');
      assert.equal(socket.parent, hand);
      hand.rotateX(0.31);
      const wrist = hand.quaternion.clone();
      hold();
      hold();
      assert.ok(wrist.equals(hand.quaternion));
      const palm = hand.localToWorld(new Vector3(...grips.characters[id].position));
      assert.ok(shield.localToWorld(center.clone()).distanceTo(palm) < 0.0001, name + ' ' + id);
      assert.equal(Object.keys(grips.characters[id].fingers).length, 15);
      for (const [joint, values] of Object.entries(grips.characters[id].fingers)) {
        const finger = character.getObjectByName(joint);
        assert.ok(finger.quaternion.equals(sleeve.getObjectByName(joint).quaternion));
        assert.ok(finger.quaternion.toArray().every((v,i) => Math.abs(v - values[i]) < 1e-5));
      }
    }
  }
});

test('按真实骨骼分区，完整穿戴保留头颈，单件换装只遮对应部分', async () => {
  const io = new NodeIO();
  for (const id of characterIds) {
    const base = await skeleton(bodyFile(id));
    const doc = await io.read(bodyFile(id));
    const skin = doc.getRoot().listMeshes().flatMap(m => m.listPrimitives())
      .find(p => p.getMaterial()?.getName() === 'MI_' + id);
    const geometry = new BufferGeometry();
    for (const [name, attr, size] of [['position', 'POSITION', 3], ['skinIndex', 'JOINTS_0', 4], ['skinWeight', 'WEIGHTS_0', 4]]) {
      geometry.setAttribute(name, new BufferAttribute(skin.getAttribute(attr).getArray(), size));
    }
    const body = new SkinnedMesh(geometry, new MeshStandardMaterial({ name: 'MI_' + id }));
    body.skeleton = {bones: doc.getRoot().listSkins()[0].listJoints().map(b => base.getObjectByName(b.getName()))};
    base.add(body);
    const all = new BufferAttribute(skin.getIndices().getArray(), 1);
    const slots = ['Body', 'Arms', 'Legs', 'Feet'];
    const count = parts => {
      geometry.setIndex(all);
      const seam = coverBody(base, id, new Set(parts));
      if (parts.length === 1) assert.ok(seam > 0 && seam < geometry.index.count, '分件边缘保留相邻原面');
      else assert.equal(seam,0);
      return geometry.index.count - seam;
    };
    assert.equal(count([]), all.count);
    const hidden = slots.map(slot => all.count - count([slot]));
    assert.ok(hidden.every(n => n > 0));
    const head = count(slots);
    assert.ok(head > 0);
    assert.equal(head + hidden.reduce((sum, n) => sum + n, 0), all.count);
    const neck = base.getObjectByName('neck_01').getWorldPosition(new Vector3());
    assert.ok(geometry.index.array.every(i => geometry.attributes.position.getY(i) > neck.y - 0.1));
  }
});
