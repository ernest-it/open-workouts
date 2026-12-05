// Core, Olympic lifts, conditioning and cardio.

import type { FigureDef, P, Pose, Shape } from '../engine';
import { ANKLE, FLOOR, column, dot, line, pad, post, poly, pullupBar, rect, shoulderOf, stand } from '../kit';

const rad = (d: number) => (d * Math.PI) / 180;
const around = (c: P, r: number, deg: number, ry = r): P => [c[0] + r * Math.cos(rad(deg)), c[1] + ry * Math.sin(rad(deg))];
const off = (a: P, dx: number, dy: number): P => [a[0] + dx, a[1] + dy];
/** Swap near and far limbs (for the second half of a gait). */
const swap = (p: Pose): Pose => ({
  ...p,
  hands: [p.hands[1], p.hands[0]],
  feet: [p.feet[1], p.feet[0]],
  elbows: Array.isArray(p.elbows) ? [p.elbows[1], p.elbows[0]] : p.elbows,
  knees: Array.isArray(p.knees) ? [p.knees[1], p.knees[0]] : p.knees,
});
/** A 4-pose gait from a contact pose and a passing pose. */
const gait = (contact: Pose, passing: Pose): Pose[] => [contact, passing, swap(contact), swap(passing)];

// ---------- lying / core ----------

const supine = { hip: [100, 180] as P, torso: -90 };
const supSh = shoulderOf(supine); // [50, 180]

// ---------- Olympic lift key poses (side view, bar = hands) ----------

const feetFlat: readonly [P, P] = [[102, ANKLE], [98, ANKLE]];
const feetToes: readonly [P, P] = [[102, 176], [98, 176]];
const bar = (p: P): readonly [P, P] => [p, off(p, -2, 0)];
const rackAt = (hip: P, torso: number): Pose => {
  const sh = shoulderOf({ hip, torso });
  return { hip, torso, hands: bar(off(sh, 4, -12)), feet: feetFlat };
};
const overAt = (hip: P, torso: number, dx = -3): Pose => {
  const sh = shoulderOf({ hip, torso });
  return { hip, torso, hands: bar(off(sh, dx, -54)), feet: feetFlat };
};
const lift = {
  setup: { hip: [70, 146], torso: 58, hands: bar([108, 171]), feet: feetFlat } as Pose,
  snatchSetup: { hip: [66, 150], torso: 64, hands: bar([108, 171]), feet: feetFlat } as Pose,
  hang: { hip: [84, 110], torso: 32, hands: bar([110, 140]), feet: feetFlat, knees: 1 } as Pose,
  extension: { hip: [99, 100], torso: -6, hands: bar([102, 104]), feet: feetToes, footTilt: 40 } as Pose,
  squatRack: rackAt([84, 150], 20),
  powerRack: rackAt([93, 126], 12),
  standRack: rackAt([100, 104], 0),
  dipRack: rackAt([98, 116], 3),
  squatOver: overAt([84, 150], 22),
  powerOver: overAt([93, 126], 12),
  standOver: overAt([100, 104], 0),
};
const jerkSplit: Pose = { hip: [96, 116], torso: 0, hands: bar([95, 12]), feet: [[128, ANKLE], [52, 176]], footTilt: 20 };

// ---------- gaits ----------

const walkContact = (lean = 0): Pose => ({
  hip: [100, 106],
  torso: lean,
  hands: [[88, 106], [116, 104]],
  feet: [[124, 181], [77, 178]],
});
const walkPassing = (lean = 0): Pose => ({
  hip: [100, 103],
  torso: lean,
  hands: [[100, 108], [102, 108]],
  feet: [[101, ANKLE], [95, 168]],
});
const runContact: Pose = { hip: [100, 100], torso: 12, hands: [[92, 100], [130, 74]], feet: [[122, 179], [64, 168]], footTilt: 15 };
const runPassing: Pose = { hip: [100, 96], torso: 12, hands: [[106, 98], [114, 92]], feet: [[103, 177], [92, 146]], footTilt: 15 };
const RUN = gait(runContact, runPassing);

// ---------- bikes ----------

const crank: P = [100, 160];
const pedal = (deg: number): P => around(crank, 15, deg);
const ride = (deg: number, hip: P = [92, 104], torso = 48, hands: readonly [P, P] = [[138, 92], [138, 92]]): Pose => ({
  hip,
  torso,
  hands,
  feet: [pedal(deg), pedal(deg + 180)],
  footTilt: 10,
});
const pedalArm = (deg: number) => ({ k: 'attached' as const, to: (deg ? 'foot1' : 'foot0') as 'foot0' | 'foot1', draw: (at: P): Shape[] => [line(crank, at, 3, 'gear'), line(off(at, -5, 3), off(at, 7, 3), 3, 'gear')] });
const eight = [0, 45, 90, 135, 180, 225, 270, 315];

// ---------- misc helpers ----------

/** A wavy rope from a hand to an anchor; the wave phase follows the hand height. */
const wave = (anchor: P, ink: 'gear' | 'far') => (at: P): Shape[] => {
  const pts: P[] = [];
  const ph = (at[1] - 132) / 9;
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const amp = 13 * (1 - t);
    pts.push([at[0] + (anchor[0] - at[0]) * t, at[1] + (anchor[1] - at[1]) * t + amp * Math.sin(t * 4 * Math.PI - ph) - amp * Math.sin(-ph) * (1 - t) * 0]);
  }
  return [{ t: 'poly', pts, c: ink, w: 3, open: true }];
};

/** Jump rope (front view): the rope angle follows the small circle of the left hand. */
const ropeBase: readonly [P, P] = [[74, 104], [126, 104]];
const ropeDraw = (at: P, pose: Pose): Shape[] => {
  const by = ropeBase[0][1] - (106 - pose.hip[1]) * 0.5;
  const th = Math.atan2(at[1] - by, at[0] - ropeBase[0][0]) + Math.PI / 2; // 0 = over the head
  const h0 = pose.hands[0];
  const h1 = pose.hands[1];
  const hy = (h0[1] + h1[1]) / 2;
  const cx = (h0[0] + h1[0]) / 2;
  const half = (h1[0] - h0[0]) / 2;
  const apex = hy - 86 * Math.cos(th);
  const pts: P[] = [];
  for (let i = 0; i <= 20; i++) {
    const s = i / 20;
    const k = Math.sin(Math.PI * s);
    pts.push([cx - half * Math.cos(Math.PI * s) * (1 + 0.25 * k * Math.abs(Math.cos(th))), hy + (apex - hy) * Math.pow(k, 0.6)]);
  }
  return [{ t: 'poly', pts, c: Math.sin(th) >= 0 ? 'gear' : 'scene', w: 2, open: true }];
};
const ropePose = (deg: number): Pose => {
  const th = rad(deg);
  const hop = 7 * (1 - Math.cos(th)) / 2; // feet leave the floor as the rope passes under
  const c = Math.cos(th - Math.PI / 2);
  const s = Math.sin(th - Math.PI / 2);
  return {
    hip: [100, 106 - hop],
    torso: 0,
    hands: [off(ropeBase[0], 4 * c, 4 * s - hop * 0.5), off(ropeBase[1], -4 * c, 4 * s - hop * 0.5)],
    feet: [[95, ANKLE - hop], [105, ANKLE - hop]],
    elbows: [-1, 1],
  };
};

/** Hiking: ground rising towards +x. */
const slopeY = (x: number) => FLOOR - 0.22 * (x - 100);
const onSlope = (p: P): P => [p[0], slopeY(p[0]) - 6 - (ANKLE - p[1])];
const hikeWalk = (p: Pose): Pose => ({ ...p, hip: off(p.hip, 0, 4), feet: [onSlope(p.feet[0]), onSlope(p.feet[1])] });

/** Swimming (freestyle): body flat, face down, head towards +x. */
const swimSh: P = [150, 120];
const swim = (deg: number): Pose => {
  // arm sweep angle: 0 = reaching forward, 90 = pulling under the chest, 180 = finishing at the hip, 270 = recovering over the water
  const arm = (a: number): P => {
    const r = a > 180 ? 34 : 54;
    const p = around(swimSh, r, a, a > 180 ? 30 : 54);
    return a > 180 ? off(p, 0, -4) : p;
  };
  const kick = Math.sin(rad(deg * 2));
  return {
    hip: [100, 121],
    torso: 90,
    head: 0,
    hands: [arm(deg % 360), arm((deg + 180) % 360)],
    feet: [[24, 120 + 7 * kick], [24, 121 - 7 * kick]],
    elbows: [deg % 360 > 180 ? 1 : -1, (deg + 180) % 360 > 180 ? 1 : -1],
    footTilt: 85,
  };
};

export const GROUP5: Record<string, FigureDef> = {
  // ===== core =====
  lying_leg_raise: {
    poses: [
      { hip: [110, 180], torso: -90, hands: [[112, 184], [110, 184]], elbows: 1, feet: [[187, 176], [185, 176]] },
      { hip: [110, 180], torso: -90, hands: [[112, 184], [110, 184]], elbows: 1, feet: [[164, 126], [162, 126]] },
      { hip: [110, 180], torso: -90, hands: [[112, 184], [110, 184]], elbows: 1, feet: [[118, 104], [116, 104]] },
    ],
  },
  russian_twist: {
    poses: [
      { hip: [100, 178], torso: -38, head: 10, hands: [[104, 140], [102, 140]], feet: [[150, 160], [146, 158]] },
      { hip: [100, 178], torso: -42, head: 25, hands: [[112, 178], [108, 176]], feet: [[148, 158], [144, 156]] },
    ],
  },
  ab_wheel: {
    gear: [{ k: 'attached', to: 'hands', draw: (at) => [dot(at, 11, 'gear', false), dot(at, 3, 'gear')] }],
    poses: [
      { hip: [94, 138], torso: 72, hands: [[150, 177], [150, 177]], feet: [[55, 180], [52, 180]], footTilt: 30 },
      { hip: [128, 166], torso: 86, hands: [[232, 177], [232, 177]], feet: [[55, 180], [52, 180]], footTilt: 30 },
    ],
  },
  plank: {
    poses: [
      { hip: [100.8, 162.7], torso: 80, hands: [[176, 183], [172, 183]], feet: [[25, 176], [22, 176]], footTilt: 0 },
      { hip: [101, 160.8], torso: 81.5, hands: [[176, 183], [172, 183]], feet: [[25, 176], [22, 176]], footTilt: 0 },
    ],
  },
  side_plank: {
    view: 'front',
    poses: [
      { hip: [100, 142], torso: -65, hands: [[52, 188], [62, 54]], feet: [[168, 183], [172, 176]] },
      { hip: [100, 139], torso: -64, hands: [[52, 188], [63, 50]], feet: [[168, 183], [172, 176]] },
    ],
  },
  hollow_hold: {
    poses: [
      { hip: [100, 180], torso: -72, hands: [[0, 152], [2, 154]], feet: [[174, 155], [172, 156]] },
      { hip: [100, 180], torso: -70, hands: [[1, 148], [3, 150]], feet: [[175, 152], [173, 153]] },
    ],
  },
  pallof_press_cable: {
    scene: column(84, 82),
    gear: [{ k: 'cable', from: [84, 82], to: 'mid', handle: 'grip' }],
    poses: [
      { hip: [96, 112], torso: 4, hands: [[118, 84], [116, 84]], feet: [[110, ANKLE], [86, ANKLE]] },
      { hip: [96, 112], torso: 4, hands: [[152, 82], [150, 82]], feet: [[110, ANKLE], [86, ANKLE]] },
    ],
  },
  wood_chop_cable: {
    view: 'front',
    scene: column(28, 36),
    gear: [{ k: 'cable', from: [28, 36], to: 'mid', handle: 'grip' }],
    poses: [
      { hip: [100, 108], torso: -10, hands: [[60, 40], [64, 42]], feet: [[84, ANKLE], [116, ANKLE]] },
      { hip: [100, 114], torso: 20, hands: [[124, 112], [128, 114]], feet: [[84, ANKLE], [116, ANKLE]] },
    ],
  },
  mountain_climber: {
    loop: 'cycle',
    ms: 340,
    poses: [
      { hip: [93, 146], torso: 70, hands: [[140, 183], [138, 183]], feet: [[98, 170], [26, 177]], footTilt: 20 },
      { hip: [93, 146], torso: 70, hands: [[140, 183], [138, 183]], feet: [[26, 177], [98, 170]], footTilt: 20 },
    ],
  },
  dead_bug: {
    poses: [
      { ...supine, hands: [[0, 170], [52, 126]], feet: [[138, 140], [176, 168]] },
      { ...supine, hands: [[54, 126], [50, 126]], feet: [[140, 140], [136, 140]] },
      { ...supine, hands: [[54, 126], [0, 170]], feet: [[176, 168], [136, 140]] },
    ],
  },

  // ===== Olympic lifts =====
  clean_barbell: {
    loop: 'cycle',
    ms: 700,
    gear: [{ k: 'barbell', plate: 17 }],
    poses: [lift.setup, lift.hang, lift.extension, lift.squatRack, lift.standRack],
  },
  power_clean_barbell: {
    loop: 'cycle',
    ms: 700,
    gear: [{ k: 'barbell', plate: 17 }],
    poses: [lift.setup, lift.hang, lift.extension, lift.powerRack, lift.standRack],
  },
  hang_clean_barbell: {
    loop: 'cycle',
    ms: 700,
    gear: [{ k: 'barbell', plate: 17 }],
    poses: [stand({ hands: bar([104, 108]) }), lift.hang, lift.extension, lift.powerRack, lift.standRack],
  },
  clean_and_jerk_barbell: {
    loop: 'cycle',
    ms: 700,
    gear: [{ k: 'barbell', plate: 17 }],
    poses: [lift.setup, lift.extension, lift.squatRack, lift.standRack, lift.dipRack, jerkSplit],
  },
  snatch_barbell: {
    loop: 'cycle',
    ms: 700,
    gear: [{ k: 'barbell', plate: 17 }],
    poses: [lift.snatchSetup, lift.hang, lift.extension, lift.squatOver, lift.standOver],
  },
  power_snatch_barbell: {
    loop: 'cycle',
    ms: 700,
    gear: [{ k: 'barbell', plate: 17 }],
    poses: [lift.snatchSetup, lift.hang, lift.extension, lift.powerOver, lift.standOver],
  },
  thruster_barbell: {
    gear: [{ k: 'barbell', plate: 17 }],
    poses: [lift.squatRack, lift.standOver],
  },
  kettlebell_swing: {
    gear: [{ k: 'kettlebell' }],
    poses: [
      { hip: [80, 112], torso: 62, hands: [[98, 132], [96, 132]], feet: [[106, ANKLE], [100, ANKLE]] },
      stand({ hands: [[150, 62], [148, 62]], feet: [[106, ANKLE], [100, ANKLE]] }),
    ],
  },
  turkish_get_up_kettlebell: {
    ms: 800,
    gear: [{ k: 'kettlebell', only: 0 }],
    poses: [
      { ...supine, hands: [[52, 124], [78, 183]], feet: [[130, ANKLE], [176, 180]] },
      { hip: [100, 180], torso: -45, hands: [[66, 89], [40, 183]], feet: [[132, ANKLE], [176, 180]], elbows: [-1, 1] },
      { hip: [100, 180], torso: -22, hands: [[83, 76], [62, 183]], feet: [[134, ANKLE], [176, 180]] },
      { hip: [100, 160], torso: -50, hands: [[62, 72], [66, 183]], feet: [[136, ANKLE], [174, 180]] },
      { hip: [100, 140], torso: 0, hands: [[102, 36], [100, 104]], feet: [[136, ANKLE], [62, 180]], footTilt: 0 },
      stand({ hands: [[101, 0], [99, 106]] }),
    ],
  },
  farmers_walk_dumbbell: {
    loop: 'cycle',
    ms: 420,
    gear: [{ k: 'dumbbell' }],
    poses: gait(walkContact(), walkPassing()).map((p) => ({ ...p, hands: [off(p.hip, 3, 5), off(p.hip, -1, 5)] as const })),
  },

  // ===== conditioning =====
  burpee: {
    loop: 'cycle',
    ms: 480,
    poses: [
      stand(),
      { hip: [92, 150], torso: 65, hands: [[140, 183], [138, 183]], feet: [[104, ANKLE], [100, ANKLE]] },
      { hip: [91, 147.5], torso: 67, hands: [[140, 183], [138, 183]], feet: [[18, 178], [16, 178]] },
      { hip: [92, 150], torso: 65, hands: [[140, 183], [138, 183]], feet: [[104, ANKLE], [100, ANKLE]] },
      { hip: [100, 92], torso: 0, hands: [[103, -10], [99, -10]], feet: [[104, 172], [100, 172]], footTilt: 40 },
    ],
  },
  battle_ropes: {
    loop: 'cycle',
    ms: 300,
    scene: [post([214, 176], [214, 188], 6)],
    gear: [
      { k: 'attached', to: 'hand1', draw: wave([214, 180], 'far') },
      { k: 'attached', to: 'hand0', draw: wave([214, 180], 'gear') },
    ],
    poses: [
      { hip: [94, 124], torso: 30, hands: [[136, 112], [136, 146]], feet: [[110, ANKLE], [90, ANKLE]] },
      { hip: [94, 124], torso: 30, hands: [[136, 146], [136, 112]], feet: [[110, ANKLE], [90, ANKLE]] },
    ],
  },
  sled_push: {
    loop: 'cycle',
    ms: 380,
    scene: [post([180, 102], [180, 176], 5), poly([[150, 176], [214, 176], [220, 186], [150, 186]], 'scene'), rect([196, 166], 30, 14, 0, 'scene')],
    poses: gait(
      { hip: [96, 128], torso: 62, hands: [[178, 108], [178, 112]], feet: [[38, 176], [96, 172]], footTilt: 30 },
      { hip: [96, 126], torso: 62, hands: [[178, 108], [178, 112]], feet: [[66, 182], [78, 160]], footTilt: 30 },
    ),
  },
  dead_hang: {
    scene: pullupBar([100, 22]),
    floor: false,
    poses: [
      { hip: [100, 130], torso: 0, hands: [[101, 23], [99, 23]], feet: [[98, 207], [96, 206]], knees: -1 },
      { hip: [100, 131.5], torso: 1, hands: [[101, 23], [99, 23]], feet: [[99, 208], [97, 207]], knees: -1 },
    ],
  },
  jump_rope: {
    view: 'front',
    loop: 'cycle',
    ms: 120,
    gear: [{ k: 'attached', to: 'hand0', draw: ropeDraw }],
    poses: eight.map(ropePose),
  },
  ski_erg: {
    scene: [post([150, 4], [150, FLOOR], 7), rect([150, 150], 16, 40, 0, 'scene')],
    gear: [{ k: 'cable', from: [144, 10], to: 'mid', handle: 'grip' }],
    poses: [
      { hip: [100, 104], torso: -4, hands: [[118, 6], [116, 6]], feet: feetFlat },
      { hip: [86, 128], torso: 48, hands: [[118, 148], [116, 148]], feet: [[104, ANKLE], [100, ANKLE]] },
    ],
  },

  // ===== cardio =====
  running: { loop: 'cycle', ms: 220, poses: RUN },
  running_treadmill: {
    loop: 'cycle',
    ms: 220,
    floor: false,
    scene: [
      poly([[20, 188], [168, 188], [176, 198], [20, 198]], 'scene'),
      line([10, 201], [196, 201], 2.5, 'floor'),
      post([170, 190], [178, 92], 5),
      post([178, 92], [192, 84], 6),
      post([150, 112], [178, 112], 4),
    ],
    poses: RUN,
  },
  walking: { loop: 'cycle', ms: 420, poses: gait(walkContact(), walkPassing()) },
  hiking: {
    loop: 'cycle',
    ms: 460,
    floor: false,
    scene: [line([20, slopeY(20) + 1], [190, slopeY(190) + 1], 2.5, 'floor')],
    gear: [
      {
        k: 'attached',
        to: 'hand0',
        draw: (at) => [line(at, [at[0] + 10, slopeY(at[0] + 10)], 2.5, 'gear')],
      },
      {
        k: 'attached',
        to: 'hand0',
        draw: (_at, pose) => {
          const sh = shoulderOf(pose);
          const r = rad(pose.torso);
          const back: P = [-Math.cos(r), -Math.sin(r)];
          const c = off(sh, back[0] * 12 - Math.sin(r) * 14, back[1] * 12 + Math.cos(r) * 14);
          return [rect(c, 12, 30, pose.torso, 'gear')];
        },
      },
    ],
    poses: gait(walkContact(8), walkPassing(8)).map(hikeWalk),
  },
  cycling: {
    loop: 'cycle',
    ms: 160,
    scene: [
      dot([58, 166], 21, 'scene', false),
      dot([146, 166], 21, 'scene', false),
      line([58, 166], [100, 160], 3, 'scene'),
      line([100, 160], [88, 108], 3, 'scene'),
      line([88, 108], [134, 112], 3, 'scene'),
      line([134, 112], [146, 166], 3, 'scene'),
      line([134, 112], [138, 92], 3, 'scene'),
      pad([82, 106], [98, 106], 5),
      post([58, 166], [88, 108], 3),
    ],
    gear: [pedalArm(0), pedalArm(180)],
    poses: eight.map((d) => ride(d)),
  },
  cycling_indoor: {
    loop: 'cycle',
    ms: 160,
    scene: [
      post([56, FLOOR - 2], [160, FLOOR - 2], 5),
      post([76, FLOOR - 2], [100, 160], 4),
      post([100, 160], [88, 108], 5),
      post([100, 160], [142, 150], 4),
      post([144, FLOOR - 2], [134, 112], 5),
      post([134, 112], [138, 92], 4),
      pad([132, 92], [146, 92], 5),
      dot([142, 152], 15, 'scene', false),
      pad([82, 106], [98, 106], 5),
    ],
    gear: [pedalArm(0), pedalArm(180)],
    poses: eight.map((d) => ride(d, [92, 104], 44, [[140, 92], [140, 92]])),
  },
  assault_bike: {
    loop: 'cycle',
    ms: 180,
    scene: [
      post([56, FLOOR - 2], [176, FLOOR - 2], 5),
      post([70, FLOOR - 2], [100, 160], 4),
      post([100, 160], [88, 108], 5),
      post([100, 160], [154, 150], 4),
      dot([154, 150], 24, 'scene', false),
      dot([154, 150], 6, 'scene'),
      line([142, 129], [166, 171], 2, 'scene'),
      line([130, 150], [178, 150], 2, 'scene'),
      line([142, 171], [166, 129], 2, 'scene'),
      pad([82, 106], [98, 106], 5),
    ],
    gear: [
      pedalArm(0),
      pedalArm(180),
      { k: 'attached', to: 'hand1', draw: (at) => [line(at, [136, 156], 4, 'far')] },
      { k: 'attached', to: 'hand0', draw: (at) => [line(at, [136, 156], 4, 'gear')] },
    ],
    poses: eight.map((d) => ride(d, [92, 104], 30, [off([124, 96], 12 * Math.cos(rad(d)), 0), off([124, 96], -12 * Math.cos(rad(d)), 0)])),
  },
  rowing_machine: {
    loop: 'cycle',
    ms: 520,
    scene: [post([28, 176], [184, 176], 5), post([34, 176], [34, FLOOR], 4), post([178, 176], [178, FLOOR], 4), dot([180, 150], 15, 'scene'), post([150, 176], [146, 156], 4)],
    gear: [
      { k: 'cable', from: [168, 150], to: 'mid', handle: 'grip' },
      { k: 'attached', to: 'feet', draw: (_at, pose) => [pad(off(pose.hip, -10, 10), off(pose.hip, 10, 10), 6)] },
    ],
    poses: [
      { hip: [106, 162], torso: 26, hands: [[160, 150], [158, 150]], feet: [[148, 162], [146, 162]] },
      { hip: [86, 162], torso: 8, hands: [[140, 144], [138, 144]], feet: [[148, 162], [146, 162]] },
      { hip: [72, 162], torso: -22, hands: [[100, 136], [98, 136]], feet: [[148, 162], [146, 162]] },
      { hip: [74, 162], torso: 18, hands: [[132, 148], [130, 148]], feet: [[148, 162], [146, 162]] },
    ],
  },
  elliptical_trainer: {
    loop: 'cycle',
    ms: 260,
    scene: [post([50, FLOOR - 2], [170, FLOOR - 2], 6), post([156, FLOOR - 2], [150, 70], 6), post([144, 66], [162, 62], 6), post([100, 172], [150, 176], 3)],
    gear: [
      { k: 'attached', to: 'hand1', draw: (at) => [line(at, [150, 150], 4, 'far')] },
      { k: 'attached', to: 'foot0', draw: (at) => [line(off(at, -8, 7), off(at, 10, 7), 4, 'gear')] },
      { k: 'attached', to: 'hand0', draw: (at) => [line(at, [150, 150], 4, 'gear')] },
    ],
    poses: eight.map((d) => ({
      hip: [94, 100] as P,
      torso: 8,
      hands: [off([118, 96], -10 * Math.cos(rad(d)), 0), off([118, 96], 10 * Math.cos(rad(d)), 0)] as const,
      feet: [around([100, 166], 20, d, 6), around([100, 166], 20, d + 180, 6)] as const,
    })),
  },
  stair_climber: {
    loop: 'cycle',
    ms: 420,
    scene: [
      poly([[60, FLOOR], [60, 172], [112, 172], [112, 156], [134, 156], [134, 140], [156, 140], [156, FLOOR]], 'scene'),
      post([140, 140], [140, 96], 5),
      post([118, 96], [146, 96], 5),
    ],
    poses: [
      { hip: [96, 96], torso: 8, hands: [[124, 96], [122, 96]], feet: [[122, 150], [100, 166]] },
      { hip: [96, 94], torso: 8, hands: [[124, 96], [122, 96]], feet: [[118, 156], [114, 138]] },
      { hip: [96, 96], torso: 8, hands: [[124, 96], [122, 96]], feet: [[100, 166], [122, 150]] },
      { hip: [96, 94], torso: 8, hands: [[124, 96], [122, 96]], feet: [[114, 138], [118, 156]] },
    ],
  },
  swimming: {
    loop: 'cycle',
    ms: 300,
    floor: false,
    scene: [line([0, 110], [230, 110], 2, 'scene'), line([30, 103], [60, 103], 2, 'scene'), line([150, 101], [190, 101], 2, 'scene')],
    poses: [0, 90, 180, 270].map(swim),
  },
};

