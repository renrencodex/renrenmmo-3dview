import test from 'node:test';
import assert from 'node:assert/strict';
import { bounceOffset, creatureGait, creatureRate } from '../src/lib/creatureGait.ts';

test('同一动作按位移、体型与周期换算，不改变悬浮怪与巨龙', () => {
  for (const model of ['wolf', 'bull', 'demon', 'demonAzure', 'mushroomKing']) {
    const gait = creatureGait(model);
    assert.ok(gait.move > gait.walk && gait.walk > 0);
    for (const walk of [true, false]) {
      const stride = walk ? gait.walk : gait.move;
      assert.equal(creatureRate(gait, walk, 1, 1, 0), 0);
      assert.equal(creatureRate(gait, walk, .5, 1.2, stride * 1.2), .5);
    }
  }
  for (const name of ['ghost', 'skullGhost', 'ancientDragon', 'dragonYoung', 'unknown'])
    assert.equal(creatureGait(name), undefined);
});

test('软泥和小菇触地减缓、腾空前移，首尾相接', () => {
  for (const model of ['slime', 'slimeRose', 'slimeThorn', 'mushroom', 'mushroomBloom']) {
    const gait = creatureGait(model);
    assert.equal(creatureRate(gait, true, .5, 1, 2), creatureRate(gait, false, .5, 1, 2));
    const at = phase => bounceOffset(gait, phase, 1);
    assert.ok(at(.1) < at(0) && at(.6) > at(.5));
    assert.ok(Math.abs(at(0) - at(1)) < 1e-9);
  }
});
