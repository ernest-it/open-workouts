// Arm exercises (curls, triceps work, dips) and the first squats.

import { skeleton, type FigureDef, type P, type Pose, type Shape } from '../engine';
import { ANKLE, FLOOR, adjustable, bench, box, column, dipBars, dot, line, pad, post, rect, seat, shoulderOf, stand } from '../kit';

// ---------- standing curls ----------

const curlDown = stand({ hands: [[106, 106], [102, 106]] });
const curlUp = stand({ hands: [[117, 64], [113, 64]] });

/** A dumbbell seen from the side with a neutral (hammer) grip: handle plus two plates. */
const hammerBell = (at: P): Shape[] => [line([at[0] - 8, at[1]], [at[0] + 8, at[1]], 3), rect([at[0] - 8, at[1]], 5, 12), rect([at[0] + 8, at[1]], 5, 12)];

/** Rope handle ends hanging from the hands. */
const ropeEnds = (at: P): Shape[] => [line(at, [at[0] - 1, at[1] + 9], 3), dot([at[0] - 1, at[1] + 10], 2.5)];

// ---------- seated preacher / machine curls ----------

const preacherSeat = { hip: [96, 134] as const, torso: 12 };
const pSh = shoulderOf(preacherSeat);
const pFeet: Pose['feet'] = [[124, ANKLE], [120, ANKLE]];
// Upper arm along the pad, sloping down and forward.
const pElbow: P = [pSh[0] + 22, pSh[1] + 19];
const preacherDown: Pose = { ...preacherSeat, hands: [[pElbow[0] + 21, pElbow[1] + 17], [pElbow[0] + 19, pElbow[1] + 17]], feet: pFeet };
const preacherUp: Pose = { ...preacherSeat, hands: [[pElbow[0] + 8, pElbow[1] - 26], [pElbow[0] + 6, pElbow[1] - 26]], feet: pFeet };
const preacherScene: Shape[] = [
  ...seat(80, 108, 146),
  pad([pSh[0] + 1, pSh[1] + 14], [pElbow[0] - 2, pElbow[1] + 11], 8),
  post([pElbow[0] - 8, pElbow[1] + 12], [pElbow[0] - 8, FLOOR], 4),
];

const machineSeat = { hip: [96, 134] as const, torso: 4 };
const mSh = shoulderOf(machineSeat);
const mElbow: P = [mSh[0] + 27, mSh[1] + 10];
const machineDown: Pose = { ...machineSeat, hands: [[mElbow[0] + 25, mElbow[1] + 9], [mElbow[0] + 23, mElbow[1] + 9]], feet: pFeet };
const machineUp: Pose = { ...machineSeat, hands: [[mElbow[0] - 4, mElbow[1] - 26], [mElbow[0] - 6, mElbow[1] - 26]], feet: pFeet };
/** A lever arm pivoting at `pivot` with a handle at the hand. */
const lever = (pivot: P) => ({
  k: 'attached' as const,
  to: 'hand0' as const,
  draw: (at: P): Shape[] => {
    const d: P = [at[0] - pivot[0], at[1] - pivot[1]];
    const n = Math.hypot(d[0], d[1]) || 1;
    const off: P = [(d[1] / n) * 7, (-d[0] / n) * 7];
    const a: P = [pivot[0] - off[0], pivot[1] - off[1]];
    const b: P = [at[0] - off[0], at[1] - off[1]];
    return [line(a, b, 4), dot(a, 4), line(b, at, 3), dot(at, 3)];
  },
});

// ---------- incline curl ----------

const inclineSeat = { hip: [100, 139] as const, torso: -38 };
const iSh = shoulderOf(inclineSeat);
const iFeet: Pose['feet'] = [[140, ANKLE], [134, ANKLE]];
const inclineScene = adjustable(88, 128, 151, [96, 150], -38, 66);

// ---------- concentration curl ----------

const concSeat = { hip: [92, 139] as const, torso: 40 };
const cSh = shoulderOf(concSeat);

// ---------- wrist curl ----------

const wristSeat = { hip: [92, 143] as const, torso: 45 };
const wFeet: Pose['feet'] = [[132, ANKLE], [128, ANKLE]];

// ---------- triceps ----------

const pushTop = stand({ torso: 8, hands: [[121, 86], [117, 86]], elbows: -1 });
const pushBottom = stand({ torso: 8, hands: [[118, 122], [114, 122]], elbows: -1 });
const highPulley: P = [140, 28];

const lying = { hip: [122, 141] as const, torso: -90 };
const lSh = shoulderOf(lying);
const lFeet: Pose['feet'] = [[156, ANKLE], [150, ANKLE]];
const skullTop: Pose = { ...lying, hands: [[lSh[0] - 4, lSh[1] - 53], [lSh[0] - 4, lSh[1] - 53]], feet: lFeet, elbows: -1 };
const skullBottom: Pose = { ...lying, hands: [[lSh[0] - 20, lSh[1] - 16], [lSh[0] - 20, lSh[1] - 16]], feet: lFeet, elbows: -1 };

const kickSet = { hip: [96, 108] as const, torso: 72 };
const kSh = shoulderOf(kickSet);
const kFeet: Pose['feet'] = [[100, ANKLE], [90, ANKLE]];
const kElbow: P = [kSh[0] - 27, kSh[1] + 4];

// ---------- dips ----------

const BAR: P = [104, 88];
const dipTop: Pose = { hip: [97, 84], torso: 6, hands: [BAR, BAR], feet: [[76, 146], [72, 144]], knees: -1 };
const dipBottom: Pose = { hip: [88, 113], torso: 14, hands: [BAR, BAR], feet: [[66, 170], [62, 168]], knees: -1 };

/** A weight hanging from a dip belt at the hips. */
const dipBelt = { k: 'attached' as const, to: 'hands' as const, draw: (_: P, p: Pose): Shape[] => [line([p.hip[0] + 4, p.hip[1] + 2], [p.hip[0] + 6, p.hip[1] + 24], 1.6), dot([p.hip[0] + 6, p.hip[1] + 30], 7)] };
/** An assisted dip machine's knee pad, riding with the knees. */
const kneePad = {
  k: 'attached' as const,
  to: 'hands' as const,
  draw: (_: P, p: Pose): Shape[] => {
    const k = skeleton(p).knee[0];
    return [post([k[0] + 2, k[1] + 9], [k[0] + 2, FLOOR], 4), line([k[0] - 12, k[1] + 9], [k[0] + 14, k[1] + 9], 7, 'scene')];
  },
};

// ---------- squats ----------

const sqFeet: Pose['feet'] = [[104, ANKLE], [100, ANKLE]];
const backTop = stand({ hands: [[96, 58], [96, 58]], elbows: 1, feet: sqFeet });
const backLow = { hip: [80, 141] as const, torso: 40 };
const bSh = shoulderOf(backLow);
const backBottom: Pose = { ...backLow, hands: [[bSh[0] - 4, bSh[1] + 4], [bSh[0] - 4, bSh[1] + 4]], elbows: 1, feet: sqFeet };

const frontLow = { hip: [86, 145] as const, torso: 18 };
const fSh = shoulderOf(frontLow);
const frontTop = stand({ hands: [[105, 48], [105, 48]], elbows: -1, feet: sqFeet });
const frontBottom: Pose = { ...frontLow, hands: [[fSh[0] + 5, fSh[1] - 6], [fSh[0] + 5, fSh[1] - 6]], elbows: -1, feet: sqFeet };

const gobletTop = stand({ hands: [[114, 66], [114, 66]], elbows: -1, feet: sqFeet });
const gSh = shoulderOf(frontLow);
const gobletBottom: Pose = { ...frontLow, hands: [[gSh[0] + 13, gSh[1] + 12], [gSh[0] + 13, gSh[1] + 12]], elbows: -1, feet: sqFeet };

const smithFeet: Pose['feet'] = [[110, ANKLE], [106, ANKLE]];
const smithTop: Pose = { hip: [99, 104], torso: -2, hands: [[95, 58], [95, 58]], elbows: 1, feet: smithFeet };
const smithLow = { hip: [76, 140] as const, torso: 26 };
const smSh = shoulderOf(smithLow);
const smithBottom: Pose = { ...smithLow, hands: [[95, smSh[1] + 4], [95, smSh[1] + 4]], elbows: 1, feet: smithFeet };

const boxLow = { hip: [76, 134] as const, torso: 36 };
const bxSh = shoulderOf(boxLow);
const boxBottom: Pose = { ...boxLow, hands: [[bxSh[0] - 4, bxSh[1] + 4], [bxSh[0] - 4, bxSh[1] + 4]], elbows: 1, feet: sqFeet };

export const GROUP3: Record<string, FigureDef> = {
  handstand_push_up: {
    scene: [post([115, -6], [115, FLOOR], 6)],
    poses: [
      { hip: [104, 79], torso: 180, hands: [[95, 183], [93, 183]], feet: [[107, 2], [105, 4]], elbows: -1 },
      { hip: [104, 108], torso: 180, hands: [[95, 183], [93, 183]], feet: [[110, 30], [108, 32]], elbows: -1 },
    ],
  },

  // ---------- curls ----------
  bicep_curl_barbell: { gear: [{ k: 'barbell', plate: 12 }], poses: [curlDown, curlUp] },
  bicep_curl_dumbbell: { gear: [{ k: 'dumbbell' }], poses: [curlDown, curlUp] },
  bicep_curl_cable: {
    scene: column(146, 176),
    gear: [{ k: 'cable', from: [146, 176], handle: 'bar' }],
    poses: [stand({ hands: [[108, 108], [104, 108]] }), curlUp],
  },
  bicep_curl_machine: {
    scene: [...seat(80, 108, 146), pad([mSh[0] + 8, mSh[1] + 17], [mElbow[0] + 4, mElbow[1] + 9], 9), post([mElbow[0] - 6, mElbow[1] + 13], [mElbow[0] - 6, FLOOR], 4)],
    gear: [lever(mElbow)],
    poses: [machineDown, machineUp],
  },
  ez_bar_curl: { gear: [{ k: 'ezbar' }], poses: [curlDown, curlUp] },
  hammer_curl_dumbbell: {
    gear: [
      { k: 'attached', to: 'hand1', draw: hammerBell },
      { k: 'attached', to: 'hand0', draw: hammerBell },
    ],
    poses: [stand({ hands: [[104, 106], [100, 106]] }), stand({ hands: [[115, 62], [111, 62]] })],
  },
  hammer_curl_cable: {
    scene: column(146, 176),
    gear: [{ k: 'cable', from: [146, 176], handle: 'rope' }, { k: 'attached', to: 'hand0', draw: ropeEnds }],
    poses: [stand({ hands: [[108, 108], [104, 108]] }), stand({ hands: [[115, 62], [111, 62]] })],
  },
  preacher_curl_barbell: { scene: preacherScene, gear: [{ k: 'barbell', plate: 12 }], poses: [preacherDown, preacherUp] },
  preacher_curl_dumbbell: { scene: preacherScene, gear: [{ k: 'dumbbell', only: 0 }], poses: [preacherDown, preacherUp] },
  preacher_curl_machine: {
    scene: preacherScene,
    gear: [lever(pElbow)],
    poses: [preacherDown, preacherUp],
  },
  incline_curl_dumbbell: {
    scene: inclineScene,
    gear: [{ k: 'dumbbell' }],
    poses: [
      { ...inclineSeat, hands: [[iSh[0] + 2, iSh[1] + 54], [iSh[0] - 2, iSh[1] + 54]], feet: iFeet },
      { ...inclineSeat, hands: [[iSh[0] + 22, iSh[1] + 12], [iSh[0] + 18, iSh[1] + 12]], feet: iFeet },
    ],
  },
  concentration_curl_dumbbell: {
    scene: bench(50, 116, 151),
    gear: [{ k: 'dumbbell', only: 0 }],
    poses: [
      { ...concSeat, hands: [[cSh[0] + 7, cSh[1] + 55], [cSh[0] - 4, cSh[1] + 32]], feet: [[130, ANKLE], [126, ANKLE]] },
      { ...concSeat, hands: [[cSh[0] - 5, cSh[1] + 4], [cSh[0] - 4, cSh[1] + 32]], elbows: 1, feet: [[130, ANKLE], [126, ANKLE]] },
    ],
  },
  reverse_curl_barbell: { gear: [{ k: 'barbell', plate: 12 }], poses: [curlDown, stand({ hands: [[119, 68], [115, 68]] })] },
  wrist_curl_barbell: {
    scene: bench(46, 112, 155),
    gear: [{ k: 'barbell', plate: 10 }],
    poses: [
      { ...wristSeat, hands: [[140, 141], [138, 141]], feet: wFeet },
      { ...wristSeat, hands: [[140, 127], [138, 127]], feet: wFeet },
    ],
  },

  // ---------- triceps ----------
  triceps_pushdown_cable: {
    scene: column(highPulley[0], highPulley[1]),
    gear: [{ k: 'cable', from: highPulley, handle: 'bar' }],
    poses: [pushTop, pushBottom],
  },
  triceps_rope_pushdown_cable: {
    scene: column(highPulley[0], highPulley[1]),
    gear: [{ k: 'cable', from: highPulley, handle: 'rope' }, { k: 'attached', to: 'hand0', draw: ropeEnds }],
    poses: [pushTop, { ...pushBottom, hands: [[120, 124], [116, 124]] }],
  },
  triceps_extension_dumbbell: {
    gear: [{ k: 'dumbbell', only: 0 }],
    poses: [stand({ hands: [[90, 48], [90, 48]], elbows: -1 }), stand({ hands: [[101, 0], [101, 0]], elbows: -1 })],
  },
  triceps_extension_cable: {
    scene: [...bench(60, 150, 153), ...column(36, 150)],
    gear: [{ k: 'cable', from: [36, 150], handle: 'bar' }],
    poses: [skullTop, skullBottom],
  },
  overhead_triceps_extension_cable: {
    scene: column(40, 120),
    gear: [{ k: 'cable', from: [40, 120], handle: 'rope' }],
    poses: [
      { hip: [96, 106], torso: 26, hands: [[112, 48], [112, 48]], elbows: -1, feet: [[124, ANKLE], [76, ANKLE]] },
      { hip: [96, 106], torso: 26, hands: [[156, 22], [156, 22]], elbows: -1, feet: [[124, ANKLE], [76, ANKLE]] },
    ],
  },
  skullcrusher_barbell: { scene: bench(60, 150, 153), gear: [{ k: 'barbell', plate: 12 }], poses: [skullTop, skullBottom] },
  skullcrusher_dumbbell: { scene: bench(60, 150, 153), gear: [{ k: 'dumbbell' }], poses: [skullTop, skullBottom] },
  skullcrusher_ez_bar: { scene: bench(60, 150, 153), gear: [{ k: 'ezbar' }], poses: [skullTop, skullBottom] },
  triceps_kickback_dumbbell: {
    scene: bench(140, 200, 140),
    gear: [{ k: 'dumbbell', only: 0 }],
    poses: [
      { ...kickSet, hands: [[kElbow[0] + 2, kElbow[1] + 26], [kSh[0] + 16, 135]], feet: kFeet },
      { ...kickSet, hands: [[kElbow[0] - 26, kElbow[1] - 2], [kSh[0] + 16, 135]], feet: kFeet },
    ],
  },
  triceps_dip: { scene: dipBars(BAR), poses: [dipTop, dipBottom] },
  triceps_dip_weighted: { scene: dipBars(BAR), gear: [dipBelt], poses: [dipTop, dipBottom] },
  triceps_dip_assisted: { scene: dipBars(BAR), gear: [kneePad], poses: [dipTop, dipBottom] },
  bench_dip: {
    scene: bench(40, 102, 151),
    poses: [
      { hip: [103, 142], torso: 8, hands: [[96, 146], [94, 146]], feet: [[172, ANKLE], [168, ANKLE]] },
      { hip: [106, 170], torso: 2, hands: [[96, 146], [94, 146]], feet: [[172, ANKLE], [168, ANKLE]] },
    ],
  },
  diamond_push_up: {
    poses: [
      { hip: [84, 147], torso: 67, hands: [[128, 183], [126, 183]], feet: [[11, 178], [9, 178]] },
      { hip: [88, 165], torso: 81, hands: [[128, 183], [126, 183]], feet: [[11, 178], [9, 178]] },
    ],
  },

  // ---------- squats ----------
  squat_barbell: { gear: [{ k: 'barbell' }], poses: [backTop, backBottom] },
  squat_dumbbell: {
    view: 'front',
    gear: [{ k: 'dumbbell' }],
    poses: [
      stand({ hands: [[77, 106], [123, 106]], feet: [[84, ANKLE], [116, ANKLE]] }),
      stand({ hip: [100, 134], hands: [[75, 136], [125, 136]], feet: [[84, ANKLE], [116, ANKLE]] }),
    ],
  },
  squat_smith_machine: {
    scene: [post([88, 6], [88, FLOOR], 3), post([93, 6], [93, FLOOR], 3), post([80, 6], [102, 6], 4)],
    gear: [{ k: 'barbell' }],
    poses: [smithTop, smithBottom],
  },
  front_squat_barbell: { gear: [{ k: 'barbell' }], poses: [frontTop, frontBottom] },
  box_squat_barbell: { scene: [box(50, 82, 146)], gear: [{ k: 'barbell' }], poses: [backTop, boxBottom] },
  pause_squat_barbell: { gear: [{ k: 'barbell' }], poses: [backTop, backBottom, { ...backBottom, hip: [80, 142] }] },
  goblet_squat_dumbbell: {
    gear: [{ k: 'attached', to: 'hands', draw: (at: P): Shape[] => [rect([at[0], at[1] + 2], 6, 16), line([at[0], at[1] - 6], [at[0], at[1] + 10], 4)] }],
    poses: [gobletTop, gobletBottom],
  },
  goblet_squat_kettlebell: { gear: [{ k: 'kettlebell' }], poses: [gobletTop, gobletBottom] },
};
