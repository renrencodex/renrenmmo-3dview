import assert from 'node:assert/strict';
import test from 'node:test';
import { NodeIO } from '@gltf-transform/core';
import { EXTTextureWebP } from '@gltf-transform/extensions';
import { fitWolfGuard, partitionWolfGuard, readWolfGuard, wolfGuard } from '../scripts/wolf-guard.mjs';

const io = new NodeIO().registerExtensions([EXTTextureWebP]);
const load = () => io.readBinary(readWolfGuard());
function meshes(doc) {
  return new Map(doc.getRoot().listNodes().filter(n=>n.getMesh()).map(n=>[n.getName(),n.getMesh().listPrimitives()[0]]));
}

test('银狼卫沿身体分区收围，保留眼缝高度、手指、鞋底和甲片蒙皮', async () => {
  const source = meshes(await load()), doc = await load();
  fitWolfGuard(doc);
  const fitted = meshes(doc);
  assert.equal(fitted.size,27);
  assert.equal(doc.getRoot().listAnimations().length,1);
  const spans = new Set(['W01','W02','W03','W05','W13','W15']);
  const fixed = {visor:0, hand:0, sole:0};
  for (const [name,prim] of fitted) {
    const key = name.split(' ')[0], original = source.get(name);
    const before = original.getAttribute('POSITION'), after = prim.getAttribute('POSITION');
    if (spans.has(key)) {
      for (const axis of [0,2]) {
        // T 姿势的肩甲整片向内平移，横向量到身体中线。
        const span = p => key==='W03' && axis===0
          ? Math.max(p.getMax([])[0],-p.getMin([])[0])
          : p.getMax([])[axis] - p.getMin([])[axis];
        const ratio = span(after)/span(before);
        assert.ok(ratio>0.82 && ratio<0.97, name+' '+axis+' '+ratio);
      }
      spans.delete(key);
    }
    const semantics = key==='W09' ? ['TEXCOORD_0'] : ['JOINTS_0','WEIGHTS_0','TEXCOORD_0'];
    for (const sem of semantics) {
      assert.deepEqual(prim.getAttribute(sem).getArray(),original.getAttribute(sem).getArray(),name);
    }
    const normal = prim.getAttribute('NORMAL');
    const p = [], q = [], n = [];
    for (let i=0; i<before.getCount(); i++) {
      const [x,y,z] = before.getElement(i,p);
      after.getElement(i,q);
      if (key==='W01' && z>.08 && y>1.63 && y<1.69) {
        assert.equal(q[1],y);
        fixed.visor++;
      }
      if ((key==='03' || key==='W14') && Math.abs(x)>=.705) {
        assert.deepEqual(p,q);
        fixed.hand++;
      }
      if ((key==='05' || key==='W12') && y<=.045) {
        assert.deepEqual(p,q);
        fixed.sole++;
      }
      assert.ok(Math.abs(Math.hypot(...normal.getElement(i,n))-1)<1e-5,name);
    }
  }
  assert.equal(spans.size,0);
  for (const count of Object.values(fixed)) assert.ok(count>0);
});

test('银狼卫披风下摆跟随背部，领口保持原绑定，权重之和为一',async () => {
  const doc = await load();
  const mantle = doc.getRoot().listNodes().find(n=>n.getName().startsWith('W09 '));
  const prim = mantle.getMesh().listPrimitives()[0];
  const position = prim.getAttribute('POSITION'), weights = prim.getAttribute('WEIGHTS_0');
  const joints = prim.getAttribute('JOINTS_0'), bones = mantle.getSkin().listJoints();
  const old = weights.getArray().slice(), ids = joints.getArray().slice();
  fitWolfGuard(doc);
  const targets = prim.listTargets();
  assert.equal(targets.length,4);
  assert.ok(targets[0].getAttribute('POSITION').getMin([])[2]<-.35);
  let hem = 0;
  for (let i=0; i<position.getCount(); i++) {
    const y = position.getElement(i,[])[1], w = weights.getElement(i,[]), j = joints.getElement(i,[]);
    assert.ok(w.every(v=>v>=0 && v<=1) && Math.abs(w.reduce((a,b)=>a+b,0)-1)<1e-6);
    if (y>=1.18) {
      assert.deepEqual(w,Array.from(old.subarray(4*i,4*i+4)));
      assert.deepEqual(j,Array.from(ids.subarray(4*i,4*i+4)));
    }
    if (y>=1.455) {
      for (const target of targets) assert.deepEqual(target.getAttribute('POSITION').getElement(i,[]),[0,0,0]);
    }
    if (y<.72) {
      const follow = w[j.findIndex(id=>bones[id].getName()==='spine_02')];
      assert.ok(follow>.5 && follow<1);
      hem++;
    }
  }
  assert.ok(hem>0);
});

test('银狼卫单件、整套和游戏分组的顶点一致，均只贴合一次', async () => {
  const full = await load(), game = await load();
  fitWolfGuard(full);
  const expected = meshes(full), groups = partitionWolfGuard(game);
  assert.deepEqual(Object.keys(groups),Object.keys(wolfGuard));
  assert.equal(meshes(game).size,expected.size);
  for (const [slot,group] of Object.entries(groups)) {
    const doc = await load();
    partitionWolfGuard(doc,slot);
    const single = meshes(doc);
    assert.equal(single.size,group.listChildren().length);
    for (const node of group.listChildren()) {
      const name = node.getName();
      const xyz = expected.get(name).getAttribute('POSITION').getArray();
      assert.deepEqual(node.getMesh().listPrimitives()[0].getAttribute('POSITION').getArray(),xyz,name);
      assert.deepEqual(single.get(name).getAttribute('POSITION').getArray(),xyz,name);
    }
  }
});
