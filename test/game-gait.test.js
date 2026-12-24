import assert from 'node:assert/strict';
import test from 'node:test';
import { AnimationClip, Object3D, QuaternionKeyframeTrack, Quaternion, Vector3 } from 'three';
import { StridePose } from '../src/lib/stridePose.ts';
import gaits from '../generated/side-steps.json' with { type: 'json' };
import rates from '../src/lib/runGaits.json' with { type: 'json' };
import { characterIds } from '../server/characters.js';
import { gameRunRate, gameSideStep } from '../src/lib/gameGait.js';

test('斜跑绕骨盆上端转动，手部世界姿态与原片段一致，暂停或重复预览不会累积偏转', () => {
  const root = new Object3D();
  assert.equal(StridePose.fromModel(root), null);
  root.rotation.x = -Math.PI / 2;
  const [pelvis, spine, foot, hand] = ['pelvis', 'spine_01', 'foot_l', 'hand_r'].map(name => Object.assign(new Object3D(), { name }));
  root.add(pelvis);
  pelvis.add(spine, foot);
  spine.add(hand);
  pelvis.position.set(.1, .1, .94);
  pelvis.rotation.set(.02, .05, -.2);
  spine.position.set(.05, .04, .11);
  hand.position.set(-.2, .05, .3);
  foot.position.set(.12, .14, -.94);
  const pose = StridePose.fromModel(root);
  const position = object => object.getWorldPosition(new Vector3());
  const pivot = position(spine), start = position(foot);
  hand.updateWorldMatrix(true, false);
  const original = hand.matrixWorld.clone();
  for (const angle of [Math.PI / 4, Math.PI / 4, -Math.PI / 4, 0]) {
    pose.apply(angle);
    hand.updateWorldMatrix(true, false);
    assert.ok(hand.matrixWorld.elements.every((v, i) => Math.abs(v - original.elements[i]) < 1e-8));
    const expected = start.clone().sub(pivot).applyAxisAngle(new Vector3(0, 1, 0), angle).add(pivot);
    assert.ok(position(foot).distanceTo(expected) < 1e-8);
  }
  pose.apply(.6);
  pose.restore();
  assert.ok(position(foot).distanceTo(start) < 1e-8);
});

test('游戏步态覆盖六种体型，原始动作和非跑步片段仍按原速播放', () => {
  assert.deepEqual(gaits.rates, rates);
  assert.deepEqual(Object.keys(gaits.rigs), characterIds);
  assert.equal(gameRunRate(undefined, 'Jog_Left_Loop'), 1);
  for (const body of characterIds) {
    const rate = name => gameRunRate(body, name);
    for (const kind of ['Axe','Blade','Hammer']) {
      assert.equal(rate(kind + '_1H_Run'), rate('Jog_Fwd_Loop'));
      assert.equal(rate(kind + '_1H_RunBack'), rate('Jog_Bwd_Loop'));
    }
    assert.equal(rate('Axe_2H_RunLeanR'), rate('Jog_Fwd_LeanR_Loop'));
    assert.equal(rate('Axe_2H_RunBack'), rate('Jog_Bwd_Loop'));
    assert.ok(rate('Staff_Run') > 1);
    assert.equal(rate('Axe_2H_Swing'), 1);
    assert.equal(rate('Staff_Burst'), 1);
    assert.equal(rate('Idle_Loop'), 1);
  }
});

test('左右横移的六条腿部轨道首尾衔接，预览切换不修改原动作或持物手型', () => {
  for (const body of characterIds) for (const side of ['Left', 'Right']) {
    const base = 'Jog_' + side + '_Loop';
    const bones = ['thigh_l','thigh_r','calf_l','calf_r','foot_l','foot_r','hand_r'];
    const source = bones.map(b => new QuaternionKeyframeTrack(b + '.quaternion', [0], [0, 0, 0, 1]));
    for (const name of [base, 'Axe_1H_Run' + side, 'Blade_1H_Run' + side, 'Hammer_1H_Run' + side, 'Axe_2H_Run' + side]) {
      const clip = new AnimationClip(name, 28 / 30, source);
      assert.equal(gameSideStep(clip, undefined), clip);
      assert.equal(gameRunRate(body, name), gameRunRate(body, base));
      const result = gameSideStep(clip, body);
      assert.equal(result.tracks[6], source[6]);
      for (const track of result.tracks.slice(0, 6)) {
        assert.equal(track.times.length, 29);
        const at = i => new Quaternion().fromArray(track.values, i * 4).normalize();
        assert.ok(at(0).angleTo(at(28)) < .001);
        for (let i = 1; i <= 28; i++) assert.ok(at(i-1).angleTo(at(i)) < .85);
      }
      assert.ok(source.every(t => t.times.length === 1));
    }
  }
});
