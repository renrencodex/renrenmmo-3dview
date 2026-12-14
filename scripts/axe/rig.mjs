import { MathUtils, Object3D, Quaternion } from 'three';
import { V, X, Y, Z, rad, turn, orient, position, rotation, rotateTo, solve, skeleton, gripFingers } from '../rig.mjs';

export const gripSpacing = 0.172;

// Treat the palm as part of the forearm for a first estimate of its direction.
// This leaves axial freedom at the contact instead of fixing the wrist to the
// rotation of the prop, which can fold the hand back against the arm.
function wristPose(side, anchor, frame, reference, gripTilt) {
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
  const tilt = gripTilt ?? 14 + 14 * Math.tanh((elevation - 14) / 28);
  side.tilt = tilt;
  return frame.clone().multiply(turn(Y, twist))
    .multiply(orient(-90, 180, 0)).multiply(turn(X, tilt));
}

// 与角色基础动作一样，按两套绑定姿势之间的旋转差转移 UAL 轨道。
// 使用原骨长和按比例缩放的骨盆位移，避免小体型出现悬空或手脚拉长。
export function retarget(clip, rig, rest) {
  const tracks = [];
  for (const channel of clip.listChannels()) {
    const src = channel.getTargetNode();
    const name = src.getName();
    const bone = rig[name];
    const sampler = channel.getSampler();
    const output = sampler.getOutput();
    if (channel.getTargetPath() === 'rotation') {
      const pre = (rest[bone.parent.name]?.rotation.clone() ?? new Quaternion()).invert()
        .multiply(new Quaternion().fromArray(src.getParentNode()?.getWorldRotation() ?? [0, 0, 0, 1]));
      const post = new Quaternion().fromArray(src.getWorldRotation()).invert().multiply(rest[name].rotation);
      tracks.push(frame => bone.quaternion.fromArray(output.getElement(frame, []))
        .premultiply(pre).multiply(post).normalize());
    } else if (channel.getTargetPath() === 'translation' && name === 'pelvis') {
      // 延迟绑定时上一段动作可能停在坐姿，缩放比例只能取初始骨长。
      const ratio = rest[name].length / Math.hypot(...src.getTranslation());
      tracks.push(frame => bone.position.fromArray(output.getElement(frame, [])).multiplyScalar(ratio));
    }
  }
  return frame => { for (const apply of tracks) apply(frame); };
}

export function createRig(gltf, sources) {
  const { group, rig } = skeleton(gltf);
  const socket = new Object3D();
  socket.name = 'AxeSocket';
  group.add(socket);
  const rest = Object.fromEntries(Object.entries(rig).map(([name, bone]) => [
    name, { position: position(bone), rotation: rotation(bone), local: bone.quaternion.clone(), length: bone.position.length() },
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

  function finishArm(s, tension) {
    // Distribute axial twist along the forearm without moving the wrist.
    const [, forearm, hand] = s.arm;
    const axis = hand.position.clone().normalize();
    const { x, y, z, w } = hand.quaternion;
    const twist = new Quaternion().setFromAxisAngle(axis, 2 * Math.atan(V(x, y, z).dot(axis) / w));
    forearm.quaternion.multiply(new Quaternion().slerp(twist, 0.58));
    rotateTo(hand, s.wristQ);
    gripFingers(s, tension, rest, scale);
  }

  // 根据实际臂长和屈肘角求肩腕距离。先留出腿甲侧面的间隙，再沿弧线摆动，
  // 避免用固定腕高让短臂体型在摆动两端被 IK 拉直。
  function runningWrist([x, swing, bend, pitch]) {
    const a = rest.lowerarm_r.length * 100 / scale;
    const b = rest.hand_r.length * 100 / scale;
    const radius = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(bend * rad) - x * x);
    return [x, -radius * Math.cos(swing * rad), radius * Math.sin(swing * rad), pitch];
  }

  const clips = new Map();
  function carry({ source, frame, wrist: key, guard }) {
    if (!clips.has(source)) clips.set(source, retarget(sources.get(source), rig, rest));
    clips.get(source)(frame);
    if (guard) return twoHand(guard, true);
    const [x, y, z, pitch, sit = 0] = source.startsWith('Jog_') ? runningWrist(key) : key;
    const wrist = position(right.arm[0]).addScaledVector(V(x, y, z), scale / 100);
    // 坐下时逐渐把柄尾转向腿外，抬膝和起身期间也保持间隙。
    const frameQ = orient(pitch, -12 + 14 * sit, 0);
    right.tilt = 22 - 2 * sit;
    right.wristQ = frameQ.clone().multiply(turn(Y, 5 - 31 * sit))
      .multiply(orient(-90, 180, 0)).multiply(turn(X, right.tilt));
    solve(right.arm, wrist, V(-0.38 - 0.62 * sit, -sit, -1), right.wristQ);
    finishArm(right, -1);
    // 挂点仍在原来左掌的位置，只约束右掌，让左臂完整保留原动作。
    socket.quaternion.copy(frameQ);
    socket.position.copy(right.arm[2].localToWorld(right.palm.clone()))
      .addScaledVector(Y.clone().applyQuaternion(frameQ), -spacing);
  }

  function twoHand([cx, cy, cz, pitch, yaw, bank, roll, lean, spin, tilt, drop = 7, shift, depth,
    step = 0, liftFoot = 0, toe = 0, hipSpin = spin,
    backStep = 0, backLift = 0, backToe = 0, rise = 0], running = false) {
    const cm = scale / 100;
    function bend(name, x, y, z) {
      rotateTo(rig[name], orient(x, y, z).multiply(rest[name].rotation));
    }
    // 跑动时保留刚采样的骨盆和双腿，双手沿用与挥击相同的握点约束。
    if (!running) {
      rig.pelvis.position.copy(rest.pelvis.position).addScaledVector(V(shift, rise - drop, depth), cm);
      rig.root.worldToLocal(rig.pelvis.position);
      bend('pelvis', lean * 0.28, hipSpin * 0.46, tilt * 0.3);
    }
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
      if (!running) {
        const travel = lead ? V(0, liftFoot, step) : V(0, backLift, backStep);
        const target = foot.clone().addScaledVector(travel, cm);
        solve(leg, target, V(sign * 0.38, 0, 1), turn(X, lead ? toe : backToe).multiply(footRotation));
      }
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
      // 跑步时维持相同的握柄角度。前臂随步伐转动，手指不用每一步都重新收放。
      const gripTilt = running ? (lead ? 6 : 21) : undefined;
      s.wristQ = wristPose(s, center.clone().add(offset), frame, twist, gripTilt);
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
      finishArm(s, Math.min(3, (drop - 7) / 4));
    }
  }

  const pose = sample => sample.source ? carry(sample) : twoHand(sample);
  return { group, pose, scale, spacing, palms: [right.palm.toArray(), left.palm.toArray()] };
}
