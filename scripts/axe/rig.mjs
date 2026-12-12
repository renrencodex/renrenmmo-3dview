import { Bone, Euler, MathUtils, Matrix4, Object3D, Quaternion, Vector3 } from 'three';

const V = (...v) => new Vector3(...v);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
const rad = Math.PI / 180;
export const gripSpacing = 0.172;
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

// Treat the palm as part of the forearm for a first estimate of its direction.
// This leaves axial freedom at the contact instead of fixing the wrist to the
// rotation of the prop, which can fold the hand back against the arm.
function wristPose(side, anchor, frame, reference) {
  const { arm, shoulder, palm, pole } = side;
  const dir = anchor.clone().sub(shoulder);
  const d = dir.length();
  dir.normalize();
  const a = arm[1].position.length();
  const b = arm[2].position.length() + palm.y;
  const along = (d * d + a * a - b * b) / (2 * d);
  const normal = pole.clone().addScaledVector(dir, -dir.dot(pole)).normalize();
  const forward = dir.multiplyScalar(d - along)
    .addScaledVector(normal, -Math.sqrt(Math.max(0, a * a - along * along)))
    .applyQuaternion(frame.clone().invert());
  const horizontal = Math.hypot(forward.x, forward.z);
  const elevation = Math.atan2(forward.y, horizontal) / rad;
  const yaw = Math.atan2(forward.x, forward.z) + Math.atan2(palm.x, Math.hypot(horizontal, palm.y));
  const diff = yaw - reference * rad;
  const confidence = horizontal / Math.hypot(horizontal, palm.y);
  const adjust = (side.lead ? 0.74 : 0.5) * Math.sin(diff);
  const twist = reference + confidence * adjust / rad;
  const tilt = 14 + 14 * Math.tanh((elevation - 14) / 28);
  side.tilt = tilt;
  return frame.clone().multiply(turn(Y, twist))
    .multiply(orient(-90, 180, 0)).multiply(turn(X, tilt));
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
  const socket = new Object3D();
  socket.name = 'AxeSocket';
  group.add(socket);
  if (Object.keys(rig).length !== 65) throw new Error('Expected a Universal Base Characters rig');
  return { group, rig, socket };
}

export function createRig(gltf) {
  const { group, rig, socket } = skeleton(gltf);
  const rest = Object.fromEntries(Object.entries(rig).map(([name, bone]) => [
    name, { position: position(bone), rotation: rotation(bone), local: bone.quaternion.clone() },
  ]));
  const scale = rest.upperarm_l.position.y / 1.455;
  const spacing = gripSpacing * scale;
  function makeSide(side) {
    const lead = side === 'r';
    const sign = lead ? -1 : 1;
    const get = name => rig[name + '_' + side];
    const palm = V(sign * 0.045 * scale, get('middle_01').position.y - 0.026 * scale, 0);
    const foot = position(get('foot'));
    foot.x = sign * 0.221 * scale;
    foot.z -= sign * 0.115 * scale;
    const footRotation = turn(Y, sign * 13).multiply(rotation(get('foot')));
    const arm = ['upperarm', 'lowerarm', 'hand'].map(get);
    const leg = ['thigh', 'calf', 'foot'].map(get);
    const reach = arm[1].position.length() + arm[2].position.length() - 0.004;
    return { lead, sign, get, foot, footRotation, arm, leg, palm, reach };
  }
  const left = makeSide('l'), right = makeSide('r');
  // Project the support hand first so the leading hand has the final constraint.
  const sides = [left, right];

  // Author fingers in the hand's local frame so the contact survives avatar changes.
  const curls = {
    index: [66, 71, 42], middle: [68, 74, 45], ring: [67, 75, 46], pinky: [62, 78, 48],
  };
  function fingers({ get, sign, palm, tilt }, tension) {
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

  function pose([cx, cy, cz, pitch, yaw, bank, roll, lean, spin, tilt, drop, shift, depth,
    step = 0, liftFoot = 0, toe = 0, hipSpin = spin,
    backStep = 0, backLift = 0, backToe = 0, rise = 0]) {
    const cm = scale / 100;
    rig.pelvis.position.copy(rest.pelvis.position).addScaledVector(V(shift, rise - drop, depth), cm);
    rig.root.worldToLocal(rig.pelvis.position);
    function bend(name, x, y, z) {
      rotateTo(rig[name], orient(x, y, z).multiply(rest[name].rotation));
    }
    bend('pelvis', lean * 0.28, hipSpin * 0.46, tilt * 0.3);
    bend('spine_01', lean * 0.53, (hipSpin + spin) * 0.31, tilt * 0.55);
    bend('spine_02', lean * 0.8, spin * 0.84, tilt * 0.83);
    bend('spine_03', lean, spin, tilt);
    bend('neck_01', lean * 0.8, spin * 0.57, tilt * 0.7);
    bend('Head', 7 + lean * 0.42 + cy * -0.05, spin * 0.24, tilt * 0.38);

    const frame = orient(pitch, yaw, bank);
    socket.quaternion.copy(frame).multiply(turn(Y, roll));
    const axis = Y.clone().applyQuaternion(frame);
    const center = V(cx, cy, cz).multiplyScalar(cm);
    // Let the shoulders roll forward on the way across the body so the
    // hands stay in front of the chest even as the elbows come back in.
    const reach = MathUtils.smoothstep(pitch, 30, 83);
    const shoulderRoll = 12 + reach * (18 + 7 * MathUtils.smoothstep(yaw, 0, 80));
    for (const s of sides) {
      const { lead, sign, get, arm, leg, foot, footRotation } = s;
      const travel = lead ? V(0, liftFoot, step) : V(0, backLift, backStep);
      const target = foot.clone().addScaledVector(travel, cm);
      solve(leg, target, V(sign * 0.38, 0, 1), turn(X, lead ? toe : backToe).multiply(footRotation));
      const clavicle = get('clavicle');
      const lift = Math.max(0, cy + 15) * 0.32;
      rotateTo(clavicle, orient(lean, spin, tilt).multiply(turn(Z, lift * sign))
        .multiply(turn(Y, -sign * shoulderRoll)).multiply(rest[clavicle.name].rotation));
      s.shoulder = position(arm[0]);
      center.addScaledVector(s.shoulder, 0.5);
      const cross = lead ? 0 : Math.max(0, Math.min(1, -yaw / 65));
      s.pole = V(sign * 0.92, -1 + 0.8 * cross, -0.52 + 1.4 * cross)
        .applyQuaternion(turn(Y, spin * 0.6));
    }
    for (const s of sides) {
      const { lead, palm } = s;
      // Hand local +Z runs across the knuckles, +Y points towards the fingers.
      const arc = Math.max(0, (pitch - 28) / 75);
      const sweep = roll / 100;
      const twist = lead ? 32 + 28 * arc + 26 * sweep : -21 - 73 * arc + Math.max(0, -yaw) * (sweep * 0.57 + 0.46);
      const offset = axis.clone().multiplyScalar((lead ? 1 : -1) * spacing / 2);
      s.wristQ = wristPose(s, center.clone().add(offset), frame, twist);
      s.offset = offset.sub(palm.clone().applyQuaternion(s.wristQ));
    }
    // Project the shared centre into the intersection of both reach spheres.
    // This preserves the two contacts without stretching either arm.
    const width = Math.min(step, 9) * cm;
    // Leave a little bend in the leading elbow as the hands cross the torso.
    const elbowRoom = MathUtils.smoothstep(yaw, 20, 80) * cm;
    for (let i = 0; i < 6; i++) {
      for (const s of sides) {
        const delta = center.clone().add(s.offset).sub(s.shoulder);
        const length = delta.length();
        let excess = length - s.reach + (s.lead ? elbowRoom : 0);
        // Ease into extension during a stride. A hard clamp here makes the
        // elbow snap straight for one sample during the fastest turns.
        if (i === 0 && Math.abs(excess) < width) excess = (excess + width) ** 2 / (4 * width);
        if (excess > 0) center.addScaledVector(delta, -excess / length);
      }
    }
    socket.position.copy(center).addScaledVector(axis, -spacing / 2);
    for (const s of sides) {
      const pole = s.pole.addScaledVector(Y.clone().applyQuaternion(s.wristQ), -0.72);
      solve(s.arm, center.clone().add(s.offset), pole, s.wristQ);
      // Distribute axial twist along the forearm without moving the wrist.
      const [, forearm, hand] = s.arm;
      const axis = hand.position.clone().normalize();
      const { x, y, z, w } = hand.quaternion;
      const twist = new Quaternion().setFromAxisAngle(axis, 2 * Math.atan(V(x, y, z).dot(axis) / w));
      forearm.quaternion.multiply(new Quaternion().slerp(twist, 0.58));
      rotateTo(hand, s.wristQ);
      fingers(s, Math.min(3, (drop - 7) / 4));
    }
  }

  return { group, pose, scale, spacing, palms: [right.palm.toArray(), left.palm.toArray()] };
}
