import { Bone, Euler, Matrix4, Object3D, Quaternion, Vector3 } from 'three';

const V = (...v) => new Vector3(...v);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const rad = Math.PI / 180;
const turn = (axis, degrees) => new Quaternion().setFromAxisAngle(axis, degrees * rad);
const orient = (pitch, yaw, bank) =>
  new Quaternion().setFromEuler(new Euler(pitch * rad, yaw * rad, bank * rad, 'YXZ'));
const position = bone => bone.getWorldPosition(V());
const rotation = bone => bone.getWorldQuaternion(new Quaternion());
const rotateTo = (bone, q) => bone.quaternion.copy(rotation(bone.parent).invert().multiply(q)).normalize();

// Both limb chains point along local +Y. Their bend plane fixes the roll, including
// near extension where solving the two segments independently would produce flips.
function solve([upper, lower, end], target, pole, endRotation) {
  const origin = position(upper);
  const a = lower.position.length(), b = end.position.length();
  const dir = target.clone().sub(origin);
  const d = Math.min(dir.length(), a + b - 0.0001);
  dir.normalize();
  const along = (d * d + a * a - b * b) / (2 * d);
  const x = pole.clone().cross(dir).normalize();
  const mid = dir.clone().multiplyScalar(along)
    .addScaledVector(dir.clone().cross(x), Math.sqrt(Math.max(0, a * a - along * along)));
  function align(node, next, y) {
    y.normalize();
    const basis = new Matrix4().makeBasis(x, y, x.clone().cross(y));
    const correction = new Quaternion().setFromUnitVectors(next.position.clone().normalize(), Y);
    rotateTo(node, new Quaternion().setFromRotationMatrix(basis).multiply(correction));
  }
  align(upper, lower, mid.clone());
  align(lower, end, dir.multiplyScalar(d).sub(mid));
  rotateTo(end, endRotation);
}

function skeleton({ nodes, skins }) {
  const joints = new Set(skins[0].joints);
  const rig = {};
  function read(index) {
    const n = nodes[index];
    const bone = new Bone();
    bone.name = n.name;
    if (n.translation) bone.position.fromArray(n.translation);
    if (n.rotation) bone.quaternion.fromArray(n.rotation).normalize();
    rig[n.name] = bone;
    for (const child of n.children || []) if (joints.has(child)) bone.add(read(child));
    return bone;
  }
  const group = new Object3D();
  group.name = 'Armature';
  group.add(read(nodes.findIndex(n => n.name === 'root')));
  if (Object.keys(rig).length !== 65) throw new Error('Expected a Universal Base Characters rig');
  return { group, rig };
}

// Author fingers in the hand's local frame so the contact survives avatar changes.
const curls = {
  index: [66, 71, 42], middle: [68, 74, 45], ring: [67, 75, 46], pinky: [62, 78, 48],
};
function gripFingers({ get, sign, palm, tilt }, tension, rest, scale) {
  for (const [name, angles] of Object.entries(curls)) {
    const knuckle = get(name + '_01');
    const offset = (Math.tan(tilt * rad) - 0.25) * knuckle.position.z;
    const curl = Math.atan2(offset, scale * 0.055) / rad;
    angles.forEach((angle, index) => {
      const bone = get(name + '_0' + (index + 1));
      const correction = index === 0 ? -curl : curl * 0.25;
      bone.quaternion.copy(rest[bone.name].local).multiply(turn(X, angle + correction + tension));
    });
  }
  const thumb = get('thumb_01');
  const tip = get('thumb_02').position.clone().normalize().applyQuaternion(rest[thumb.name].local);
  const direction = palm.clone().addScaledVector(Z, 0.036 * scale)
    .addScaledVector(X, sign * 0.036 * scale).sub(thumb.position).normalize();
  thumb.quaternion.setFromUnitVectors(tip, direction).multiply(rest[thumb.name].local);
  for (const bone of [get('thumb_02'), get('thumb_03')]) {
    bone.quaternion.copy(rest[bone.name].local).multiply(turn(X, 32 + tension));
  }
}

export { V, X, Y, Z, rad, turn, orient, position, rotation, rotateTo, solve, skeleton, gripFingers };
