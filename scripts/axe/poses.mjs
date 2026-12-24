import { sampleCurve } from '../animation.mjs';
import { orient } from '../rig.mjs';

// Original animation keys in a Y-up space, facing +Z, with +X toward the lead side.
// Hand centre relative to the shoulders (cm), prop pitch/yaw/bank/roll (degrees),
// chest lean/turn/tilt, then pelvis drop/side shift/forward travel (cm).
const rest = [0, -29, 37,  23, -7, -48, 0,   7, -10, -3,   7, -2, 0];
const low = [0, -28, 38,  99, 0, -2, 0,     25, 4, 2,    17, 3, 4];
const lift = [-9, 13, 35, -17, -16, -15, 0, -5, -20, -5,  6, -4, -3];

// Poses shared between the single animation and the opening of the combo.
// The brief, repeated keys are authored holds, also visible outside the viewer.
const gather = [6, -35, 35, 40, 7, -39, -12, 13, 5, 1, 13, -1, -3];
const coil = [39, 21, 9, 33, 131, -19, -66, -14, 71, 16, 11, -9, -15];
const cut = [3, -7, 54, 88, -6, -5, -44, 16, -10, -6, 15, 6, 20];
const cross = [-43, -29, 4, 119, -107, -7, -52, 26, -75, -16, 25, 7, 18];
const sweep = [3, -13, 53, 89, -6, -5, -73, 12, -8, -3, 13, 5, 21];
const finish = [-42, -19, -10, 99, -127, -4, -111, 16, -81, -12, 21, 7, 13];
const opening = [
  [0, rest], [1.5, gather],
  [5.5, [35, 11, 16, 41, 113, -21, -54, -9, 64, 12, 16, -9, -14]],
  [7.5, coil],
  [9, [34, 19, 31, 39, 86, -12, -58, -3, 49, 11, 8, -3, -1]],
  [11, [16, 1, 50, 70, 20, -6, -42, 11, 8, -2, 12, 4, 15]],
  [12, cut], [13, [-2, -10, 52, 93, -15, -5, -46, 19, -20, -9, 17, 7, 22]],
  [15, [-28, -22, 33, 113, -66, -6, -49, 25, -58, -14, 23, 9, 23]],
  [18, cross],
];

export const fps = 30;
// 单手与双手互换时，右臂从腿甲外侧抬起。只在混合中点叠加完整的局部旋转。
export const gripArc = {
  upperarm_r: orient(13, 0, -25).toArray(),
  lowerarm_r: orient(15, 0, 0).toArray(),
};
const gravity = 981 / (fps * fps); // cm per frame squared at the reference scale

// Rotate the ankle about a stationary point on the front of the sole.
// The reference ankle is 8.6 cm above the floor and 27 cm behind the toe.
function toePivot(degrees) {
  const angle = degrees * Math.PI / 180;
  const sin = Math.sin(angle), delta = 1 - Math.cos(angle);
  return [27 * delta + 8.6 * sin, 27 * sin - 8.6 * delta, degrees];
}

// 双手持斧的六个方向都沿用 UAL 的 28 帧步态。每步压肩一次，每两步左右换肩一次。
// 前跑、横移在第 3、17 帧重心最低，后退在第 11、25 帧。握点和斧头依次滞后。
function guardRun(suffix, label, gait, groundFrame, lean, turn, tilt, amplitude) {
  const backward = gait === 'Bwd';
  const keys = Array.from({ length: 29 }, (_, frame) => {
    const phase = (frame - (backward ? 11 : 3)) * Math.PI / 14;
    const load = Math.cos(2 * phase);
    const shoulder = amplitude * Math.cos(phase + 0.85);
    const hands = amplitude * Math.cos(phase + 0.6);
    const weight = amplitude * Math.cos(2 * phase - 0.55);
    // 这里用骨架空间，+X 为角色左侧。抬肘缓冲身体的起落，头部继续面向前方。
    return [frame, [
      turn * 0.22 + 2.2 * hands, -25 + 2.8 * weight, 35 - 1.3 * weight,
      26 + 2.4 * amplitude * Math.cos(2 * phase - 0.95), 7 + turn * 0.5 + 3 * hands, 48 - 2.8 * hands, 0,
      lean + 2.5 * amplitude * load, 10 + turn + 6 * shoulder, tilt + 2.3 * amplitude * Math.sin(phase),
    ]];
  });
  return { name: 'Axe_2H_Run' + suffix, label: '双手持斧' + label, source: 'Jog_' + gait + '_Loop',
    groundFrame, loop: true, keys };
}

// 右腕相对右肩的厘米数、道具俯仰角、坐姿过渡比例。
const relaxed = [-20, -48, 4, 108, 0];
const seated = [-41, -17, 19, 72, 1];
// 右肩到腕的横向距离（厘米）、前后摆角、屈肘角和武器俯仰角（度）。
// 剑尖随回摆下沉。锤头惯性较大，右肘多屈一些，锤头落后手腕约两帧。
function carryRuns(prefix, label, forward, left, right, back) {
  return [
    ['', '跑动', 'Fwd', 2, forward], ['Left', '左移', 'Left', 26, left],
    ['Right', '右移', 'Right', 12, right], ['Back', '后退', 'Bwd', 23, back],
  ].map(([suffix, direction, gait, groundFrame, keys]) => ({
    name: prefix + '_1H_Run' + suffix, label: '单手提' + label + direction,
    source: 'Jog_' + gait + '_Loop', loop: true, groundFrame, keys: [...keys, [28, keys[0][1]]],
  }));
}

export const motions = [
  {
    name: 'Axe_2H_Idle', label: '持斧待机', loop: true,
    keys: [
      [0, rest],
      [24, [1, -28, 37, 21, -7, -49, 0, 5, -9, -2, 6, -1, 0]],
      [48, [1, -29, 38, 24, -6, -50, 0, 7, -8, -3, 7, 0, 0]],
      [70, [-1, -30, 37, 25, -8, -48, 0, 8, -10, -4, 8, -1, 0]],
      [90, rest],
    ],
  },
  {
    name: 'Axe_2H_Chop', label: '双手斜斩', impactFrames: [12],
    step: [4, 11, 20, 28, 32],
    keys: [
      ...opening,
      [21, [-39, -30, 10, 115, -94, -7, -46, 25, -67, -14, 24, 5, 16]],
      [26, [-12, -32, 34, 57, -43, -28, -20, 13, -23, -8, 13, -2, 2]],
      [30, rest],
    ],
  },
  {
    name: 'Axe_2H_Woodcut', label: '连续伐木', loop: true, contact: 24,
    keys: [
      [0, [-5, -16, 37, 36, -9, -24, 0, 9, -13, -4, 10, -3, 0]],
      [10, [-12, 6, 35, 6, -20, -10, 0, 0, -23, -6, 8, -4, -3]],
      [15, lift],
      [17, [-6, 14, 38, -15, -12, -12, 0, 2, -13, -3, 8, -2, 0]],
      [19, [-4, 5, 44, 14, -6, -8, 0, 12, -7, -1, 11, 0, 2]],
      [24, low],
      [26, [1, -26, 37, 94, 1, -3, 0, 28, 7, 2, 18, 4, 4]],
      [29, [1, -28, 37, 97, 1, -4, 0, 26, 7, 3, 17, 4, 4]],
      [35, [0, -28, 36, 86, -2, -9, 0, 22, 3, 3, 15, 3, 3]],
      [42, [-2, -25, 36, 60, -6, -19, 0, 14, -6, 0, 12, -1, 1]],
      [48, [-5, -16, 37, 36, -9, -24, 0, 9, -13, -4, 10, -3, 0]],
    ],
  },
  {
    name: 'Axe_2H_Swing', label: '双手横扫', impactFrames: [17],
    step: [8, 16, 25, 33, 30],
    keys: [
      [0, rest], [4, gather],
      [8, [35, -13, -3, 65, 116, -16, -72, 11, 70, 8, 20, -8, -11]],
      [11, [41, -4, -8, 64, 138, -8, -98, 5, 81, 11, 16, -9, -14]],
      [13, [39, -6, 11, 73, 113, -10, -93, 6, 69, 8, 13, -5, -4]],
      [15, [31, -10, 39, 82, 56, -7, -86, 8, 34, 2, 11, 2, 13]],
      [17, sweep], [18, [-2, -14, 51, 91, -16, -4, -79, 13, -17, -5, 15, 6, 22]],
      [20, [-29, -17, 38, 96, -72, -4, -97, 15, -55, -8, 18, 9, 19]],
      [23, finish],
      [25, [-40, -23, -5, 102, -119, -5, -102, 17, -77, -11, 21, 5, 12]],
      [29, [-23, -30, 27, 80, -55, -14, -49, 14, -35, -7, 15, -1, 3]],
      [35, rest],
    ],
  },
  {
    name: 'Axe_2H_Heavy', label: '蓄力重斩', impactFrames: [26],
    step: [15, 24, 37, 48, 38],
    keys: [
      [0, rest],
      [6, [12, -42, 30, 58, 18, -32, 0, 23, 21, 6, 24, 3, 3]],
      [11, [23, 0, 35, 6, 36, -22, -6, 5, 39, 9, 13, -5, -7]],
      [16, [18, 35, 25, -45, 17, -16, -5, -16, 38, 10, 9, -9, -14]],
      [19, [12, 45, 19, -80, 7, -12, -4, -23, 28, 8, 8, -8, -16]],
      [21, [12, 47, 22, -76, 6, -12, -4, -18, 24, 7, 8, -5, -10]],
      [23, [12, 36, 42, -26, 9, -12, -7, -3, 17, 5, 8, 0, 6]],
      [25, [7, 8, 53, 51, 1, -9, -12, 13, 3, 1, 14, 5, 21]],
      [26, [1, -6, 55, 87, -6, -6, -16, 18, -8, -4, 18, 7, 24]],
      [28, [-1, -10, 51, 94, -10, -6, -18, 23, -13, -6, 21, 8, 26]],
      [31, [-21, -28, 35, 124, -49, -6, -29, 34, -43, -15, 30, 10, 23]],
      [34, [-36, -30, 14, 129, -93, -4, -35, 36, -64, -18, 32, 9, 19]],
      [38, [-30, -32, 17, 120, -75, -7, -33, 30, -54, -16, 27, 6, 15]],
      [45, [-10, -33, 33, 62, -31, -27, -16, 14, -20, -7, 14, -1, 2]],
      [50, rest],
    ],
  },
  {
    name: 'Axe_2H_Combo', label: '战斗双连斩', loop: true, impactFrames: [12, 29],
    step: [4, 11, 38, 48, 32],
    keys: [
      ...opening,
      [21, [-41, -25, -7, 107, -122, -4, -83, 21, -79, -13, 23, 8, 14]],
      [23, finish],
      [25, [-39, -16, 9, 96, -106, -5, -105, 14, -68, -9, 18, 1, 11]],
      [27, [-25, -14, 36, 91, -61, -5, -91, 11, -43, -6, 15, 1, 13]],
      [29, sweep], [30, [8, -11, 52, 86, 5, -6, -75, 10, 1, 0, 12, 5, 21]],
      [32, [31, -4, 37, 71, 58, -8, -84, 4, 37, 4, 10, 4, 15]],
      [36, [39, 13, -4, 49, 123, -15, -82, -6, 76, 13, 13, 1, 6]],
      [38, [38, 12, -8, 51, 133, -16, -86, -5, 79, 14, 15, 1, 4]],
      [44, [22, -20, 29, 42, 36, -31, -24, 9, 32, 6, 16, 2, 2]],
      [50, rest],
    ],
  },
  {
    name: 'Axe_2H_JumpChop', label: '跳起竖劈', impactFrames: [27],
    takeoffFrame: 10, landingFrame: 28,
    keys: [
      [0, rest],
      [3, [6, -36, 36, 42, 11, -38, -6, 17, 16, 4, 18, 1, -3]],
      [5, [12, -39, 33, 56, 24, -32, -9, 28, 29, 8, 29, 3, -6]],
      [8, [16, -9, 42, 19, 22, -18, -6, 12, 31, 6, 20, 2, -2]],
      [10, [14, 19, 38, -16, 12, -14, -4, -1, 28, 4, 5, 0, 2]],
      [14, [10, 42, 23, -57, 7, -9, -4, -13, 25, 6, 5, -1, 7]],
      [19, [8, 47, 17, -89, 4, -7, -3, -21, 22, 8, 5, -1, 14]],
      [21, [6, 48, 19, -86, 3, -6, -2, -18, 18, 6, 5, 0, 17]],
      [23, [5, 46, 29, -59, 2, -6, -2, -10, 12, 4, 7, 1, 20]],
      [25, [4, 30, 49, 9, 1, -4, -2, 4, 6, 1, 9, 2, 23]],
      [27, [1, -5, 55, 91, -2, -3, -3, 19, -5, -3, 10.5, 4, 26]],
      [28, [0, -15, 53, 104, -3, -3, -4, 25, -9, -4, 11, 5, 28]],
      [31, [-2, -31, 40, 131, -6, -5, -6, 40, -17, -6, 32, 8, 31]],
      [33, [-3, -32, 38, 133, -7, -6, -7, 42, -19, -7, 34, 8, 32]],
      [36, [-5, -34, 38, 127, -10, -9, -10, 34, -20, -8, 26, 6, 29]],
      [40, [-9, -30, 38, 93, -20, -16, -13, 19, -23, -6, 16, 1, 15]],
      [45, [-5, -26, 36, 37, -13, -39, -5, 8, -16, -4, 10, -4, 3]],
      [50, rest],
    ],
    // Ankle travel, tuck and pitch for right then left, relative to the
    // airborne body. The rear leg trails, then steps back first on recovery.
    feet: {
      keys: [
        [0,  [0, 0, 0, 0, 0, 0]],
        [8,  [0, 0, 0, 0, 0, 0]],
        // Lift each heel around the front of the sole before leaving the floor.
        [10, [...toePivot(10), ...toePivot(12)]],
        [14, [12, 20, 18, -13, 10, 36]],
        [18, [33, 36, 16, -16, 18, 53]],
        [21, [43, 33, 9, -12, 19, 52]],
        [25, [43, 11, -5, 3, 10, 31]],
        [28, [39, 0, 0, 12, 3, 6.5]],
        [29, [39, 0, 0, 12, 0, 0]],
        [35, [39, 0, 0, 12, 0, 0]],
        [37, [39, 0, 0, 6, 6, 11]],
        [39, [39, 0, 0, 0, 0, 0]],
        [45, [18, 11, 13, 0, 0, 0]],
        [49, [0, 0, 0, 0, 0, 0]],
        [50, [0, 0, 0, 0, 0, 0]],
      ],
    },
  },
  guardRun('', '前跑', 'Fwd', 2, 22, 0, -2, 1),
  guardRun('LeanL', '向左转弯', 'Fwd_LeanL', 2, 22, 5, -10, 1),
  guardRun('LeanR', '向右转弯', 'Fwd_LeanR', 2, 22, -5, 6, 1),
  guardRun('Left', '左移', 'Left', 26, 14, -8, -7, 0.72),
  guardRun('Right', '右移', 'Right', 12, 14, 8, 5, 0.72),
  guardRun('Back', '后退', 'Bwd', 23, 8, 0, -2, 0.78),
  // 单手携行沿用 UAL 的步态。待机和休息使用肩到腕的偏移、道具俯仰角和坐姿比例。
  {
    name: 'Axe_1H_Idle', label: '单手持斧待机', loop: true, source: 'Idle_Loop',
    keys: [[0, relaxed], [38, [-20, -48, 6, 106, 0]], [75, relaxed]],
  },
  // 四段跑动依次为右腕侧向偏移（厘米）、从垂直向下往前摆的角度、屈肘角和道具俯仰角。
  // 前摆时收肘，回摆时放松。斧头的俯仰转折略迟于手腕，保留惯性。
  {
    name: 'Axe_1H_Run', label: '单手持斧跑动', loop: true, source: 'Jog_Fwd_Loop', groundFrame: 2,
    keys: [
      [0, [-20, 38, 47, 72]], [6, [-23, 9, 33, 87]], [12, [-24, -21, 25, 106]],
      [14, [-24, -19, 26, 109]], [20, [-22, 11, 35, 94]], [27, [-20, 39, 46, 73]],
      [28, [-20, 38, 47, 72]],
    ],
  },
  // 横移时肩膀跟着躯干扭转，基于各自的步态烘焙，右手在跨步时让开抬起的膝盖。
  {
    name: 'Axe_1H_RunLeft', label: '单手持斧左移', loop: true, source: 'Jog_Left_Loop', groundFrame: 26,
    keys: [
      [0, [-28, 32, 44, 77]], [6, [-32, 12, 36, 88]], [13, [-28, -14, 27, 103]],
      [15, [-27, -12, 28, 105]], [21, [-26, 13, 37, 92]], [27, [-27, 33, 44, 78]],
      [28, [-28, 32, 44, 77]],
    ],
  },
  {
    name: 'Axe_1H_RunRight', label: '单手持斧右移', loop: true, source: 'Jog_Right_Loop', groundFrame: 12,
    keys: [
      [0, [-24, 28, 43, 78]], [6, [-22, 8, 33, 89]], [13, [-24, -16, 26, 104]],
      [15, [-25, -14, 27, 107]], [20, [-26, 8, 35, 95]], [26, [-25, 30, 43, 80]],
      [28, [-24, 28, 43, 78]],
    ],
  },
  // 后退循环从右脚在前开始，右臂随左腿向前摆。
  {
    name: 'Axe_1H_RunBack', label: '单手持斧后退', loop: true, source: 'Jog_Bwd_Loop', groundFrame: 23,
    keys: [
      [0, [-25, -12, 27, 102]], [2, [-25, -13, 26, 105]], [8, [-24, 5, 33, 96]],
      [15, [-22, 29, 44, 80]], [17, [-22, 27, 43, 78]], [23, [-24, 5, 32, 91]],
      [28, [-25, -12, 27, 102]],
    ],
  },
  {
    name: 'Axe_1H_Rest', label: '单手持斧休息', loop: true, source: 'GroundSit_Idle_Loop',
    keys: [[0, seated], [20, [-41, -16, 19, 71, 1]], [40, seated]],
  },
  {
    name: 'Axe_1H_Enter', label: '单手持斧坐下', source: 'GroundSit_Enter', next: 'Axe_1H_Rest',
    keys: [
      [0, relaxed], [20, [-28, -40, 8, 98, 0.2]], [34, [-41, -21, 16, 82, 0.8]],
      [47, [-41, -15, 20, 71, 1]], [60, seated], [75, seated],
    ],
  },
  {
    name: 'Axe_1H_Exit', label: '单手持斧起身', source: 'GroundSit_Exit', next: 'Axe_1H_Idle',
    keys: [
      [0, seated], [18, [-40, -17, 18, 72, 1]], [31, [-37, -25, 12, 78, 0.8]],
      [42, [-30, -37, 5, 91, 0.4]], [54, relaxed], [65, relaxed],
    ],
  },
  ...carryRuns('Blade', '剑', [
    [0, [-21, 31, 43, 91]], [6, [-24, 3, 31, 100]], [12, [-26, -26, 23, 121]],
    [14, [-26, -24, 24, 123]], [21, [-23, 10, 34, 106]], [27, [-21, 32, 44, 92]],
  ], [
    [0, [-29, 28, 43, 94]], [6, [-32, 7, 34, 101]], [13, [-29, -18, 25, 118]],
    [15, [-28, -17, 26, 120]], [21, [-27, 7, 33, 106]], [27, [-28, 29, 43, 95]],
  ], [
    [0, [-25, 25, 42, 95]], [6, [-24, 3, 33, 104]], [13, [-26, -21, 24, 119]],
    [15, [-27, -19, 25, 121]], [21, [-28, 6, 33, 107]], [26, [-26, 27, 43, 97]],
  ], [
    [0, [-26, -16, 25, 118]], [2, [-26, -17, 24, 120]], [8, [-25, 2, 32, 109]],
    [15, [-23, 25, 42, 96]], [17, [-23, 22, 41, 94]], [23, [-25, 2, 32, 103]],
  ]),
  ...carryRuns('Hammer', '锤', [
    [0, [-22, 36, 51, 66]], [2, [-22, 33, 50, 64]], [7, [-24, 12, 41, 76]],
    [13, [-26, -14, 32, 94]], [15, [-26, -12, 33, 96]], [21, [-24, 13, 42, 84]],
  ], [
    [0, [-29, 32, 50, 70]], [2, [-30, 30, 49, 68]], [7, [-32, 13, 42, 79]],
    [13, [-29, -10, 33, 94]], [15, [-28, -9, 34, 96]], [21, [-27, 13, 42, 84]],
  ], [
    [0, [-26, 30, 49, 71]], [2, [-25, 27, 48, 69]], [7, [-24, 9, 40, 80]],
    [13, [-26, -12, 32, 95]], [15, [-27, -10, 33, 97]], [21, [-28, 12, 42, 85]],
  ], [
    [0, [-26, -10, 33, 94]], [2, [-26, -11, 33, 97]], [8, [-25, 9, 40, 86]],
    [15, [-24, 31, 50, 71]], [17, [-24, 29, 49, 69]], [23, [-25, 10, 41, 81]],
  ]),
];

// Each step describes lift, plant, release and settle frames and travel in cm.
// Only the leading foot moves. Plant intervals are exactly flat even in a loop.
function stride([lift, plant, release, settle, travel], frame) {
  const t = Math.min(1, Math.max(0, Math.min(
    (frame - lift) / (plant - lift), (settle - frame) / (settle - release))));
  const liftAmount = Math.sin(Math.PI * t) ** 2;
  const toe = Math.sin(2 * Math.PI * t) * liftAmount;
  return [travel * t * t * (3 - 2 * t), 11 * liftAmount, 15 * toe];
}

export function samplePose(motion, frame) {
  if (motion.source) {
    // 原始循环的尾帧与首帧有细微偏差，闭合所有关节和挂点。
    const sample = motion.loop && frame === motion.keys.at(-1)[0] ? 0 : frame;
    const key = sampleCurve(motion, sample);
    return motion.name.startsWith('Axe_2H_Run')
      ? { source: motion.source, frame: sample, guard: key }
      : { source: motion.source, frame: sample, wrist: key };
  }
  // The avatar faces +Z, so its own right is -X. Convert the authored
  // positions and rotations before IK, keeping the rig and meshes unscaled.
  const duration = motion.keys.at(-1)[0];
  const edge = Math.min(1, frame / 3, (duration - frame) / 3);
  const at = dt => sampleCurve(motion, frame + edge * dt, gravity);
  const current = at(0);
  if ((motion.step || motion.feet) && edge > 0) {
    // Blend through the keys and stagger the body segments. The hips initiate
    // a turn, then the shoulders, then the hands. All tracks meet at the seam.
    const early = at(-0.8), late = at(0.8), lead = at(1.4);
    for (let i = 0; i < current.length; i++) {
      if (i < 7) current[i] = 0.64 * current[i] + 0.18 * (early[i] + late[i]);
      else if (i < 10) current[i] = 0.51 * current[i] + 0.38 * late[i] + 0.11 * early[i];
      else if (!motion.feet || i !== 10) current[i] = 0.25 * current[i] + 0.55 * late[i] + 0.20 * lead[i];
    }
  }
  const [x, y, z, pitch, yaw, bank, roll, lean, spin, tilt, drop, shift, depth] = current;
  const pose = [-x, y, z, pitch, -yaw, -bank, -roll, lean, -spin, -tilt, drop, -shift, depth];
  if (motion.step) pose.push(...stride(motion.step, frame), -at(0.9)[8]);
  if (motion.feet) {
    const [rz, ry, rt, lz, ly, lt] = sampleCurve(motion.feet, frame);
    // Use the same ballistic displacement for the hips and both foot targets.
    // The root remains fixed, so the clip also works outside the viewer.
    const up = Math.max(0, frame - motion.takeoffFrame);
    const down = Math.max(0, motion.landingFrame - frame);
    const rise = 0.5 * gravity * up * down;
    const foot = (z, y, toe) => frame < motion.takeoffFrame ? toePivot(toe) : [z, y + rise, toe];
    pose.push(...foot(rz, ry, rt), -at(0.9)[8], ...foot(lz, ly, lt), rise);
  }
  return pose;
}
