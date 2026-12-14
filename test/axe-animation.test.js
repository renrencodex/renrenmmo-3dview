import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { getMaterialRoot, readModelJSON } from '../server/material-paths.js';
import { Box3, Group, Quaternion, Ray, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { validateBytes } from 'gltf-validator';
import { createAxePlayer, fitAxe } from '../src/lib/axe.js';
import { StridePose } from '../src/lib/stridePose.ts';
import { readGeometry, section } from '../scripts/axe/props.mjs';

const material = getMaterialRoot();
const directory = new URL('../generated/animations/TwoHandAxe/', import.meta.url);
const library = JSON.parse(fs.readFileSync(new URL('manifest.json', directory)));
const loader = new GLTFLoader();
const models = await Promise.all(library.variants.map(variant => readGeometry(path.join(material, variant.path))));

// Read the original game rigs without downloading textures or creating a WebGL context.
async function readSkeleton(file) {
  const { asset, nodes, skins, scenes, scene } = readModelJSON(path.join(material, file));
  const data = { asset, scenes, scene, nodes: nodes.map(({ mesh, skin, ...node }) => node),
    skins: skins.map(({ joints }) => ({ joints })) };
  return (await loader.parseAsync(JSON.stringify(data), '')).scene;
}

const position = bone => bone.getWorldPosition(new Vector3());
for (const [id, rig] of Object.entries(library.rigs)) {
  test(id + ' plays all axe animations with each prop and synchronized clothing', async () => {
    const bytes = fs.readFileSync(new URL(rig.file, directory));
    const { issues } = await validateBytes(bytes);
    assert.equal(issues.numErrors + issues.numWarnings, 0);
    const { scene, animations, parser } = await loader.parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    assert.deepEqual(animations.map(c => c.name), library.clips.map(c => c.name));
    assert.equal(scene.getObjectsByProperty('isBone', true).length, 65);
    const { gripArc } = scene.getObjectByName('AxeSocket').userData;
    for (const bone of ['upperarm_r', 'lowerarm_r']) {
      const peak = new Quaternion().fromArray(gripArc[bone]);
      assert.ok(Math.abs(peak.length() - 1) < 1e-5 && peak.x > 0, '换手时抬起右臂');
    }
    const gender = id.split('_')[1];
    const base = await readSkeleton('Universal Base Characters[Source]/Base Characters/Exports/Godot - UE/' + id + (id.startsWith('Superhero') ? '_FullBody.glb' : '_OnlyHead.glb'));
    const arms = await readSkeleton('Modular Character Outfits - Fantasy[Source]/Exports/glTF (Godot-Unreal)/Modular Parts/' + gender + '_Knight_Arms.glb');
    if (id.startsWith('Teen')) arms.scale.setScalar(rig.scale);
    const props = new Map(library.variants.map((v, i) => [v.path, fitAxe(models[i].clone(), v, rig.scale)]));
    for (const variant of library.variants) {
      for (const [hand, y] of [['l', 0], ['r', rig.spacing]]) {
        const slice = section(props.get(variant.path), y);
        const delta = slice.getCenter(new Vector3()).distanceTo(new Vector3(0, y, 0));
        assert.ok(delta < 0.004 * rig.scale, variant.label + ' misaligned ' + hand);
        const radius = slice.getSize(new Vector3()).x * 0.5 / rig.scale;
        assert.ok(Math.abs(radius - variant.radii[hand]) < 0.005, variant.label + ' radius ' + hand);
      }
    }
    let finished = 0, nextClip;
    const player = createAxePlayer(base, [arms], props, animations, next => { finished++; nextClip = next; });
    const socket = base.getObjectByName('AxeSocket');
    const hands = ['hand_r', 'hand_l'].map(name => base.getObjectByName(name));
    const knuckles = ['middle_01_r', 'middle_01_l'].map(name => base.getObjectByName(name));
    const gloves = hands.map(hand => arms.getObjectByName(hand.name));
    const feet = ['foot_r', 'foot_l'].map(name => base.getObjectByName(name));
    const legs = ['r', 'l'].map(side => ['thigh', 'calf', 'foot'].map(name => base.getObjectByName(name + '_' + side)));
    const neck = base.getObjectByName('neck_01');
    const pelvis = base.getObjectByName('pelvis');
    const shoulders = ['upperarm_r', 'upperarm_l'].map(name => base.getObjectByName(name));
    const strides = [base, arms].map(root => StridePose.fromModel(root));
    const torso = ['spine_02', 'spine_03'].map(name => base.getObjectByName(name));
    for (const clip of library.clips) {
      const baked = animations.find(c => c.name === clip.name);
      const extras = parser.json.animations.find(c => c.name === clip.name).extras;
      assert.equal(extras.dominantHand, 'right');
      assert.deepEqual(extras.impactFrames, clip.impactFrames || []);
      assert.equal(extras.takeoffFrame, clip.takeoffFrame);
      assert.equal(extras.landingFrame, clip.landingFrame);
      assert.equal(extras.fps, library.fps);
      assert.equal(extras.sampleRate, clip.sampleRate);
      const combat = !!clip.impactFrames;
      const carry = clip.name.startsWith('Axe_1H_');
      const run = clip.source?.startsWith('Jog_');
      const guardRun = run && !carry;
      const stationary = !carry && !run;
      const legCount = guardRun ? 2 : carry ? 1 : 0;
      if (run) assert.ok(clip.groundFrame >= 0 && clip.groundFrame < clip.duration * library.fps);
      const jump = clip.name === 'Axe_2H_JumpChop';
      assert.equal(clip.sampleRate, combat ? 60 : 30);
      assert.ok(Math.abs(baked.duration - clip.duration) < 0.00001);
      for (const track of baked.tracks) {
        assert.equal(track.times.length, Math.round(clip.duration * clip.sampleRate) + 1);
        const sample = track.createInterpolant();
        const first = sample.evaluate(0).slice();
        const last = sample.evaluate(baked.duration);
        if (!clip.next) assert.ok(first.every((x, i) => Math.abs(x - last[i]) < 0.0001), 'seam: ' + track.name);
        else {
          const next = animations.find(c => c.name === clip.next).tracks.find(t => t.name === track.name);
          const entry = next.createInterpolant().evaluate(0);
          if (track.name.startsWith('AxeSocket.')) {
            assert.ok(last.every((x, i) => Math.abs(x - entry[i]) < 0.025), clip.name + ' discontinuous grip');
          }
        }
      }
      for (const variant of library.variants) {
        const before = finished;
        player.play({ clip, loop: clip.loop, variant, library, rig, stump: true, effects: true });
        if (clip.name === 'Axe_1H_Run' || clip.name === 'Axe_2H_Run') {
          const hand = position(hands[0]), grip = position(socket);
          for (const angle of [-Math.PI / 4, Math.PI / 4]) {
            player.applyStride(strides, angle);
            const palm = hands[0].localToWorld(new Vector3(...rig.palms[0]));
            assert.ok(palm.distanceTo(socket.localToWorld(new Vector3(0, rig.spacing, 0))) < .008);
            assert.ok(position(gloves[0]).distanceTo(position(hands[0])) < .001);
            assert.equal(position(hands[0]).distanceTo(hand) > .03, clip.name === 'Axe_1H_Run');
            for (const pose of strides) pose.restore();
            player.restoreStride();
            assert.ok(position(socket).distanceTo(grip) < 1e-6);
            assert.ok(position(hands[0]).distanceTo(hand) < 1e-6);
          }
        }
        assert.equal(player.stump.visible, clip.name === 'Axe_2H_Woodcut');
        const prop = props.get(variant.path);
        const tail = variant.length * variant.origin[1] * rig.scale;
        const shaft = new Ray(new Vector3(0, -tail, 0), new Vector3(0, 1, 0));
        assert.ok(prop.visible && [...props.values()].filter(p => p.visible).length === 1);
        const planted = feet.map(position);
        const toes = feet.map((foot, j) => foot.worldToLocal(planted[j].clone()
          .addScaledVector(new Vector3(0, -0.086, 0.27), rig.scale)));
        const toeContacts = feet.map((foot, j) => foot.localToWorld(toes[j].clone()));
        const startHeight = position(pelvis).y;
        const descent = new Box3();
        const lastRotation = hands.map(hand => hand.quaternion.clone());
        if (stationary) assert.ok(planted[0].z > planted[1].z, 'right foot leads the stance');
        const freeHand = new Box3();
        const wristArc = new Box3();
        const guardMotion = new Box3();
        let frontBend, rearBend;
        const rate = clip.sampleRate * 2;
        const span = new Box3();
        let lift = 0;
        let events = 0;
        let windup = 0, followThrough = 0;
        // Midpoints exercise the actual interpolation used in browser playback.
        for (let frame = 0; frame <= Math.round(clip.duration * rate); frame++) {
          if (frame) player.update(1 / rate);
          const timeline = frame * library.fps / rate;
          // Check the closest point on the shaft, including its extension past
          // the second palm. Both palms can stay attached while the end clips.
          for (const joint of torso) {
            const p = socket.worldToLocal(position(joint));
            const closest = new Vector3(0, Math.max(-tail, Math.min(p.y, rig.spacing)), 0);
            assert.ok(p.distanceTo(closest) > 0.19 * rig.scale, clip.name + ' torso clearance');
          }
          for (let j = 0; j < hands.length; j++) {
            const palm = hands[j].localToWorld(new Vector3(...rig.palms[j]));
            // The right palm is the leading contact, the left stays at the socket.
            const grip = socket.localToWorld(new Vector3(0, hands[j].name === 'hand_r' ? rig.spacing : 0, 0));
            if (carry && j === 1) {
              assert.ok(palm.distanceTo(grip) > 0.32 * rig.scale, clip.name + ' free left arm');
              freeHand.expandByPoint(palm);
            } else assert.ok(palm.distanceTo(grip) < (combat ? 0.004 : 0.008), clip.name + ' detached palm');
            const wrist = position(hands[j]);
            assert.ok(wrist.distanceTo(position(gloves[j])) < 0.001, 'glove drift');
            const forward = position(knuckles[j]).sub(wrist);
            const forearm = wrist.clone().sub(position(hands[j].parent));
            if (carry && run && j === 0) {
              // 排除躯干转动带来的位移，检查肩到腕的摆动和肘关节的实际屈伸。
              const shoulder = position(shoulders[0]);
              const upper = position(hands[0].parent).sub(shoulder);
              const bend = upper.angleTo(forearm) * 180 / Math.PI;
              assert.ok(bend > 20 && bend < 55, clip.name + ' elbow at ' + timeline);
              const offset = wrist.clone().sub(shoulder).divideScalar(rig.scale);
              if (offset.z > wristArc.max.z) frontBend = bend;
              if (offset.z < wristArc.min.z) rearBend = bend;
              wristArc.expandByPoint(offset);
            }
            assert.ok(forearm.angleTo(forward) < 70 * Math.PI / 180, clip.name + ' folded wrist');
            assert.ok(lastRotation[j].angleTo(hands[j].quaternion) < 0.35, clip.name + ' wrist discontinuity');
            lastRotation[j].copy(hands[j].quaternion);
            if (jump) {
              const foot = position(feet[j]).sub(planted[j]).divideScalar(rig.scale);
              assert.ok(foot.y >= -0.002 && Math.abs(foot.x) < 0.002, 'jump foot drift');
              const toe = feet[j].localToWorld(toes[j].clone()).sub(toeContacts[j]);
              if (timeline <= clip.takeoffFrame) assert.ok(toe.length() < 0.002, 'toe sliding at takeoff');
              else if (timeline < clip.landingFrame) assert.ok(foot.y > 0.01 && toe.y > 0, 'both feet must be airborne');
              if (timeline >= clip.landingFrame + j && timeline <= (j ? 35 : 39)) {
                assert.ok(foot.distanceTo(new Vector3(0, 0, j ? 0.12 : 0.39)) < 0.002, 'sliding on landing');
              }
            } else if (stationary && (!combat || feet[j].name === 'foot_l')) {
              assert.ok(position(feet[j]).distanceTo(planted[j]) < 0.002, 'foot sliding');
            }
          }
          const step = position(feet[0]).sub(planted[0]).divideScalar(rig.scale);
          lift = Math.max(lift, step.y);
          if (stationary) assert.ok(step.y >= -0.002 && Math.abs(step.x) < 0.002, 'foot below ground or drifting sideways');
          if (!stationary && frame % 4 === 0) {
            prop.updateWorldMatrix(true, true);
            assert.ok(new Box3().setFromObject(prop, true).min.y > 0, clip.name + ' below ground');
          }
          if (guardRun) {
            const axis = position(neck).sub(position(pelvis));
            const [right, left] = shoulders.map(position);
            guardMotion.expandByPoint(new Vector3(
              Math.atan2(axis.z, axis.y) * 180 / Math.PI,
              (left.z - right.z) / rig.scale,
              (position(socket).y - (right.y + left.y) / 2) / rig.scale,
            ));
          }
          // 包括柄尾。单手时检查右腿，双手跑动时检查两侧抬膝。
          for (let side = 0; side < legCount; side++) {
            const [hip, knee, foot] = legs[side].map(bone => socket.worldToLocal(position(bone)));
            const gap = Math.min(shaft.distanceSqToSegment(hip, knee), shaft.distanceSqToSegment(knee, foot));
            assert.ok(gap > (0.14 * rig.scale) ** 2, clip.name + ' leg clearance at ' + timeline);
          }
          const tip = socket.localToWorld(new Vector3(0, 0.78 * rig.scale, 0));
          span.expandByPoint(tip);
          if (jump) {
            if (timeline === (clip.takeoffFrame + clip.landingFrame) / 2) {
              assert.ok(position(pelvis).y - startHeight > 0.4 * rig.scale, 'pelvis must rise with the jump');
              assert.ok(step.y > 0.7 && position(feet[1]).y - planted[1].y > 0.5 * rig.scale, 'legs tuck in flight');
            }
            if (timeline >= 23 && timeline <= 33) descent.expandByPoint(tip);
            if (timeline >= clip.landingFrame && timeline <= 38) {
              prop.updateWorldMatrix(true, true);
              assert.ok(new Box3().setFromObject(prop, true).min.y >= 0, variant.label + ' went below ground');
            }
          } else if (combat) {
            const turn = (position(shoulders[1]).z - position(shoulders[0]).z) / rig.scale;
            if (timeline < clip.impactFrames[0]) windup = Math.max(windup, turn);
            else followThrough = Math.min(followThrough, turn);
          }
          if (clip.impactFrames?.includes(timeline)) {
            events++;
            if (jump) assert.ok(step.y > 0.08, 'jump event must precede landing');
            else assert.ok(step.z > 0.29 && Math.abs(step.y) < 0.002, 'step planted on impact');
            assert.ok(player.trail.visible && player.trail.geometry.attributes.position.array.every(Number.isFinite));
          }
          if (timeline === clip.contact) {
            base.updateMatrixWorld(true);
            const bottom = new Box3().setFromObject(prop, true).min.y;
            const top = new Box3().setFromObject(player.stump, true).max.y;
            assert.ok(Math.abs(bottom - top) < 0.001, 'stump contact');
          }
        }
        if (!clip.next) feet.forEach((foot, j) => assert.ok(position(foot).distanceTo(planted[j]) < 0.002, 'feet return to start'));
        if (guardRun) {
          const { x: lean, y: turn, z: bounce } = guardMotion.getSize(new Vector3());
          assert.ok(lean > 1 && lean < 7, clip.name + ' torso flex');
          assert.ok(turn > 0.04 && turn < 0.15, clip.name + ' alternating shoulders');
          assert.ok(bounce > 0.02 && bounce < 0.09, clip.name + ' grip buffers each step');
          if (clip.name === 'Axe_2H_Run') assert.ok(guardMotion.min.x > 8 && guardMotion.max.x < 22, 'forward lean');
        }
        if (carry && run) {
          const forward = clip.name === 'Axe_1H_Run';
          assert.ok(wristArc.max.z - wristArc.min.z > (forward ? 0.36 : 0.24), clip.name + ' arm swing');
          assert.ok(frontBend - rearBend > 10, clip.name + ' elbow flexion');
        }
        if (clip.name === 'Axe_1H_Run') {
          assert.ok(freeHand.getSize(new Vector3()).z > 0.45 * rig.scale);
          assert.ok(span.getSize(new Vector3()).z > 0.2 * rig.scale);
        }
        assert.equal(events, clip.impactFrames?.length || 0);
        if (combat) {
          if (jump) {
            const arc = descent.getSize(new Vector3()).divideScalar(rig.scale);
            assert.ok(arc.y > 2.3 && arc.x < 0.2, 'jump must follow a high, vertical arc');
          } else assert.ok(windup > 0.15 && followThrough < -0.15, 'right-handed torso rotation');
          assert.ok(lift > 0.085, 'foot should lift during the step');
          assert.ok(span.getSize(new Vector3()).z / rig.scale > 1.65, 'wide motion arc');
        }
        player.update(0.25);
        assert.equal(finished - before, clip.loop ? 0 : 1);
        if (clip.next) assert.equal(nextClip, clip.next);
      }
    }
  });
}

test('combo preview follows the clip clock through toggles, replay and return to idle', async () => {
  const rig = library.rigs.Regular_Male;
  const bytes = fs.readFileSync(new URL(rig.file, directory));
  const { scene: base, animations } = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  base.getObjectByName('AxeSocket').removeFromParent();
  const variant = library.variants[0];
  const props = new Map([[variant.path, fitAxe(models[0].clone(), variant, rig.scale)]]);
  const clip = library.clips.find(item => item.name === 'Axe_2H_Combo');
  const [firstHit, secondHit] = clip.impactFrames.map(frame => frame / library.fps);
  const settings = { clip, loop: false, variant, library, rig, effects: true, opponent: true };
  let finished = false;
  const player = createAxePlayer(base, [], props, animations, () => { finished = true; });
  player.play(settings);
  const object = new Group();
  let state;
  player.setOpponent({ object, update(time, offset, effects) { state = { time, offset, effects }; } });
  assert.ok(object.visible && !player.trail.visible && !player.stump.visible);
  player.update(firstHit);
  const pose = player.trail.geometry.attributes.position.array.slice();
  assert.deepEqual(state, { time: firstHit, offset: 0, effects: true });
  const other = library.variants.at(-1);
  const fingers = ['index_01_r', 'index_01_l'].map(name => base.getObjectByName(name));
  const before = fingers.map(finger => finger.quaternion.clone());
  const socket = base.getObjectByName('AxeSocket');
  const grip = position(socket);
  player.mount(other.path, fitAxe(models.at(-1).clone(), other, rig.scale));
  player.setVariant(other);
  assert.equal(state.time, firstHit);
  assert.ok(!props.get(variant.path).visible && props.get(other.path).visible);
  assert.ok(position(socket).distanceTo(grip) < 0.00001);
  fingers.forEach((finger, i) => assert.ok(finger.quaternion.angleTo(before[i]) > 0.1));
  player.setVariant(variant);
  fingers.forEach((finger, i) => assert.deepEqual(finger.quaternion.toArray(), before[i].toArray()));
  player.setPreview({ ...settings, opponent: false, effects: false });
  assert.ok(!object.visible && !player.trail.visible);
  player.setPreview(settings);
  assert.ok(object.visible && player.trail.visible);
  assert.equal(state.time, firstHit);
  player.update(secondHit - firstHit);
  assert.ok(Math.abs(state.offset) < 1e-6);
  assert.notDeepEqual(player.trail.geometry.attributes.position.array, pose);
  player.play(settings);
  assert.equal(state.time, 0);
  assert.ok(!player.trail.visible);
  for (let k = 0; k < Math.round(firstHit * clip.sampleRate); k++) player.update(1 / clip.sampleRate);
  assert.deepEqual(player.trail.geometry.attributes.position.array, pose);
  player.update(clip.duration - firstHit + 0.01);
  assert.ok(finished && !player.trail.visible && state.offset === Infinity);
  player.update(0.5);
  player.setVariant(other);
  assert.ok(object.visible && !player.trail.visible && state.offset === Infinity);
  assert.equal(state.time, 0.5);
  player.play({ ...settings, clip: library.clips.find(item => item.name === 'Axe_2H_Woodcut'), stump: true });
  assert.ok(!object.visible && !player.trail.visible && player.stump.visible);
});
