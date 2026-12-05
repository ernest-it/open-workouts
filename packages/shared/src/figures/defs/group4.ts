// Figures for leg exercises and the first core exercises.

import type { FigureDef, P, Pose, Shape } from '../engine';
import { ANKLE, FLOOR, bench, box, column, dot, line, pad, post, pullupBar, rect, roller, seat, shoulderOf, stand } from '../kit';

// ---------- small helpers ----------

const r = (d: number) => (d * Math.PI) / 180;
const addP = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const subP = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const mulP = (a: P, k: number): P => [a[0] * k, a[1] * k];
const unit = (a: P): P => {
  const l = Math.hypot(a[0], a[1]) || 1;
  return [a[0] / l, a[1] / l];
};
/** Torso direction (hip to shoulder). */
const upOf = (torso: number): P => [Math.sin(r(torso)), -Math.cos(r(torso))];
/** Points from the body line towards the back. */
const backOf = (torso: number): P => {
  const u = upOf(torso);
  return [u[1], -u[0]];
};
/** A point along the torso, `t` from the hip, `o` towards the chest (negative = back). */
const onTorso = (p: Pick<Pose, 'hip' | 'torso'>, t: number, o = 0): P => {
  const u = upOf(p.torso);
  return [p.hip[0] + u[0] * t - u[1] * o, p.hip[1] + u[1] * t + u[0] * o];
};
/** Hands hanging a little in front of the hips (dumbbells at the sides). */
const hang = (p: Pick<Pose, 'hip' | 'torso'>): readonly [P, P] => {
  const s = shoulderOf(p);
  return [
    [s[0] + 8, s[1] + 52],
    [s[0] + 4, s[1] + 52],
  ];
};
/** Hands holding a bar on the upper back, as in a back squat. */
const backBar = (p: Pick<Pose, 'hip' | 'torso'>): readonly [P, P] => {
  const s = shoulderOf(p);
  return [
    [s[0] - 4, s[1] + 3],
    [s[0] - 4, s[1] + 3],
  ];
};
/** Hands on the hips. */
const onHips = (p: Pick<Pose, 'hip' | 'torso'>): readonly [P, P] => {
  const h = onTorso(p, 8, 4);
  return [h, [h[0] - 3, h[1]]];
};
/** Hands crossed on the chest. */
const onChest = (p: Pick<Pose, 'hip' | 'torso'>): readonly [P, P] => {
  const h = onTorso(p, 34, 10);
  return [h, h];
};
/** Hands at the temples, elbows out. */
const atHead = (p: Pick<Pose, 'hip' | 'torso'>): readonly [P, P] => {
  const h = onTorso(p, 60, 4);
  return [h, h];
};

// ---------- squats ----------

const sledDir: P = unit([-0.574, -0.819]);
const sledBack = (pose: Pose): Shape[] => {
  const b = backOf(pose.torso);
  const s = shoulderOf(pose);
  return [pad(addP(pose.hip, mulP(b, 10)), addP(s, mulP(b, 10)), 9), rect(addP(s, mulP(b, 1)), 9, 7, pose.torso, 'scene')];
};
const hackTop: Pose = { hip: [100, 110], torso: -35, hands: [[0, 0], [0, 0]], feet: [[136, 176], [132, 176]] };
const hackBot: Pose = { hip: [122, 142], torso: -35, hands: [[0, 0], [0, 0]], feet: [[136, 176], [132, 176]] };
const hackHands = (p: Pose): Pose => {
  const h = onTorso(p, 40, 12);
  return { ...p, hands: [h, h], elbows: -1 };
};
const railBase: P = addP([100, 110], mulP(backOf(-35), 19));

const airTop = stand({ feet: [[104, ANKLE], [100, ANKLE]] });
const airBot: Pose = { hip: [82, 144], torso: 40, hands: [[160, 102], [158, 104]], feet: [[104, ANKLE], [100, ANKLE]] };

// Belt squat (front view): chain from the belt to plates hanging between two platforms.
const BELT_Y = 150;
const beltTop: Pose = { hip: [100, BELT_Y - 6 - 76], torso: 0, hands: [[86, 124], [114, 124]], feet: [[82, BELT_Y - 6], [118, BELT_Y - 6]] };
const beltBot: Pose = { hip: [100, BELT_Y - 6 - 40], torso: 0, hands: [[86, 156], [114, 156]], feet: [[82, BELT_Y - 6], [118, BELT_Y - 6]], knees: [-1, 1] };
const beltChain = (_at: P, pose: Pose): Shape[] => {
  const b: P = [pose.hip[0], pose.hip[1] + 2];
  const w: P = [b[0], b[1] + 58];
  return [line([b[0] - 11, b[1]], [b[0] + 11, b[1]], 4), line(b, w, 1.6), rect(w, 24, 6, 0), rect([w[0], w[1] + 8], 24, 6, 0)];
};

// ---------- hinges ----------

const rdlTop = stand({ hands: [[104, 108], [102, 108]] });
const rdlBotP = { hip: [85, 107] as P, torso: 78 };
const rdlBot: Pose = { ...rdlBotP, hands: [[131, 150], [129, 150]], feet: [[104, ANKLE], [100, ANKLE]] };
const sldBot: Pose = { hip: [88, 106], torso: 86, hands: [[136, 157], [134, 157]], feet: [[104, ANKLE], [100, ANKLE]] };
const rdlDb: Pose = { ...rdlBot, hands: [[132, 150], [128, 150]] };

// ---------- split squats and lunges ----------

const bssTopP = { hip: [102, 108] as P, torso: 8 };
const bssBotP = { hip: [92, 140] as P, torso: 12 };
const bssFeet: readonly [P, P] = [[124, ANKLE], [52, 137]];
// Near leg is the rear one on the bench, far leg in front.
const bss = (p: { hip: P; torso: number }, hands: readonly [P, P], elbows?: 1 | -1): Pose => ({ ...p, hands, feet: bssFeet, elbows });

const lungeTopP = { hip: [100, 104] as P, torso: 0 };
const lungeBotP = { hip: [96, 140] as P, torso: 4 };
const lungeTop = (hands: (p: typeof lungeTopP) => readonly [P, P], elbows?: 1 | -1): Pose => ({ ...lungeTopP, hands: hands(lungeTopP), feet: [[102, ANKLE], [98, ANKLE]], elbows });
const lungeBot = (hands: (p: typeof lungeBotP) => readonly [P, P], elbows?: 1 | -1): Pose => ({
  ...lungeBotP,
  hands: hands(lungeBotP),
  feet: [[130, ANKLE], [60, 174]],
  elbows,
});
const lungeBotFar = (hands: (p: typeof lungeBotP) => readonly [P, P]): Pose => ({ ...lungeBotP, hands: hands(lungeBotP), feet: [[60, 174], [130, ANKLE]] });

// ---------- machines for the knee ----------

/** Shin pad on a lever around a pivot at the knee. `side` 1 = in front of the shin, -1 = behind it. */
const kneeLever =
  (pivot: P, side: 1 | -1, size = 6) =>
  (at: P): Shape[] => {
    const d = unit(subP(at, pivot));
    const perp: P = side === 1 ? [d[1], -d[0]] : [-d[1], d[0]];
    const c = addP(at, addP(mulP(perp, 7), mulP(d, -3)));
    return [line(pivot, addP(c, mulP(d, 4)), 3), dot(pivot, 3, 'gear'), roller(c, size)];
  };
const SEAT_Y = 142;
const seatedHip: P = [96, SEAT_Y - 9];
const knee: P = [seatedHip[0] + 40, seatedHip[1]];
const seated = (feet: P, torso = -8): Pose => ({ hip: seatedHip, torso, hands: [[104, 138], [100, 138]], feet: [feet, [feet[0] - 3, feet[1]]] });
const legMachine: Shape[] = [...seat(66, 126, SEAT_Y), pad([68, SEAT_Y - 4], [58, 78], 9), post([knee[0], knee[1] + 2], [knee[0] + 4, FLOOR], 4)];

// Lying leg curl: prone, head towards +x.
const proneHip: P = [108, 140];
const proneKnee: P = [proneHip[0] - 40, 141];

// ---------- hips ----------

const thrustTop: Pose = { hip: [116, 140], torso: -90, head: 10, hands: [[116, 127], [116, 127]], feet: [[140, ANKLE], [136, ANKLE]] };
const thrustBot: Pose = { hip: [107, 168], torso: -56, head: -10, hands: [[107, 155], [107, 155]], feet: [[140, ANKLE], [136, ANKLE]] };

const thrustPad = (at: P, pose: Pose): Shape[] => {
  const c: P = [pose.hip[0] + 2, pose.hip[1] - 12];
  return [line([170, 112], c, 3), dot([170, 112], 3), roller(c, 6)];
};

const bridgeBot: Pose = { hip: [110, 179], torso: -90, head: 0, hands: [[112, 183], [108, 183]], feet: [[138, ANKLE], [134, ANKLE]], elbows: 1 };
const bridgeTop: Pose = { hip: [103, 154], torso: -120, head: 30, hands: [[112, 183], [108, 183]], feet: [[138, ANKLE], [134, ANKLE]], elbows: 1 };

const kbPulley: P = [152, 180];
const kickBase = { hip: [100, 104] as P, torso: 30, hands: [[148, 92], [148, 92]] as readonly [P, P] };

// Hip abduction / adduction machine (front view).
const abSeat: Shape[] = [rect([100, 74], 46, 60, 0, 'scene'), pad([74, 116], [126, 116], 9), post([100, 116], [100, FLOOR], 5), post([76, FLOOR], [124, FLOOR], 5)];
const abClosed: Pose = { hip: [100, 108], torso: 0, hands: [[80, 118], [120, 118]], feet: [[90, ANKLE], [110, ANKLE]] };
const abOpen: Pose = { hip: [100, 108], torso: 0, hands: [[80, 118], [120, 118]], feet: [[66, ANKLE], [134, ANKLE]] };
const kneePads = (side: 1 | -1) => [
  {
    k: 'attached' as const,
    to: 'foot0' as const,
    draw: (at: P, pose: Pose): Shape[] => {
      const h: P = [pose.hip[0] - 8, pose.hip[1]];
      const k = addP(h, mulP(subP(at, h), 0.5));
      return [pad(addP(k, [-7 * side, -10]), addP(k, [-7 * side, 10]), 7)];
    },
  },
  {
    k: 'attached' as const,
    to: 'foot1' as const,
    draw: (at: P, pose: Pose): Shape[] => {
      const h: P = [pose.hip[0] + 8, pose.hip[1]];
      const k = addP(h, mulP(subP(at, h), 0.5));
      return [pad(addP(k, [7 * side, -10]), addP(k, [7 * side, 10]), 7)];
    },
  },
];

// ---------- calves ----------

const BLOCK = 172;
const calfDown = (o: Partial<Pose> = {}): Pose => stand({ hip: [100, BLOCK - 2 - 78], feet: [[100, BLOCK - 2], [97, BLOCK - 2]], footTilt: -15, ...o });
const calfUp = (o: Partial<Pose> = {}): Pose => stand({ hip: [102, BLOCK - 11 - 77], feet: [[102.8, BLOCK - 11], [99.8, BLOCK - 11]], footTilt: 45, ...o });

const seatedCalf = (lift: number, tilt: number): Pose => ({
  hip: [90, 124],
  torso: 0,
  hands: [[124, 112 - lift], [120, 112 - lift]],
  feet: [[130, 164 - lift], [127, 164 - lift]],
  footTilt: tilt,
});

// ---------- leg press ----------

const LP_HIP: P = [90, 150];
const LP_DIR: P = unit([1, -1]);
const RAIL = 262;
const lpPlate = (at: P): Shape[] => {
  const n: P = [LP_DIR[1], -LP_DIR[0]]; // up-left along the plate
  const c = addP(at, mulP(LP_DIR, 7));
  return sled(c, n);
};
/** The leg press sled: a footplate on a carriage that rides the rail. */
const sled = (c: P, n: P): Shape[] => {
  // Distance from the plate centre down to the rail (the line x + y = RAIL).
  const d = (c[0] + c[1] - RAIL) / Math.SQRT2;
  const onRail = addP(c, mulP(n, d));
  return [line(addP(c, mulP(n, -12)), addP(c, mulP(n, 20)), 5), line(c, onRail, 3), rect(onRail, 16, 7, -45, 'gear')];
};
const lpScene: Shape[] = [
  post([RAIL - 166, 166], [RAIL - 60, 60], 5),
  post([RAIL - 80, 80], [RAIL - 80, FLOOR], 4),
  post([RAIL - 166, 166], [RAIL - 166, FLOOR], 4),
  pad(addP(LP_HIP, mulP(backOf(-65), 10)), addP(shoulderOf({ hip: LP_HIP, torso: -65 }), mulP(backOf(-65), 10)), 9),
  pad([84, 160], [108, 160], 9),
  post([96, 160], [96, FLOOR], 5),
  post([40, 150], [40, FLOOR], 4),
];
const lp = (feet: P, tilt: number): Pose => ({ hip: LP_HIP, torso: -65, hands: [[96, 156], [92, 156]], feet: [feet, [feet[0] - 3, feet[1] + 1]], knees: 1, footTilt: tilt });
const calfPlate = (at: P, pose: Pose): Shape[] => {
  const u = unit(subP(at, pose.hip));
  const t = r(-90 + (pose.footTilt ?? 0));
  const toeDir: P = [u[0] * Math.cos(t) - u[1] * Math.sin(t), u[0] * Math.sin(t) + u[1] * Math.cos(t)];
  const toe = addP(at, mulP(toeDir, 11));
  const n: P = [LP_DIR[1], -LP_DIR[0]];
  const c = addP(toe, mulP(LP_DIR, 4));
  return sled(addP(c, mulP(n, -10)), n);
};

// ---------- core ----------

const lieHip: P = [100, 179];
const crunchFeet: readonly [P, P] = [[138, ANKLE], [134, ANKLE]];
const lie = (torso: number, head = 0, hands = atHead, elbows: 1 | -1 = -1): Pose => {
  const p = { hip: lieHip, torso };
  return { ...p, head, hands: hands(p), feet: crunchFeet, elbows };
};

const kneelFeet: readonly [P, P] = [[62, ANKLE], [58, ANKLE]];
const ropeHands = (p: Pick<Pose, 'hip' | 'torso'>): readonly [P, P] => {
  const h = onTorso(p, 60, 9);
  return [h, h];
};

const cmHip: P = [96, 133];
const cmHands = (p: Pick<Pose, 'hip' | 'torso'>): readonly [P, P] => {
  const h = onTorso(p, 52, 16);
  return [h, h];
};

const declineScene: Shape[] = [pad([30, 160], [150, 112], 10), post([44, 156], [44, FLOOR], 4), post([136, 118], [136, FLOOR], 4), roller([150, 130], 6), post([150, 116], [150, 130], 3)];
const declineHip: P = [105, 116];
const decline = (torso: number, head: number): Pose => {
  const p = { hip: declineHip, torso };
  return { ...p, head, hands: atHead(p), feet: [[158, 142], [155, 142]], elbows: -1, knees: 1 };
};

const bar: P = [100, 22];
const hangHands: readonly [P, P] = [[100, 23], [100, 23]];

export const GROUP4: Record<string, FigureDef> = {
  hack_squat_machine: {
    scene: [post(addP(railBase, mulP(sledDir, -70)), addP(railBase, mulP(sledDir, -84 + 170)), 5), post(addP(railBase, mulP(sledDir, 50)), [railBase[0] - 2, FLOOR], 4), pad([122, 184], [152, 180], 6)],
    gear: [{ k: 'attached', to: 'hands', draw: (_a, p) => sledBack(p) }],
    poses: [hackHands(hackTop), hackHands(hackBot)],
  },
  belt_squat_machine: {
    view: 'front',
    scene: [pad([56, BELT_Y], [90, BELT_Y], 8), pad([110, BELT_Y], [144, BELT_Y], 8), post([60, BELT_Y], [60, FLOOR]), post([140, BELT_Y], [140, FLOOR]), post([86, BELT_Y], [86, FLOOR]), post([114, BELT_Y], [114, FLOOR])],
    gear: [{ k: 'attached', to: 'feet', draw: beltChain }],
    poses: [beltTop, beltBot],
  },
  air_squat: {
    poses: [airTop, airBot],
  },
  leg_press: {
    scene: lpScene,
    gear: [{ k: 'attached', to: 'foot0', draw: lpPlate }],
    poses: [lp([146, 96], 0), lp([120, 122], 0)],
  },
  romanian_deadlift_barbell: {
    gear: [{ k: 'barbell' }],
    poses: [rdlTop, rdlBot],
  },
  romanian_deadlift_dumbbell: {
    gear: [{ k: 'dumbbell' }],
    poses: [stand({ hands: [[104, 108], [100, 108]] }), rdlDb],
  },
  stiff_leg_deadlift_barbell: {
    gear: [{ k: 'barbell' }],
    poses: [rdlTop, sldBot],
  },
  bulgarian_split_squat_dumbbell: {
    scene: bench(26, 70, 150),
    gear: [{ k: 'dumbbell' }],
    poses: [bss(bssTopP, hang(bssTopP)), bss(bssBotP, hang(bssBotP))],
  },
  bulgarian_split_squat_barbell: {
    scene: bench(26, 70, 150),
    gear: [{ k: 'barbell' }],
    poses: [bss(bssTopP, backBar(bssTopP), 1), bss(bssBotP, backBar(bssBotP), 1)],
  },
  lunge_barbell: {
    gear: [{ k: 'barbell' }],
    poses: [lungeTop(backBar, 1), lungeBot(backBar, 1)],
  },
  lunge_dumbbell: {
    gear: [{ k: 'dumbbell' }],
    poses: [lungeTop(hang), lungeBot(hang)],
  },
  walking_lunge_dumbbell: {
    gear: [{ k: 'dumbbell' }],
    loop: 'cycle',
    ms: 750,
    poses: [lungeBot(hang), { ...lungeTop(hang), feet: [[104, ANKLE], [100, 170]], knees: 1 }, lungeBotFar(hang), { ...lungeTop(hang), feet: [[100, 170], [104, ANKLE]] }],
  },
  lunge: {
    poses: [lungeTop(onHips), lungeBot(onHips)],
  },
  step_up_dumbbell: {
    scene: [box(110, 156, 150)],
    gear: [{ k: 'dumbbell' }],
    poses: [
      { hip: [98, 108], torso: 10, hands: hang({ hip: [98, 108], torso: 10 }), feet: [[126, 144], [94, ANKLE]] },
      { hip: [124, 68], torso: 2, hands: hang({ hip: [124, 68], torso: 2 }), feet: [[128, 144], [122, 144]] },
    ],
  },
  leg_extension_machine: {
    scene: legMachine,
    gear: [{ k: 'attached', to: 'foot0', draw: kneeLever(knee, 1) }],
    poses: [seated([138, 172]), seated([174, 128])],
  },
  lying_leg_curl_machine: {
    scene: [pad([40, 150], [178, 150], 9), post([60, 150], [60, FLOOR]), post([164, 150], [164, FLOOR]), post([40, FLOOR], [184, FLOOR], 5), post([184, 150], [184, 164], 4)],
    gear: [{ k: 'attached', to: 'foot0', draw: kneeLever(proneKnee, -1) }],
    poses: [
      { hip: proneHip, torso: 90, head: -10, hands: [[184, 162], [182, 162]], feet: [[30, 142], [30, 144]], knees: 1 },
      { hip: proneHip, torso: 90, head: -10, hands: [[184, 162], [182, 162]], feet: [[80, 104], [78, 106]], knees: 1 },
    ],
  },
  seated_leg_curl_machine: {
    scene: legMachine,
    front: [pad([112, 120], [134, 120], 7)],
    gear: [{ k: 'attached', to: 'foot0', draw: kneeLever(knee, -1) }],
    poses: [seated([174, 130], -14), seated([120, 168], -14)],
  },
  nordic_hamstring_curl: {
    scene: [pad([84, 186], [116, 186], 4), roller([60, 172], 6), post([60, 172], [48, FLOOR], 3)],
    poses: [
      { hip: [100, 144], torso: 2, hands: onChest({ hip: [100, 144], torso: 2 }), feet: kneelFeet, elbows: 1 },
      { hip: [120, 149.4], torso: 32, hands: onChest({ hip: [120, 149.4], torso: 32 }), feet: kneelFeet, elbows: 1 },
      { hip: [134, 164], torso: 62, hands: [[176, 178], [172, 178]], feet: kneelFeet },
    ],
  },
  hip_thrust_barbell: {
    scene: bench(18, 70, 149),
    gear: [{ k: 'barbell' }],
    poses: [thrustBot, thrustTop],
  },
  hip_thrust_machine: {
    scene: [...bench(18, 70, 149), post([170, 112], [174, FLOOR], 4)],
    gear: [{ k: 'attached', to: 'hands', draw: thrustPad }],
    poses: [
      { ...thrustBot, hands: [[100, 160], [100, 160]] },
      { ...thrustTop, hands: [[108, 136], [108, 136]] },
    ],
  },
  glute_bridge: {
    poses: [bridgeBot, bridgeTop],
  },
  glute_kickback_cable: {
    scene: column(156, kbPulley[1]),
    gear: [{ k: 'attached', to: 'foot0', draw: (at) => [dot(kbPulley, 4, 'gear', false), line(kbPulley, at, 1.6), dot(at, 3, 'gear')] }],
    poses: [
      { ...kickBase, feet: [[104, 180], [104, ANKLE]] },
      { ...kickBase, feet: [[30, 128], [104, ANKLE]] },
    ],
  },
  hip_abductor_machine: {
    view: 'front',
    scene: abSeat,
    gear: kneePads(1),
    poses: [abClosed, abOpen],
  },
  hip_adductor_machine: {
    view: 'front',
    scene: abSeat,
    gear: kneePads(-1),
    poses: [abOpen, abClosed],
  },
  standing_calf_raise_machine: {
    scene: [box(104, 132, BLOCK), post([66, 20], [66, FLOOR], 5)],
    gear: [
      {
        k: 'attached',
        to: 'hands',
        draw: (_a, p) => {
          const s = shoulderOf(p);
          return [line([66, s[1] - 6], [s[0] + 2, s[1] - 6], 4), rect([s[0] - 2, s[1] - 4], 14, 6, 0, 'scene')];
        },
      },
    ],
    poses: [calfDown({ hands: [[114, 42], [112, 42]], elbows: -1 }), calfUp({ hands: [[116, 32], [114, 32]], elbows: -1 })],
  },
  standing_calf_raise_dumbbell: {
    scene: [box(104, 132, BLOCK)],
    gear: [{ k: 'dumbbell' }],
    poses: [calfDown({ hands: [[108, 118], [104, 118]] }), calfUp({ hands: [[110, 108], [106, 108]] })],
  },
  seated_calf_raise_machine: {
    scene: [...seat(60, 108, 133), box(132, 152, 172), post([150, 100], [150, 172], 4)],
    gear: [
      {
        k: 'attached',
        to: 'foot0',
        draw: (at) => [line([150, at[1] - 47], [124, at[1] - 47], 4), pad([120, at[1] - 47], [140, at[1] - 47], 8)],
      },
    ],
    poses: [seatedCalf(0, -15), seatedCalf(10, 40)],
  },
  calf_press_on_leg_press: {
    scene: lpScene,
    gear: [{ k: 'attached', to: 'foot0', draw: calfPlate }],
    poses: [lp([145, 97], -35), lp([145, 97], 40)],
  },
  pistol_squat: {
    poses: [
      { hip: [100, 104], torso: 4, hands: [[150, 70], [148, 72]], feet: [[100, ANKLE], [148, 152]] },
      { hip: [88, 158], torso: 42, hands: [[156, 112], [154, 114]], feet: [[104, ANKLE], [166, 150]] },
    ],
  },
  box_jump: {
    scene: [box(134, 186, 140)],
    loop: 'cycle',
    ms: 650,
    poses: [
      stand({ hip: [90, 104], hands: [[93, 106], [89, 106]], feet: [[92, ANKLE], [88, ANKLE]] }),
      { hip: [78, 140], torso: 48, hands: [[70, 128], [66, 128]], feet: [[94, ANKLE], [90, ANKLE]] },
      { hip: [118, 84], torso: 22, hands: [[170, 52], [168, 54]], feet: [[136, 128], [132, 128]] },
      { hip: [140, 104], torso: 38, hands: [[190, 88], [188, 90]], feet: [[160, 134], [156, 134]] },
      stand({ hip: [158, 56], hands: [[161, 58], [157, 58]], feet: [[160, 134], [156, 134]] }),
    ],
  },
  crunch: {
    poses: [lie(-90, 0), lie(-66, 20)],
  },
  crunch_machine: {
    scene: [...seat(72, 122, 142), pad([74, 138], [70, 76], 8), roller([140, 176], 6)],
    gear: [
      {
        k: 'attached',
        to: 'hands',
        draw: (at, p) => [pad(onTorso(p, 46, 14), onTorso(p, 26, 14), 7), rect(at, 10, 6, p.torso, 'gear')],
      },
    ],
    poses: [
      { hip: cmHip, torso: -6, hands: cmHands({ hip: cmHip, torso: -6 }), feet: [[136, ANKLE], [132, ANKLE]], elbows: 1 },
      { hip: cmHip, torso: 38, head: 15, hands: cmHands({ hip: cmHip, torso: 38 }), feet: [[136, ANKLE], [132, ANKLE]], elbows: 1 },
    ],
  },
  cable_crunch: {
    scene: column(156, 22),
    gear: [{ k: 'cable', from: [156, 22], handle: 'rope' }],
    poses: [
      { hip: [100, 144], torso: 12, hands: ropeHands({ hip: [100, 144], torso: 12 }), feet: kneelFeet, elbows: 1 },
      { hip: [94, 146], torso: 80, head: 20, hands: ropeHands({ hip: [94, 146], torso: 80 }), feet: kneelFeet, elbows: 1 },
    ],
  },
  sit_up: {
    poses: [lie(-90, 0, onChest, 1), lie(14, 0, onChest, 1)],
  },
  decline_crunch: {
    scene: declineScene,
    poses: [decline(-112, 22), decline(-55, 20)],
  },
  hanging_leg_raise: {
    scene: pullupBar(bar),
    floor: false,
    poses: [
      { hip: [98, 126], torso: -3, hands: hangHands, feet: [[100, 204], [98, 204]] },
      { hip: [96, 125], torso: -8, hands: hangHands, feet: [[151, 180], [149, 181]] },
      { hip: [94, 124], torso: -12, hands: hangHands, feet: [[172, 112], [170, 114]] },
    ],
  },
  hanging_knee_raise: {
    scene: pullupBar(bar),
    floor: false,
    poses: [
      { hip: [98, 126], torso: -3, hands: hangHands, feet: [[100, 204], [98, 204]] },
      { hip: [96, 124], torso: -10, hands: hangHands, feet: [[132, 150], [130, 152]], knees: 1 },
    ],
  },
};
