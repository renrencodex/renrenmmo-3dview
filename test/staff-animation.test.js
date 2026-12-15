import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getMaterialRoot, readModelJSON } from '../server/material-paths.js';
import { Group, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { validateBytes } from 'gltf-validator';
import { createStaffPlayer } from '../src/lib/staff.js';
import { createMagic } from '../src/lib/magic.js';

const directory = new URL('../generated/animations/Staff/', import.meta.url);
const material = getMaterialRoot();
const library = JSON.parse(fs.readFileSync(new URL('manifest.json', directory)));
const loader = new GLTFLoader();
const pos = node => node.getWorldPosition(new Vector3());
const action = name => library.actions.find(a => a.name === name);

async function load(file) {
  const bytes = fs.readFileSync(new URL(file, directory));
  const { issues } = await validateBytes(bytes);
  assert.equal(issues.numErrors + issues.numWarnings, 0, file);
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}

async function skeleton(file) {
  const { asset, nodes, skins, scenes, scene } = readModelJSON(path.join(material, file));
  const data = { asset, scenes, scene, nodes: nodes.map(({ mesh, skin, ...node }) => node),
    skins: skins.map(({ joints }) => ({ joints })) };
  return (await loader.parseAsync(JSON.stringify(data), '')).scene;
}

for (const variant of library.variants) variant.path = variant.file;
const models = await Promise.all(library.variants.map(v => load(v.file)));
const props = () => new Map(library.variants.map((v, i) => [v.path, models[i].scene.clone()]));

test('three standalone staves have a common grip, tip and emissive core', () => {
  assert.deepEqual(library.variants.map(v => v.id), ['crystal', 'wood', 'metal']);
  for (const [i, { scene }] of models.entries()) {
    const grip = scene.getObjectByName('StaffGrip');
    assert.ok(pos(grip).length() < 1e-6);
    assert.ok(pos(scene.getObjectByName('StaffTip')).distanceTo(new Vector3(0, library.variants[i].tip, 0)) < 1e-6);
    assert.ok(grip.children.some(mesh => mesh.material?.name === 'Core' && mesh.material.emissive.g > 0));
    const vertices = grip.children.find(mesh => mesh.material?.name === 'Grip').geometry.attributes.position;
    for (let j = 0; j < vertices.count; j++) {
      const r = Math.hypot(vertices.getX(j), vertices.getZ(j));
      assert.ok(r < 1e-6 || Math.abs(r - 0.022) < 1e-6);
    }
  }
});

function checkTransitions(animations) {
  const clips = new Map(animations.map(a => [a.name, a]));
  for (const { sequence, duration, loop } of library.actions) {
    assert.ok(Math.abs(sequence.reduce((sum, name) => sum + clips.get(name).duration, 0) - duration) < 1e-5);
    // Looping actions close on their own first frame. Casts start and end at idle.
    let previous = clips.get(loop ? sequence.at(-1) : 'Staff_Idle');
    for (const name of loop ? sequence : [...sequence, 'Staff_Idle']) {
      const next = clips.get(name);
      for (const [i, track] of next.tracks.entries()) {
        const from = previous.tracks[i];
        assert.equal(from.name, track.name);
        const a = from.values.slice(-track.getValueSize());
        const b = track.values.slice(0, track.getValueSize());
        const error = a.length === 4
          ? new Quaternion(...a).normalize().angleTo(new Quaternion(...b).normalize())
          : new Vector3(...a).distanceTo(new Vector3(...b));
        assert.ok(error < 1e-5, previous.name + ' to ' + name + ' discontinuity at ' + from.name);
      }
      previous = next;
    }
  }
}

for (const [id, rig] of Object.entries(library.rigs)) {
  test(id + ' keeps clothing and grip aligned across 10 clips × 3 staves, with planted casts and alternating strides', async () => {
    const { scene, animations, parser } = await load(rig.file);
    assert.equal(scene.getObjectsByProperty('isBone', true).length, 65);
    assert.equal(animations.length, 10);
    checkTransitions(animations);
    for (const [name, socket] of Object.entries(rig.sockets)) {
      const marker = scene.getObjectByName(name);
      assert.equal(marker.parent.name, socket.parent);
      assert.ok(marker.position.distanceTo(new Vector3(...socket.position)) < 1e-6);
      assert.ok(marker.quaternion.angleTo(new Quaternion(...socket.rotation)) < 0.001);
    }
    const base = await skeleton('Universal Base Characters[Source]/Base Characters/Exports/Godot - UE/' + id + (id.startsWith('Superhero') ? '_FullBody.glb' : '_OnlyHead.glb'));
    const gender = id.split('_')[1];
    const sleeves = await skeleton('Modular Character Outfits - Fantasy[Source]/Exports/glTF (Godot-Unreal)/Modular Parts/' + gender + '_Wizard_Arms.glb');
    if (id.startsWith('Teen')) sleeves.scale.setScalar(rig.scale);
    const items = props();
    const player = createStaffPlayer(base, [sleeves], items, animations, rig, createMagic({}), () => {});
    const socket = base.getObjectByName('StaffSocket');
    const sides = ['r', 'l'].map(side => ({
      foot: base.getObjectByName('foot_' + side),
      toe: base.getObjectByName('ball_' + side),
      hand: base.getObjectByName('hand_' + side),
      middle: base.getObjectByName('middle_01_' + side),
      glove: sleeves.getObjectByName('hand_' + side),
    }));
    const right = sides[0].hand;
    const knee = base.getObjectByName('calf_r');
    const spine = base.getObjectByName('spine_02');
    const bones = base.getObjectsByProperty('isBone', true);
    for (const [i, phase] of library.clips.entries()) {
      const clip = animations[i];
      assert.equal(clip.name, phase.name);
      assert.ok(Math.abs(clip.duration - phase.frames / library.fps) < 1e-5);
      assert.deepEqual(parser.json.animations[i].extras, {
        fps: 30, sampleRate: 60, dominantHand: 'right', loop: phase.loop, events: phase.events,
      });
      assert.ok(clip.tracks.every(track => track.times.length === phase.frames * 2 + 1));
      const running = phase.name === 'Staff_Run';
      for (const variant of library.variants) {
        player.play({ library, variant, clip: { name:phase.name, sequence:[phase.name] }, loop:false });
        const staff = items.get(variant.path);
        const tip = staff.getObjectByName('StaffTip');
        assert.ok(staff.visible && [...items.values()].filter(item => item.visible).length === 1);
        const planted = sides.map(side => pos(side.foot));
        const contacts = [];
        const rotations = bones.map(bone => bone.quaternion.clone());
        for (let k = 0; k < phase.frames * 2; k++) {
          if (k) player.update(1 / 60);
          const palm = right.localToWorld(new Vector3(...rig.sockets.StaffSocket.position));
          assert.ok(pos(staff).distanceTo(palm) < 1e-5, 'detached grip');
          assert.ok(Math.abs(pos(tip).distanceTo(palm) - variant.tip * rig.scale) < 1e-5);
          assert.ok(socket.localToWorld(new Vector3(0, -0.86 * rig.scale, 0)).y > 0, 'staff below ground');
          for (const [joint, clearance] of [[knee, 0.08], [spine, 0.18]]) {
            const p = socket.worldToLocal(pos(joint)).divideScalar(rig.scale);
            const nearest = new Vector3(0, Math.max(-0.86, Math.min(p.y, 1)), 0);
            assert.ok(p.distanceTo(nearest) > clearance, 'shaft intersects ' + joint.name);
          }
          for (const [j, { hand, middle, foot, toe, glove }] of sides.entries()) {
            assert.ok(pos(hand).distanceTo(pos(glove)) < 0.001, 'glove drift');
            if (!running) assert.ok(pos(foot).distanceTo(planted[j]) < 0.002, 'foot drift');
            else {
              const strideFrame = (k/2 + (j === 0 ? 14 : 0)) % 28;
              const point = pos(toe);
              assert.ok(point.y > 0, 'foot below ground');
              if (strideFrame >= 2 && strideFrame <= 6.5) {
                assert.ok(point.y < 0.025 * rig.scale, 'missing ground contact');
                point.z += k / 60 * 5;
                contacts[j] ??= point;
                assert.ok(point.distanceTo(contacts[j]) < 0.002, 'sliding forefoot');
              }
              if (strideFrame === 16) assert.ok(point.y > 0.25 * rig.scale, 'missing kick');
              if (strideFrame === 10) assert.ok(sides.every(s => pos(s.toe).y > 0.12 * rig.scale), 'missing flight');
            }
            assert.ok(pos(hand).sub(pos(hand.parent)).angleTo(pos(middle).sub(pos(hand))) < 1.17, 'wrist bend');
          }
          bones.forEach((bone, j) => {
            assert.ok(bone.quaternion.angleTo(rotations[j]) < 0.5, 'rotation jump in ' + bone.name);
            rotations[j].copy(bone.quaternion);
          });
        }
      }
    }
  });
}

async function setupPlayer() {
  const rig = library.rigs.Regular_Male;
  const { scene, animations } = await load(rig.file);
  const magic = createMagic({});
  const items = props();
  const state = { finished: 0, phases: [], target: new Group(), magic: magic.object };
  const player = createStaffPlayer(scene, [], items, animations, rig, magic,
    () => state.finished++, label => state.phases.push(label));
  const play = (name, loop = false) => player.play({
    library, clip: action(name), variant: library.variants[0], loop, effects: true, opponent: true,
  });
  play('Staff_Idle');
  player.setOpponent({ object:state.target, update:(_, age) => { state.hitAge = age; } });
  const effect = name => magic.object.getObjectByName(name);
  return { player, play, state, items, effect };
}

test('staff run loops independently, keeps only the tip glow, and returns to idle after one shot', async () => {
  const { player, play, state, items, effect } = await setupPlayer();
  const run = action('Staff_Run');
  assert.deepEqual(run.sequence, ['Staff_Run']);
  assert.equal(run.loop, true);
  assert.equal(run.duration, 28 / 30);
  assert.deepEqual(library.clips.find(c => c.name === run.name).events,
    [{ name:'leftFoot', frame:2 }, { name:'rightFoot', frame:16 }]);
  play('Staff_Channel', true);
  player.update(0.9);
  play(run.name, true);
  const tip = () => pos(items.get(library.variants[0].path).getObjectByName('StaffTip'));
  const start = tip();
  player.sampleGround();
  player.ground(0);
  assert.ok(start.distanceTo(tip()) < 1e-5);
  player.update(14/30);
  const opposite = tip();
  assert.ok(start.distanceTo(opposite) > 0.2);
  player.update(3 * run.duration);
  assert.ok(opposite.distanceTo(tip()) < 1e-5);
  assert.ok(effect('Focus').visible && !state.target.visible);
  assert.ok(!effect('GuidingHand').visible && !effect('Channel').visible);
  player.setVariant(library.variants[1]);
  assert.ok(opposite.distanceTo(pos(items.get(library.variants[1].path).getObjectByName('StaffTip'))) < 0.05);
  assert.equal(state.finished, 0);
  play(run.name);
  assert.ok(start.distanceTo(tip()) < 1e-5);
  player.update(run.duration);
  assert.equal(state.finished, 1);
  assert.equal(state.phases.at(-1), '持杖待机');
});

test('charge and beam can hold, switch staves and finish without skipping the release pose', async () => {
  const { player, play, state, items, effect } = await setupPlayer();
  for (const name of ['Staff_Charge', 'Staff_Channel']) {
    const clip = action(name);
    const held = library.clips.find(c => c.name === clip.hold);
    const finished = state.finished;
    play(name, true);
    player.update(clip.duration + 4.5);
    assert.equal(state.phases.at(-1), held.label);
    assert.equal(state.finished, finished);
    assert.equal(state.target.visible, !!clip.target);
    assert.equal(effect('Channel').visible, !!clip.target);
    const hand = pos(effect('GuidingHand'));
    player.setPreview({ effects:false, opponent:false });
    assert.ok(!state.magic.visible && !state.target.visible);
    player.setVariant(library.variants[1]);
    player.setPreview({ effects:true, opponent:true });
    assert.ok(hand.distanceTo(pos(effect('GuidingHand'))) < 1e-6);
    const wood = items.get(library.variants[1].path);
    assert.ok(wood.visible && pos(wood.getObjectByName('StaffTip')).distanceTo(pos(effect('Focus'))) < 1e-6);
    player.finish();
    player.update(held.duration + 0.41);
    assert.equal(state.finished, finished + 1);
    assert.equal(state.phases.at(-1), '持杖待机');
    assert.equal(state.phases.at(-2), name === 'Staff_Charge' ? '取消蓄力' : '引导收势');
    assert.equal(effect('Channel').visible, false);
    player.update(4);
    assert.equal(state.finished, finished + 1);
  }
  play('Staff_Channel');
  player.update(21 / 30);
  assert.ok(Math.abs(state.hitAge) < 1e-6, 'first pulse');
  player.update(12 / 30);
  assert.ok(Math.abs(state.hitAge) < 1e-6, 'second pulse');
  player.update(48 / 30);
  assert.equal(state.finished, 3);
});

test('a fireball leaves the tip on the release frame, with consistent flight across speeds and swaps', async () => {
  const { player, play, state, effect } = await setupPlayer();
  const ball = effect('Fireball');
  play('Staff_Fireball');
  player.update(17 / 30);
  assert.ok(!ball.visible);
  player.update(1 / 30);
  assert.ok(ball.visible && pos(ball).distanceTo(pos(effect('Focus'))) < 1e-5);
  player.update(4 / 30);
  const middle = pos(ball);
  player.setVariant(library.variants[2]);
  assert.ok(middle.distanceTo(pos(ball)) < 1e-5);
  play('Staff_Fireball');
  player.update(22 / 30);
  assert.ok(middle.distanceTo(pos(ball)) < 1e-5);
  player.update(5 / 30);
  assert.ok(effect('Impact').visible && Math.abs(state.hitAge) < 1e-6);
  player.update(6 / 30);
  assert.ok(!ball.visible && !effect('Impact').visible);
  assert.equal(state.finished, 1);
});

test('area cast opens the ground sigil before the column and resets all effects on replay', async () => {
  const { player, play, state, effect } = await setupPlayer();
  play('Staff_Area', true);
  player.ground(-0.03);
  player.update(42 / 30);
  assert.ok(effect('Sigil').visible && !effect('Impact').visible);
  assert.ok(Math.abs(pos(effect('Sigil')).y + 0.013) < 0.001);
  player.update(6 / 30);
  assert.ok(effect('Column').visible && effect('Impact').visible);
  assert.ok(Math.abs(state.hitAge - 1 / 30) < 1e-6);
  player.update(12 / 30);
  assert.equal(state.finished, 0);
  assert.ok(!effect('Sigil').visible && !effect('Column').visible);
  assert.equal(state.phases.at(-1), '蓄力起手');
});

test('持续引导支持跨段定位、反向定位和恢复循环', async () => {
  const { player, play, state, effect } = await setupPlayer();
  const clip = action('Staff_Channel');
  play(clip.name,true);
  player.seek(clip.duration - .05);
  assert.equal(state.phases.at(-1),'引导收势');
  assert.ok(Math.abs(player.time - (clip.duration - .05)) < 1e-6);
  player.seek(.1);
  assert.ok(Math.abs(player.time - .1) < 1e-6);
  assert.equal(effect('Channel').visible,false);
  player.update(clip.duration * 2);
  assert.equal(state.finished,0);
  assert.equal(effect('Channel').visible,true);
  player.finish();
  player.update(clip.duration);
  assert.equal(state.finished,1);
});
