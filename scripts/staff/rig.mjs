import { MathUtils, Matrix4, Object3D, Quaternion } from 'three';
import { V, X, Y, Z, turn, orient, position, rotation, rotateTo, solve, skeleton, gripFingers } from '../rig.mjs';

// The long axis of the staff runs across the curled fingers. Its local socket
// is fixed to the hand, so a game can change the staff without solving IK.
const grasp = orient(-90, 180, 0).multiply(turn(X, 14));
function addSocket(hand, name, offset, q = new Quaternion()) {
  const marker = new Object3D();
  marker.name = name;
  marker.position.copy(offset);
  marker.quaternion.copy(q);
  hand.add(marker);
  return { parent: hand.name, position: offset.toArray(), rotation: q.toArray() };
}

function distributeTwist([, forearm, hand], wrist) {
  const axis = hand.position.clone().normalize();
  const { x, y, z, w } = hand.quaternion;
  const angle = 2 * Math.atan(V(x, y, z).dot(axis) / w);
  forearm.quaternion.multiply(new Quaternion().setFromAxisAngle(axis, angle * 0.55));
  rotateTo(hand, wrist);
}

export function createStaffRig(gltf) {
  const { group, rig } = skeleton(gltf);
  const rest = Object.fromEntries(Object.entries(rig).map(([name, bone]) => [
    name, { position: position(bone), rotation: rotation(bone), local: bone.quaternion.clone() },
  ]));
  const scale = rest.upperarm_l.position.y / 1.455;
  const cm = 0.01 * scale;
  const palm = V(-4.5 * cm, rig.middle_01_r.position.y - 2.6 * cm, 0);
  const sockets = {
    StaffSocket: addSocket(rig.hand_r, 'StaffSocket', palm, grasp.clone().invert()),
    MagicHand_L: addSocket(rig.hand_l, 'MagicHand_L', V(5, 9, 0).multiplyScalar(cm)),
  };
  const sides = ['r','l'].map(id => {
    const get = name => rig[name + '_' + id];
    const sign = id === 'r' ? -1 : 1;
    const foot = position(get('foot'));
    foot.x = sign * 21 * cm;
    foot.z += sign * 15 * cm;
    const leg = ['thigh', 'calf', 'foot'].map(get);
    const arm = ['upperarm', 'lowerarm', 'hand'].map(get);
    return { id, get, sign, arm, leg, foot, footQ: turn(Y,sign * 15).multiply(rotation(leg[2])),
      reach: arm[1].position.length() + arm[2].position.length() - cm * 0.95 };
  });

  // Pivot around the ball through push-off. Solving for the ankle from this
  // point keeps the front of the shoe level while the heel rolls up.
  function runLeg({ get, leg, sign }, [forward,height,pitch,flex]) {
    const toe = get('ball');
    const q = orient(pitch,sign*3,0).multiply(rest[leg[2].name].rotation);
    const ankle = V(sign*7*cm,rest[toe.name].position.y + height*cm,forward*cm)
      .sub(toe.position.clone().applyQuaternion(q));
    solve(leg,ankle,V(sign*0.1,0,1),q);
    rotateTo(toe,orient(pitch-flex,sign*3,0).multiply(rest[toe.name].rotation));
  }

  function pose([x,y,z,pitch,bank,yaw, lx,ly,lz,roll,lift,open, lean,spin,tilt,drop,shift,depth,gaze,tension,steps]) {
    // Keep the heel of the staff outside the thigh as the wrist tips forward.
    const extend = MathUtils.smoothstep(pitch, 5, 42);
    bank -= 17 * extend;
    x -= 8 * extend + 8 * MathUtils.smoothstep(y, 22, 43);
    rig.pelvis.position.copy(rest.pelvis.position).addScaledVector(V(shift,-drop,depth),cm);
    rig.root.worldToLocal(rig.pelvis.position);
    function bend(name, a,b,c) {
      rotateTo(rig[name], orient(a,b,c).multiply(rest[name].rotation));
    }
    bend('pelvis',lean*0.24,steps ? -spin*0.7 : spin*0.36,tilt*0.25);
    bend('spine_01',lean*0.48,spin*0.57,tilt*0.46);
    bend('spine_02',lean*0.78,spin*0.81,tilt*0.78);
    bend('spine_03',lean,spin,tilt);
    bend('neck_01',lean*0.53+gaze*0.45,spin*0.58,tilt*0.67);
    bend('Head',gaze,spin*0.15,tilt*0.32);
    for (const side of sides) {
      const { get, sign, leg, foot, footQ, arm, reach } = side;
      if (steps) runLeg(side,steps[side.id]);
      else {
        solve(leg,foot,V(sign*0.36,0,1),footQ);
        const toe = get('ball');
        toe.quaternion.copy(rest[toe.name].local);
      }
      const right = sign < 0;
      const raise = Math.max(0,(right ? y : ly) + 10);
      const clav = get('clavicle');
      rotateTo(clav,orient(lean,spin,tilt).multiply(turn(Z,sign*0.49*raise))
        .multiply(turn(Y,-sign*(right ? z : lz)*0.46)).multiply(rest[clav.name].rotation));
      const origin = position(arm[0]);
      const offset = (right ? V(x,y,z) : V(lx,ly,lz)).multiplyScalar(cm);
      const pole = (steps ? V(sign*0.36,-0.72,-1.2) : V(sign*0.76,-1,-0.64)).applyQuaternion(turn(Y,spin*0.6));
      const wrist = orient(pitch,0,bank).multiply(turn(Y,yaw)).multiply(grasp);
      if (right) offset.sub(palm.clone().applyQuaternion(wrist));
      // Ease into full extension instead of snapping the elbow straight.
      const margin = Math.max(0,offset.length() - reach + 5*cm);
      if (margin > 0) offset.setLength(reach - 5*cm*Math.exp(-margin/(5*cm)));
      solve(arm,offset.add(origin),pole,wrist);
      if (right) {
        gripFingers({ get, sign, palm, tilt:14 },tension,rest,scale);
      } else {
        // Follow the forearm as the open palm turns up and then outwards.
        const forward = position(arm[2]).sub(position(arm[1])).normalize();
        const across = forward.clone().cross(Y).normalize();
        wrist.setFromRotationMatrix(new Matrix4().makeBasis(across,forward,across.clone().cross(forward)))
          .multiply(turn(Y,roll)).multiply(turn(X,lift));
        rotateTo(arm[2],wrist);
        for (const [i,finger] of ['index','middle','ring','pinky','thumb'].entries()) {
          for (const j of [1,2,3]) {
            const bone = get(finger + '_0' + j);
            const curl = ([31,33,36,39,21][i] - 29*open) * (j === 3 ? 0.6 : 1);
            bone.quaternion.copy(rest[bone.name].local).multiply(turn(X,curl));
            if (j === 1) bone.quaternion.multiply(turn(Z,[-12,-3,5,14,-8][i]*open));
          }
        }
      }
      distributeTwist(arm,wrist);
    }
  }
  return { group, pose, scale, sockets };
}
