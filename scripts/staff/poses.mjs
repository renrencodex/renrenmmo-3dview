// Positions are shoulder-relative cm. The staff is animated from the right
// palm. The free hand leads the cast, following the Spell_Simple silhouette.
// [grip x/y/z, staff pitch/bank/yaw, left wrist x/y/z, palm roll/lift/openness,
//  torso lean/turn/bank, pelvis drop/shift/depth, gaze, grip tension]
const idle = [-16,-32,29, 6,7,-9, 7,-43,13, 12,0,0.18, 4,-12,0, 7,-2,0, 4,0];
const raised = [-23,9,22, -14,17,3, -17,-4,38, -45,14,0.86, -7,-29,-6, 12,-7,-7, 7,2];
const focus = [-16,2,30, -5,12,5, -11,3,44, -30,17,0.96, -3,-22,-4, 9,-5,-4, 6,2];
const push = [-5,-9,54, 48,5,21, -9,-2,49, 44,28,1, 17,16,4, 16,5,14, 7,3];
const beam = [-8,-14,46, 42,6,16, -9,0,46, 40,29,0.92, 10,9,3, 14,4,9, 6,2];
const gather = [-12,-24,34, 12,14,-4, -4,-26,32, -12,9,0.5, 9,-8,3, 12,2,3, 8,1];

export const fps = 30;
// One left-to-left stride. The free arm drives opposite the leading knee,
// while the right elbow absorbs the staff's inertia through each landing.
const stride = [-13,-19,39, 12,6,-5, 8,-34,-14, 16,0,-0.35, 14,13,-3, 8,1.5,-1, 3,1];
const run = { name:'Staff_Run', label:'持杖奔跑', loop:true, events:[['leftFoot',2],['rightFoot',16]], keys:[
  [0,stride],
  [2, [-14,-18,38, 14,6,-5, 8,-35,-9, 15,1,-0.35, 15,11,-4, 13,2,-1, 4,1]],
  [4, [-15,-17,34, 17,6,-6, 7,-35,3,  14,1,-0.35, 17,6,-4, 16,2,-1, 4,1]],
  [6, [-16,-20,29, 19,7,-7, 6,-32,18, 12,2,-0.35, 16,1,-2, 11,1,-1, 3,1]],
  [9, [-17,-24,21, 19,8,-8, 0,-23,34, 8,3,-0.35, 14,-8,1, 4,-0.5,-1, 2,1]],
  [11,[-17,-25,16, 17,8,-9, -5,-15,39, 6,3,-0.35, 13,-13,3, 3,-1,-1, 2,1]],
  [14,[-16,-24,14, 13,7,-9, -7,-11,40, 5,3,-0.35, 14,-15,3, 8,-1.5,-1, 3,1]],
  [16,[-16,-23,15, 11,7,-9, -6,-12,40, 6,3,-0.35, 15,-13,4, 13,-2,-1, 4,1]],
  [18,[-16,-21,19, 10,6,-8, -3,-16,38, 7,3,-0.35, 17,-8,4, 16,-2,-1, 4,1]],
  [20,[-15,-20,25, 11,6,-7, 3,-25,31, 10,2,-0.35, 16,-3,2, 11,-1,-1, 3,1]],
  [23,[-14,-20,33, 13,6,-6, 7,-34,9, 14,1,-0.35, 14,6,-1, 4,0.5,-1, 2,1]],
  [25,[-13,-20,37, 12,6,-5, 8,-35,-5, 16,0,-0.35, 13,11,-3, 3,1,-1, 2,1]],
  [28,stride],
] };

// One forefoot: forward position and lift in cm, shoe pitch and toe flexion
// in degrees. During stance the ball travels back at 5 m/s (6 m/s at 1.2x)
// even on the shorter rigs. The other foot follows half a stride later.
export function runningStep(scale) {
  const contact = frame => (4.1 - frame) * 500 / (fps * scale);
  const landing = [56,9,-6,0];
  return { loop:true, keys:[
    [0,landing], [1,[48,3,-3,0]], [2,[contact(2),0,0,0]],
    [2.5,[contact(2.5),0,0,0]], [3,[contact(3),0,0,0]],
    [4,[contact(4),0,6,6]], [5,[contact(5),0,18,18]],
    [6,[contact(6),0,36,36]], [6.5,[contact(6.5),0,46,46]],
    [7.5,[-55,5,61,38]], [9,[-69,16,71,14]], [12,[-77,27,79,1]],
    [14,[-71,32,86,0]], [16,[-54,34,86,0]], [18,[-28,31,74,0]],
    [20,[7,24,51,0]], [22,[39,21,23,0]], [24,[60,23,3,0]],
    [26,[68,22,-9,0]], [27,[65,16,-9,0]], [28,landing],
  ] };
}

export const motions = [
  { name:'Staff_Idle', label:'持杖待机', loop:true, keys:[
    [0,idle], [23,[-15,-30,30, 4,6,-8, 8,-42,16, 6,4,0.23, 2,-14,-2, 6,-3,-1, 2,0]],
    [44,[-16,-32,31, 7,8,-12, 7,-43,12, 13,0,0.16, 5,-10,0, 8,0,0, 4,0]],
    [69,[-15,-31,29, 5,9,-10, 8,-43,14, 9,2,0.24, 3,-10,1, 7,1,1, 3,0]],
    [90,idle],
  ] },
  { name:'Staff_Charge_Enter', label:'蓄力起手', events:[['chargeStart',0],['chargeReady',12]], keys:[
    [0,idle], [3,gather],
    [7,[-21,-6,28, 1,22,3, -18,-14,36, -50,10,0.78, 1,-21,-3, 14,-4,-3, 10,2]],
    [10,raised], [12,focus],
  ] },
  { name:'Staff_Charge_Loop', label:'持续蓄力', loop:true, keys:[
    [0,focus], [5,[-15,4,28, -9,11,8, -13,6,42, -44,21,0.73, -5,-25,-5, 8,-6,-5, 4,2]],
    [12,[-17,0,31, -3,13,4, -9,1,45, -23,15,1, -1,-20,-3, 11,-4,-3, 8,3]],
    [18,focus],
  ] },
  { name:'Staff_Charge_Exit', label:'取消蓄力', events:[['chargeEnd',0]], keys:[
    [0,focus], [4,[-20,-11,34, 5,17,-4, -5,-14,35, -16,12,0.7, 2,-18,-2, 10,-3,-2, 9,1]],
    [8,[-16,-27,33, 9,10,-12, 5,-34,23, 7,3,0.36, 6,-9,1, 9,0,1, 6,0]], [12,idle],
  ] },
  { name:'Staff_Fireball_Release', label:'火球释放', events:[['fireballRelease',6],['fireballImpact',15]], keys:[
    [0,focus], [2,raised],
    [4,[-14,4,41, 12,12,12, -12,7,48, 8,27,0.98, 5,-6,0, 11,0,2, 6,3]],
    [6,push],
    [8,[-3,-14,51, 53,5,19, -5,-6,46, 52,24,0.89, 19,20,6, 18,6,15, 9,3]],
    [12,[-10,-15,43, 39,10,11, -4,-10,38, 33,19,0.72, 13,8,4, 13,4,9, 7,2]],
    [16,gather], [21,idle],
  ] },
  { name:'Staff_Channel_Enter', label:'引导起手', events:[['channelStart',6]], keys:[
    [0,focus], [3,raised], [7,push], [9,beam],
  ] },
  { name:'Staff_Channel_Loop', label:'持续引导', loop:true, events:[['channelPulse',0],['channelPulse',12]], keys:[
    [0,beam],
    [6,[-10,-12,44, 40,7,14, -12,4,43, 33,23,0.74, 8,6,2, 12,2,7, 4,2]],
    [12,[-7,-13,49, 44,4,17, -5,1,48, 46,32,1, 12,11,5, 16,5,11, 7,3]],
    [18,[-9,-16,44, 41,8,11, -6,-4,44, 39,24,0.82, 11,7,3, 15,3,8, 8,2]], [24,beam],
  ] },
  { name:'Staff_Channel_Exit', label:'引导收势', events:[['channelStop',0]], keys:[
    [0,beam], [3,[-12,-19,43, 31,12,8, -8,-10,39, 14,16,0.66, 7,5,2, 12,4,7, 9,1]],
    [7,gather], [12,idle],
  ] },
  { name:'Staff_Area_Release', label:'范围魔法释放', events:[['areaCast',12],['areaImpact',17]], keys:[
    [0,focus], [5,raised],
    [9,[-18,32,20, -20,12,6, 11,14,37, -62,7,0.93, -14,-23,-8, 7,-5,-6, 0,2]],
    [12,[-11,45,16, 2,6,13, 28,21,26, -70,10,1, -16,-8,-7, 5,-3,-2, -6,3]],
    [14,[-9,41,23, 8,6,14, 35,16,20, -58,7,0.95, -10,0,-4, 7,0,2, -1,3]],
    [17,[-9,-6,48, 22,9,18, 13,-8,46, 30,17,1, 16,16,6, 21,6,14, 13,3]],
    [19,[-9,-24,42, 16,7,15, 8,-24,40, 44,14,0.86, 24,21,7, 26,8,17, 14,3]],
    [22,[-12,-23,41, 14,9,7, 3,-26,36, 35,11,0.67, 20,15,5, 19,6,12, 11,2]],
    [26,gather], [30,idle],
  ] },
  run,
];

const enter = 'Staff_Charge_Enter', charge = 'Staff_Charge_Loop', channel = 'Staff_Channel_Loop';
export const actions = [
  { name:'Staff_Idle', label:'持杖待机', sequence:['Staff_Idle'], loop:true },
  { name:run.name, label:run.label, sequence:[run.name], loop:true },
  { name:'Staff_Charge', label:'举杖蓄力', sequence:[enter,charge,'Staff_Charge_Exit'], hold:charge },
  { name:'Staff_Fireball', label:'释放火球', sequence:[enter,'Staff_Fireball_Release'], target:true },
  { name:'Staff_Channel', label:'持续引导', sequence:[enter,'Staff_Channel_Enter',channel,channel,'Staff_Channel_Exit'], hold:channel, target:true },
  { name:'Staff_Area', label:'范围魔法', sequence:[enter,charge,'Staff_Area_Release'], target:true },
];
