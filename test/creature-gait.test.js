import test from 'node:test';
import assert from 'node:assert/strict';
import { creatureMotionRatio, creatureRate, creatureWalking } from '../src/lib/creatureGait.ts';

test('平滑移动倍率，单帧停包不会定格，追赶位移有上限', () => {
  const paused = creatureMotionRatio(.65, 0, 1 / 60, 3.5);
  assert.ok(paused < .65 && paused > .5);
  assert.equal(creatureMotionRatio(.5, 20, .1, 3.5), .5 + (1 - Math.exp(-1)));
  assert.equal(creatureRate(true, 0), .4);
  assert.equal(creatureRate(false, 1.5), 1.4);
});

test('走跑切换保留原阈值，只有独立走路片段按走路倍率播放', () => {
  assert.equal(creatureWalking(false, .75), false);
  assert.equal(creatureWalking(false, .74), true);
  assert.equal(creatureWalking(true, .84), true);
  assert.equal(creatureWalking(true, .85), false);
  assert.equal(creatureRate(true, .65), 1);
  assert.equal(creatureRate(false, .65), .65);
});
