// Chest exercises and the first back exercises (deadlifts and rows).

import { skeleton, type FigureDef, type P, type Pose, type Shape } from '../engine';
import { ANKLE, FLOOR, adjustable, bench, box, column, dipBars, dot, line, pad, post, poly, rect, seat, shoulderOf, stand } from '../kit';

const at = (p: P, dx: number, dy: number): P => [p[0] + dx, p[1] + dy];
const rad = (d: number) => (d * Math.PI) / 180;
/** Point along a torso-style direction (0 = up, 90 = +x). */
const along = (p: P, deg: number, d: number): P => [p[0] + Math.sin(rad(deg)) * d, p[1] - Math.cos(rad(deg)) * d];

/** A point in the torso's frame: `a` from the shoulder towards the hips, `c` out from the chest. */
function cp(p: { hip: P; torso: number }, a: number, c: number): P {
  const sh = shoulderOf(p);
  const up: P = [Math.sin(rad(p.torso)), -Math.cos(rad(p.torso))];
  return [sh[0] - a * up[0] - c * up[1], sh[1] - a * up[1] + c * up[0]];
}

// ---------- lying on a flat bench ----------

const LY = { hip: [122, 141] as P, torso: -90 };
const LS = shoulderOf(LY); // [72, 141]
const LFEET: [P, P] = [[156, ANKLE], [150, ANKLE]];
const lie = (hand: P, o: Partial<Pose> = {}): Pose => ({ ...LY, hands: [hand, hand], feet: LFEET, ...o });
const flat = bench(60, 150, 153);

/** Two Smith machine rails behind the bar at x. */
const smith = (x: number): Shape[] => [post([x - 3, 26], [x - 3, FLOOR], 3), post([x + 4, 26], [x + 4, FLOOR], 3), post([x - 10, 26], [x + 11, 26], 4)];

// ---------- incline bench ----------

const IN = { hip: [108, 141] as P, torso: -50 };
const IS = shoulderOf(IN);
const IFEET: [P, P] = [[140, ANKLE], [134, ANKLE]];
const incl = adjustable(100, 138, 150, [100, 150], -50);
const inc = (hand: P, o: Partial<Pose> = {}): Pose => ({ ...IN, hands: [hand, hand], feet: IFEET, ...o });

// ---------- decline bench ----------

const DE = { hip: [120, 126] as P, torso: -110 };
const DS = shoulderOf(DE);
const DFEET: [P, P] = [[154, 156], [150, 158]];
const decl: Shape[] = [
  pad(along(at(DE.hip, 4, 11), -110, -14), along(at(DE.hip, 4, 11), -110, 72), 9),
  post([80, 152], [80, FLOOR]),
  post([130, 140], [130, FLOOR]),
  post([130, 150], [160, 150], 4),
  dot([162, 152], 6, 'scene'),
  post([68, FLOOR], [142, FLOOR], 5),
];
const dec = (hand: P, o: Partial<Pose> = {}): Pose => ({ ...DE, hands: [hand, hand], feet: DFEET, knees: 1, ...o });

// ---------- machines ----------

/** A machine handle: a grip at the hands on a lever swinging from `pivot`. */
const lever = (pivot: P, vertical = true): FigureDef['gear'] => [
  {
    k: 'attached',
    to: 'hands',
    draw: (h) => [line(pivot, h, 4, 'gear'), vertical ? rect(h, 5, 16, 0) : rect(h, 16, 5, 0), dot(pivot, 3.5)],
  },
];

const SEATED = { hip: [96, 133] as P, torso: -8 };
const SS = shoulderOf(SEATED);
const INM = { hip: SEATED.hip, torso: -24 };
const sitFeet: [P, P] = [[128, ANKLE], [124, ANKLE]];
const backPad = (hip: P, torso: number, n = 58): Shape => pad(along(at(hip, -12 * Math.cos(rad(torso)), 12 * Math.sin(rad(torso)) - 2), torso, 0), along(at(hip, -12 * Math.cos(rad(torso)), 12 * Math.sin(rad(torso))), torso, n), 9);

// ---------- front view: lying (seen from above) and seated ----------

const topBench: Shape[] = [rect([100, 104], 30, 128, 0, 'scene')];
const topFeet: [P, P] = [[92, ANKLE], [108, ANKLE]];
const SEATF = { hip: [100, 128] as P, torso: 0 };
const seatFeet: [P, P] = [[82, ANKLE], [118, ANKLE]];
const seatFront: Shape[] = [rect([100, 80], 40, 96, 0, 'scene'), rect([100, 135], 50, 9, 0, 'scene'), post([100, 135], [100, FLOOR], 5), post([80, FLOOR], [120, FLOOR], 5)];

// ---------- planks (push-ups) ----------

/** A straight body from the ankle at `deg` above horizontal, hands at `hand`. */
function plank(ankle: P, deg: number, hand: P, o: Partial<Pose> = {}): Pose {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  const hip: P = [ankle[0] + 78 * c, ankle[1] - 78 * s];
  return { hip, torso: 90 - deg, hands: [hand, hand], feet: [ankle, at(ankle, -2, 0)], ...o };
}
const PU_TOP = plank([40, 177], 22, [161, 184]);
const PU_BOT = plank([40, 177], 5, [161, 184]);
/** A weight plate lying on the upper back. */
const plateOnBack: FigureDef['gear'] = [
  {
    k: 'attached',
    to: 'feet',
    draw: (_a, p) => {
      const mid = along(p.hip, p.torso, 30);
      const back = along(mid, p.torso - 90, 12);
      return [rect(back, 26, 5, p.torso - 90, 'gear')];
    },
  },
];

// ---------- dips ----------

const BAR: P = [100, 98];
function dip(sh: P, torso: number, o: Partial<Pose> = {}): Pose {
  const hip = along(sh, torso, -50);
  return { hip, torso, hands: [[100, 94], [100, 94]], feet: [at(hip, -24, 70), at(hip, -28, 68)], knees: 1, ...o };
}
const DIP_TOP = dip([108, 40], 25);
const DIP_BOT = dip([126, 68], 36);
const dipScene = dipBars(BAR);
const beltWeight: FigureDef['gear'] = [
  {
    k: 'attached',
    to: 'feet',
    draw: (_a, p) => {
      const front = along(p.hip, p.torso, 2);
      const w = at(front, 6, 30);
      return [line(at(front, 4, 4), w, 1.6, 'gear'), dot(w, 9, 'gear', false), dot(w, 2.5, 'gear')];
    },
  },
];
const kneePad: FigureDef['gear'] = [
  {
    k: 'attached',
    to: 'feet',
    draw: (_a, p) => {
      const k = skeleton(p).knee[0];
      return [line(at(k, -16, 7), at(k, 8, 7), 7, 'scene'), line(at(k, -4, 8), [84, FLOOR], 3, 'scene')];
    },
  },
];
const assistLow = (o: Pose): Pose => {
  const hip = o.hip;
  return { ...o, feet: [at(hip, -40, 36), at(hip, -44, 34)], knees: 1 };
};

// ---------- deadlifts and rows ----------

const DL_TOP = stand({ hands: [[103, 110], [103, 110]] });
/** Full-size plates (radius 20) put the bar where the hands can reach it. */
const BIG = 20;
const DL_BOT: Pose = { hip: [72, 124], torso: 74, hands: [[113, 165], [113, 165]], feet: [[102, ANKLE], [98, ANKLE]] };

const ROW = { hip: [82, 118] as P, torso: 70 };
const RS = shoulderOf(ROW);
const rowFeet: [P, P] = [[100, ANKLE], [96, ANKLE]];
const row = (hand: P, o: Partial<Pose> = {}): Pose => ({ ...ROW, hands: [hand, hand], feet: rowFeet, ...o });

const PEN = { hip: [98, 117] as P, torso: 86 };
const PS = shoulderOf(PEN);
// Feet under the bar (midfoot), so the shins stay near vertical.
const PEN_FEET: [P, P] = [[128, ANKLE], [124, ANKLE]];

const TB = { hip: [84, 124] as P, torso: 52 };
const TS = shoulderOf(TB);
const TPIV: P = [26, 184];
const tbar: FigureDef['gear'] = [
  {
    k: 'attached',
    to: 'hands',
    draw: (h) => {
      const d = [h[0] - TPIV[0], h[1] - TPIV[1]];
      const n = Math.hypot(d[0], d[1]);
      const end: P = [h[0] + (d[0] / n) * 14, h[1] + (d[1] / n) * 14];
      return [line(TPIV, end, 3.5, 'gear'), dot(end, 13, 'gear', false), dot(end, 3), rect(h, 5, 12, 0)];
    },
  },
];

// Seated cable row: low seat, feet on a footplate, pulley in front.
const SR = { hip: [88, 154] as P };
const srFeet: [P, P] = [[138, 156], [134, 158]];
const srScene: Shape[] = [...column(184, 150), pad([40, 162], [112, 162], 9), post([60, 162], [60, FLOOR]), post([100, 162], [100, FLOOR]), post([148, 142], [148, 174], 5), post([148, 174], [148, FLOOR], 3)];

// Machine row: chest pad in front, handles on a lever.
const MR = { hip: [94, 133] as P, torso: 0 };
const MS = shoulderOf(MR);

// Chest supported row: prone on an incline bench.
const CS = { hip: [88, 120] as P, torso: 48 };
const CSS = shoulderOf(CS);

export const GROUP1: Record<string, FigureDef> = {
  // ---------- presses ----------
  bench_press_barbell: {
    scene: flat,
    gear: [{ k: 'barbell' }],
    poses: [lie(cp(LY, 2, 54)), lie(cp(LY, 22, 12))],
  },
  bench_press_dumbbell: {
    scene: flat,
    gear: [{ k: 'dumbbell' }],
    poses: [lie(cp(LY, 2, 54)), lie(cp(LY, 20, 5))],
  },
  bench_press_smith_machine: {
    scene: [...smith(cp(LY, 14, 0)[0]), ...flat],
    gear: [{ k: 'barbell' }],
    poses: [lie(cp(LY, 14, 52)), lie(cp(LY, 14, 13))],
  },
  bench_press_cable: {
    scene: [...column(LS[0] + 14, 176), ...flat],
    gear: [{ k: 'cable', from: [LS[0] + 14, 176], handle: 'grip' }],
    poses: [lie(cp(LY, 4, 54)), lie(cp(LY, 20, 10))],
  },
  incline_bench_press_barbell: {
    scene: incl,
    gear: [{ k: 'barbell' }],
    poses: [inc(at(IS, 5, -54)), inc(cp(IN, 14, 12))],
  },
  incline_bench_press_dumbbell: {
    scene: incl,
    gear: [{ k: 'dumbbell' }],
    poses: [inc(at(IS, 5, -54)), inc(cp(IN, 14, 5))],
  },
  incline_bench_press_smith_machine: {
    scene: [...smith(cp(IN, 10, 30)[0]), ...incl],
    gear: [{ k: 'barbell' }],
    poses: [inc([cp(IN, 10, 30)[0], cp(IN, 0, 54)[1] + 2]), inc([cp(IN, 10, 30)[0], cp(IN, 14, 12)[1] - 2])],
  },
  decline_bench_press_barbell: {
    scene: decl,
    gear: [{ k: 'barbell' }],
    poses: [dec(at(DS, 12, -53)), dec(cp(DE, 24, 12))],
  },
  decline_bench_press_dumbbell: {
    scene: decl,
    gear: [{ k: 'dumbbell' }],
    poses: [dec(at(DS, 12, -53)), dec(cp(DE, 22, 5))],
  },
  close_grip_bench_press_barbell: {
    scene: flat,
    gear: [{ k: 'barbell', plate: 12 }],
    poses: [lie(cp(LY, 4, 54)), lie(cp(LY, 27, 12))],
  },
  floor_press_barbell: {
    gear: [{ k: 'barbell' }],
    poses: [
      { hip: [122, 179], torso: -90, hands: [[75, 125], [75, 125]], feet: [[150, ANKLE], [146, ANKLE]], knees: 1 },
      { hip: [122, 179], torso: -90, hands: [[98, 153], [98, 153]], feet: [[150, ANKLE], [146, ANKLE]], knees: 1 },
    ],
  },
  chest_press_machine: {
    scene: [post([70, 30], [70, FLOOR], 5), ...seat(80, 118, 142), backPad(SEATED.hip, SEATED.torso)],
    gear: lever([122, 26]),
    poses: [
      { ...SEATED, hands: [cp(SEATED, 12, 18), cp(SEATED, 12, 18)], feet: sitFeet },
      { ...SEATED, hands: [cp(SEATED, 8, 54), cp(SEATED, 8, 54)], feet: sitFeet },
    ],
  },
  incline_chest_press_machine: {
    scene: [post([62, 30], [62, FLOOR], 5), ...seat(80, 118, 142), backPad(SEATED.hip, -24)],
    gear: lever([128, 14]),
    poses: [
      { hip: SEATED.hip, torso: -24, hands: [cp(INM, 12, 18), cp(INM, 12, 18)], feet: sitFeet },
      { hip: SEATED.hip, torso: -24, hands: [cp(INM, 4, 54), cp(INM, 4, 54)], feet: sitFeet },
    ],
  },

  // ---------- flys ----------
  chest_fly_dumbbell: {
    view: 'front',
    floor: false,
    scene: topBench,
    gear: [{ k: 'dumbbell' }],
    poses: [stand({ hands: [[95, 66], [105, 66]], feet: topFeet }), stand({ hands: [[34, 70], [166, 70]], feet: topFeet, elbows: [1, -1] })],
  },
  incline_chest_fly_dumbbell: {
    view: 'front',
    scene: seatFront,
    gear: [{ k: 'dumbbell' }],
    poses: [
      { ...SEATF, hands: [[95, 76], [105, 76]], feet: seatFeet },
      { ...SEATF, hands: [[36, 100], [164, 100]], feet: seatFeet, elbows: [1, -1] },
    ],
  },
  chest_fly_machine: {
    view: 'front',
    scene: [...seatFront, post([26, 26], [26, FLOOR], 5), post([174, 26], [174, FLOOR], 5), post([26, 26], [174, 26], 4)],
    gear: [
      { k: 'attached', to: 'hand0', draw: (h) => [line([88, 26], at(h, 0, -6), 3), rect(at(h, 0, 8), 7, 30, 0), dot([88, 26], 3.5)] },
      { k: 'attached', to: 'hand1', draw: (h) => [line([112, 26], at(h, 0, -6), 3), rect(at(h, 0, 8), 7, 30, 0), dot([112, 26], 3.5)] },
    ],
    poses: [
      { ...SEATF, hands: [[58, 51], [142, 51]], feet: seatFeet, elbows: [1, -1] },
      { ...SEATF, hands: [[93, 52], [107, 52]], feet: seatFeet, elbows: [1, -1] },
    ],
  },
  cable_crossover: {
    view: 'front',
    scene: [...column(22, 30), post([178, 24], [178, FLOOR], 6), rect([187, FLOOR - 22], 12, 30, 0, 'scene')],
    gear: [
      { k: 'cable', from: [22, 30], to: 0 },
      { k: 'cable', from: [178, 30], to: 1 },
    ],
    poses: [
      stand({ hip: [100, 106], torso: 0, hands: [[40, 72], [160, 72]], feet: [[90, ANKLE], [110, ANKLE]], elbows: [1, -1] }),
      stand({ hip: [100, 106], torso: 0, hands: [[96, 116], [104, 116]], feet: [[90, ANKLE], [110, ANKLE]] }),
    ],
  },
  pullover_dumbbell: {
    scene: flat,
    gear: [{ k: 'dumbbell', only: 0 }],
    poses: [lie(at(LS, 4, -54), { elbows: 1 }), lie(at(LS, -50, 14), { elbows: 1 })],
  },

  // ---------- push-ups and dips ----------
  push_up: {
    poses: [PU_TOP, PU_BOT],
  },
  push_up_weighted: {
    gear: plateOnBack,
    poses: [PU_TOP, PU_BOT],
  },
  incline_push_up: {
    scene: [box(136, 176, 146)],
    poses: [plank([40, 177], 43, [148, 141]), plank([40, 177], 29, [148, 141])],
  },
  decline_push_up: {
    scene: [box(18, 62, 120)],
    poses: [plank([40, 114], -7, [166, 184]), plank([40, 114], -21, [166, 184])],
  },
  chest_dip: {
    scene: dipScene,
    poses: [DIP_TOP, DIP_BOT],
  },
  chest_dip_weighted: {
    scene: dipScene,
    gear: beltWeight,
    poses: [DIP_TOP, DIP_BOT],
  },
  chest_dip_assisted: {
    scene: dipScene,
    gear: kneePad,
    poses: [assistLow(DIP_TOP), assistLow(DIP_BOT)],
  },

  // ---------- deadlifts ----------
  deadlift_barbell: {
    gear: [{ k: 'barbell', plate: BIG }],
    poses: [DL_BOT, DL_TOP],
  },
  deadlift_dumbbell: {
    gear: [{ k: 'dumbbell' }],
    poses: [{ ...DL_BOT, hands: [[114, 166], [110, 166]] }, stand({ hands: [[103, 110], [99, 110]] })],
  },
  deadlift_trap_bar: {
    gear: [
      {
        k: 'attached',
        to: 'hands',
        draw: (h) => [poly([at(h, -26, 0), at(h, -16, -6), at(h, 16, -6), at(h, 26, 0), at(h, 16, 6), at(h, -16, 6)], 'gear', false), dot(h, BIG, 'gear', false), dot(h, 3)],
      },
    ],
    poses: [
      { hip: [78, 142], torso: 52, hands: [[106, 165], [106, 165]], feet: [[102, ANKLE], [98, ANKLE]] },
      stand({ hands: [[100, 110], [100, 110]] }),
    ],
  },
  sumo_deadlift_barbell: {
    view: 'front',
    gear: [{ k: 'barbell' }],
    poses: [
      { hip: [100, 160], torso: 0, hands: [[92, 166], [108, 166]], feet: [[68, ANKLE], [132, ANKLE]] },
      stand({ hip: [100, 108], hands: [[92, 112], [108, 112]], feet: [[70, ANKLE], [130, ANKLE]] }),
    ],
  },
  rack_pull_barbell: {
    scene: [post([128, 40], [128, FLOOR], 4), post([136, 40], [136, FLOOR], 4), post([104, 162], [136, 162], 4)],
    gear: [{ k: 'barbell', plate: BIG }],
    poses: [{ hip: [84, 122], torso: 45, hands: [[112, 141], [112, 141]], feet: [[100, ANKLE], [96, ANKLE]] }, DL_TOP],
  },

  // ---------- rows ----------
  bent_over_row_barbell: {
    gear: [{ k: 'barbell' }],
    poses: [row(at(RS, -3, 54)), row(at(RS, -30, 22))],
  },
  bent_over_row_dumbbell: {
    gear: [{ k: 'dumbbell' }],
    poses: [row(at(RS, -3, 54)), row(at(RS, -32, 20))],
  },
  pendlay_row_barbell: {
    gear: [{ k: 'barbell', plate: BIG }],
    poses: [
      { ...PEN, hands: [[PS[0] - 1, FLOOR - BIG], [PS[0] - 1, FLOOR - BIG]], feet: PEN_FEET },
      { ...PEN, hands: [at(PS, -14, 22), at(PS, -14, 22)], feet: PEN_FEET },
    ],
  },
  t_bar_row: {
    gear: tbar,
    poses: [
      { ...TB, hands: [at(TS, 2, 54), at(TS, 2, 54)], feet: [[104, ANKLE], [100, ANKLE]] },
      { ...TB, hands: [at(TS, -10, 28), at(TS, -10, 28)], feet: [[104, ANKLE], [100, ANKLE]] },
    ],
  },
  seated_row_cable: {
    scene: srScene,
    gear: [{ k: 'cable', from: [184, 150], handle: 'grip' }],
    poses: [
      { ...SR, torso: 22, hands: [at(shoulderOf({ hip: SR.hip, torso: 22 }), 54, 8), at(shoulderOf({ hip: SR.hip, torso: 22 }), 54, 8)], feet: srFeet },
      { ...SR, torso: -6, hands: [at(shoulderOf({ hip: SR.hip, torso: -6 }), 14, 26), at(shoulderOf({ hip: SR.hip, torso: -6 }), 14, 26)], feet: srFeet },
    ],
  },
  seated_row_machine: {
    scene: [...seat(78, 112, 142), pad([114, MS[1] + 10], [114, MS[1] + 40], 9), post([114, MS[1] + 25], [160, MS[1] + 25], 4), post([160, 40], [160, FLOOR], 5)],
    gear: lever([150, 34]),
    poses: [
      { ...MR, hands: [at(MS, 54, 6), at(MS, 54, 6)], feet: [[128, ANKLE], [124, ANKLE]] },
      { ...MR, hands: [at(MS, 12, 24), at(MS, 12, 24)], feet: [[128, ANKLE], [124, ANKLE]] },
    ],
  },
  chest_supported_row_dumbbell: {
    scene: [
      pad(along(at(CS.hip, 9, 9), 48, -20), along(at(CS.hip, 9, 9), 48, 38), 9),
      post(along(at(CS.hip, 9, 9), 48, 4), [along(at(CS.hip, 9, 9), 48, 4)[0], FLOOR]),
      post(along(at(CS.hip, 9, 9), 48, -20), [along(at(CS.hip, 9, 9), 48, 4)[0], 160], 4),
      post([along(at(CS.hip, 9, 9), 48, 4)[0] - 24, FLOOR], [along(at(CS.hip, 9, 9), 48, 4)[0] + 24, FLOOR], 5),
    ],
    gear: [{ k: 'dumbbell' }],
    poses: [
      { ...CS, hands: [at(CSS, 2, 54), at(CSS, -2, 54)], feet: [[72, ANKLE], [68, ANKLE]] },
      { ...CS, hands: [at(CSS, -14, 26), at(CSS, -18, 26)], feet: [[72, ANKLE], [68, ANKLE]] },
    ],
  },
};
