// Back and shoulder exercises.

import { skeleton, type FigureDef, type Gear, type P, type Pose, type Shape } from '../engine';
import { ANKLE, FLOOR, adjustable, bench, column, dot, line, pad, post, rect, seat, shoulderOf, stand } from '../kit';

const add = (a: P, dx: number, dy: number): P => [a[0] + dx, a[1] + dy];
/** A point on the torso: `along` from the hip towards the shoulder, `out` towards the chest. */
function onTorso(p: Pick<Pose, 'hip' | 'torso'>, along: number, out: number): P {
  const r = (p.torso * Math.PI) / 180;
  const up: P = [Math.sin(r), -Math.cos(r)];
  const fwd: P = [Math.cos(r), Math.sin(r)];
  return [p.hip[0] + up[0] * along + fwd[0] * out, p.hip[1] + up[1] * along + fwd[1] * out];
}
const both = (h: P): readonly [P, P] => [h, add(h, -3, 0)];

// ---------- lat pulldowns ----------

const pdSit = { hip: [100, 140] as const, torso: -12, feet: [[140, ANKLE], [135, ANKLE]] as const };
const pdSh = shoulderOf(pdSit);
const pdScene = (top: P): Shape[] => [
  ...seat(84, 118, 152),
  post([70, FLOOR], [70, top[1] - 6], 6),
  post([70, top[1] - 6], [top[0] + 4, top[1] - 6], 5),
  rect([58, FLOOR - 24], 14, 36, 0, 'scene'),
  pad([120, 129], [132, 129], 7),
  post([126, 129], [118, 152], 4),
];
const pulldown = (bottom: P, lean = -12, top: P = [97, 34]): Pose[] => {
  const end = { ...pdSit, torso: lean };
  const s = shoulderOf(end);
  return [
    { ...pdSit, hands: both(top), elbows: 1 },
    { ...end, hands: both(add(s, bottom[0], bottom[1])), elbows: -1 },
  ];
};

// ---------- pull-ups ----------

const BAR: P = [100, 22];
/** The bar end-on, drawn around the gripping hands. */
const barRing: Shape[] = [{ t: 'circle', at: BAR, r: 6, c: 'gear', fill: false, w: 2.5 }];
const frontBar: Shape[] = [post([40, 12], [40, FLOOR], 4), post([160, 12], [160, FLOOR], 4), line([34, 22], [166, 22], 4, 'gear')];
const puFront = (hipY: number, hx: number, fx = 9): Pose => ({
  hip: [100, hipY],
  torso: 0,
  hands: [[100 - hx, 23], [100 + hx, 23]],
  feet: [[100 - fx, hipY + 78], [100 + fx, hipY + 78]],
  elbows: [1, -1],
});
const puHang = puFront(124, 19);
const puTop = puFront(90, 19);
const chinHang: Pose = { hip: [97, 128], torso: -3, hands: [[100, 23], [100, 23]], feet: [[90, 196], [86, 194]], knees: -1 };
const chinTop: Pose = { hip: [96, 88], torso: -8, hands: [[100, 23], [100, 23]], feet: [[84, 158], [80, 156]], knees: -1, elbows: -1 };

/** A dumbbell hanging from a dip belt. */
const beltWeight = (front: boolean): FigureDef['gear'] => [
  {
    k: 'attached',
    to: 'feet',
    draw: (_at, pose) => {
      const h = pose.hip;
      const low: P = front ? add(h, 0, 40) : add(h, 10, 28);
      return [line(front ? add(h, -8, 0) : add(h, 4, -4), low, 1.6), line(front ? add(h, 8, 0) : add(h, 4, -4), low, 1.6), rect(add(low, 0, 6), 16, 10, 0, 'gear')];
    },
  },
];

/** Assisted pull-up machine: kneeling on a pad that pushes up. */
const assistGear: FigureDef['gear'] = [
  {
    k: 'attached',
    to: 'feet',
    draw: (_at, pose) => {
      const s = skeleton(pose);
      const k = s.knee[0];
      return [{ t: 'line', a: add(k, -16, 9), b: add(k, 8, 9), w: 8, c: 'scene' }, post(add(k, -4, 13), [k[0] - 4, FLOOR - 8], 5)];
    },
  },
];
const assistScene: Shape[] = [post([84, 14], [84, FLOOR], 5), post([70, FLOOR - 8], [130, FLOOR - 8], 5)];
const kneel = (hip: P, torso: number): Pose => ({ hip, torso, hands: [[100, 23], [100, 23]], feet: [[hip[0] - 40, hip[1] + 46], [hip[0] - 43, hip[1] + 44]], knees: 1, elbows: -1 });

// ---------- inverted row ----------

const chinScene: Shape[] = [post([86, 14], [86, FLOOR], 4)];
const bandGear: FigureDef['gear'] = [
  {
    k: 'attached',
    to: 'feet',
    draw: (at) => [
      { t: 'line', a: [97, 23], b: add(at, -5, 4), w: 3, c: 'hiFar' },
      { t: 'line', a: [103, 23], b: add(at, 5, 4), w: 3, c: 'hiFar' },
      { t: 'line', a: add(at, -5, 4), b: add(at, 5, 4), w: 3, c: 'hiFar' },
    ],
  },
];
const LEVER: P = [58, 30];
const leverGear: FigureDef['gear'] = [
  {
    k: 'attached',
    to: 'hands',
    draw: (at) => {
      const back: P = [LEVER[0] - (at[0] - LEVER[0]) * 0.35, LEVER[1] - (at[1] - LEVER[1]) * 0.35];
      return [line(LEVER, at, 4), line(LEVER, back, 4), dot(back, 9, 'gear', false), line(add(at, -4, 0), add(at, 6, 0), 4)];
    },
  },
];
const IR_BAR: P = [80, 104];
const irScene: Shape[] = [post([74, 96], [74, FLOOR], 5), post([70, 110], [80, 110], 3)];

// ---------- rows, hinges, shrugs ----------

const rowHip = { hip: [100, 104] as const, torso: 78 };
const rowSh = shoulderOf(rowHip);
const rowBase = { ...rowHip, feet: [[92, ANKLE], [62, 136]] as const, knees: [1, 1] as const };

const sapSh = shoulderOf({ hip: [96, 104], torso: 24 });

const BX_FEET: P = [62, 166];
const bxHip: P = [62 + 54, 166 - 54];
const bxPose = (torso: number): Pose => {
  const p = { hip: bxHip, torso };
  return { ...p, hands: both(onTorso(p, 50, 10)), feet: [BX_FEET, add(BX_FEET, -2, 0)], elbows: -1, footTilt: -10 };
};
const bxScene: Shape[] = [
  post([50, FLOOR], [150, FLOOR], 5),
  post([66, FLOOR], [66, 176], 4),
  pad([54, 176], [74, 168], 6),
  post([70, 172], [128, 112], 5),
  post([128, 112], [128, FLOOR], 5),
];
const bxPad: Shape[] = [{ t: 'circle', at: add(bxHip, 10, 6), r: 7, c: 'scene', fill: true }];

const gmPose = (torso: number, hipX: number, hipY: number): Pose => {
  const p = { hip: [hipX, hipY] as const, torso };
  return { ...p, hands: both(onTorso(p, 46, -9)), feet: [[100, ANKLE], [97, ANKLE]], elbows: 1, head: torso > 40 ? -20 : 0 };
};

/** Front view shrug: footTilt carries the shrug amount (0..1), drawn as traps rising beside the neck. */
const trapsGear: Gear = {
  k: 'attached',
  to: 'feet',
  draw: (_at, pose) => {
    const h = pose.footTilt ?? 0;
    const y = pose.hip[1] - 50;
    const x = pose.hip[0];
    const top = y - 3 - 12 * h;
    return [
      { t: 'poly', pts: [[x - 14, y - 2], [x - 3, top], [x - 3, y]], c: 'hi', fill: true, w: 3 },
      { t: 'poly', pts: [[x + 14, y - 2], [x + 3, top], [x + 3, y]], c: 'hi', fill: true, w: 3 },
    ];
  },
};
const shrug = (h: number, hx: number): Pose => ({
  ...stand({ feet: [[91, ANKLE], [109, ANKLE]] }),
  hands: [[100 - hx, 110 - 6 * h], [100 + hx, 110 - 6 * h]],
  footTilt: h,
});

const FP: P = [176, 42];
const fpBase = { hip: [96, 104] as const, torso: -6, feet: [[110, ANKLE], [84, ANKLE]] as const };
const fpSh = shoulderOf(fpBase);

// ---------- presses ----------

const ohp = stand({ feet: [[104, ANKLE], [98, ANKLE]] });
const ohpSh = shoulderOf(ohp);
const rack = (sh: P): readonly [P, P] => both(add(sh, 11, -3));
const lockout = (sh: P): readonly [P, P] => both(add(sh, 3, -54));

const frontStand = stand({ feet: [[90, ANKLE], [110, ANKLE]] });
const fPress = (y: number, x: number): Pose => ({ ...frontStand, hands: [[100 - x, y], [100 + x, y]], elbows: [1, -1] });

const seated = { hip: [100, 140] as const, torso: -6, feet: [[136, ANKLE], [130, ANKLE]] as const };
const seatedSh = shoulderOf(seated);
const uprightBench = adjustable(80, 120, 148, [86, 146], -8, 64);

const SMITH: Shape[] = [post([48, 4], [48, FLOOR], 5), post([152, 4], [152, FLOOR], 5), line([40, 4], [160, 4], 5, 'scene')];
const smithSliders: Gear = { k: 'attached', to: 'hands', draw: (at) => [rect([48, at[1]], 9, 12, 0, 'gear'), rect([152, at[1]], 9, 12, 0, 'gear')] };

const SP_PIVOT: P = [62, 92];
const spLever: FigureDef['gear'] = [
  {
    k: 'attached',
    to: 'hands',
    draw: (at) => [line(SP_PIVOT, at, 4), line(add(at, -3, 3), add(at, 3, -3), 5)],
  },
];

// ---------- raises and flies ----------

const latDown = (o: Partial<Pose> = {}): Pose => ({ ...frontStand, hands: [[82, 110], [118, 110]], elbows: [-1, 1], ...o });
const latUp = (o: Partial<Pose> = {}): Pose => ({ ...frontStand, hands: [[34, 62], [166, 62]], elbows: [-1, 1], ...o });

const lrCable: P = [162, 176];
const lrMachine = { hip: [100, 110] as const, torso: 0, feet: [[88, ANKLE], [112, ANKLE]] as const };
const lrMachinePads: FigureDef['gear'] = [
  { k: 'attached', to: 'hand0', draw: (at) => [line([87, 60], add(at, 6, 2), 4), rect(add(at, 6, 2), 9, 16, 0, 'scene')] },
  { k: 'attached', to: 'hand1', draw: (at) => [line([113, 60], add(at, -6, 2), 4), rect(add(at, -6, 2), 9, 16, 0, 'scene')] },
];

const frBase = stand({ feet: [[104, ANKLE], [98, ANKLE]] });
const frSh = shoulderOf(frBase);

const rfBent = { hip: [96, 108] as const, torso: 72, feet: [[102, ANKLE], [97, ANKLE]] as const, knees: 1 as const };
const rfSh = shoulderOf(rfBent);

const flyT = (o: Partial<Pose> = {}): Pose => ({ ...frontStand, hands: [[34, 58], [166, 58]], elbows: [-1, 1], ...o });
const flyIn = (o: Partial<Pose> = {}): Pose => ({ ...frontStand, hands: [[80, 84], [120, 84]], elbows: [-1, 1], ...o });

const urUp = (o: Partial<Pose> = {}): Pose => ({ ...frontStand, hands: [[93, 70], [107, 70]], elbows: [-1, 1], ...o });
const urDown = (o: Partial<Pose> = {}): Pose => ({ ...frontStand, hands: [[91, 110], [109, 110]], elbows: [-1, 1], ...o });

export const GROUP2: Record<string, FigureDef> = {
  lat_pulldown_cable: {
    scene: pdScene([100, 10]),
    gear: [{ k: 'cable', from: [100, 6], handle: 'bar' }],
    poses: pulldown([12, 2]),
  },
  lat_pulldown_machine: {
    scene: [...seat(84, 118, 152), post([58, FLOOR], LEVER, 6), pad([120, 129], [132, 129], 7), post([126, 129], [118, 152], 4), post([50, FLOOR], [140, FLOOR], 5)],
    gear: leverGear,
    poses: pulldown([12, 2]),
  },
  lat_pulldown_close_grip_cable: {
    scene: pdScene([100, 10]),
    gear: [
      { k: 'cable', from: [100, 6] },
      { k: 'attached', to: 'hands', draw: (at) => [{ t: 'poly', pts: [add(at, 0, -10), add(at, -5, 2), add(at, 5, 2)], c: 'gear', fill: false, w: 2.5 }] },
    ],
    poses: pulldown([12, 6], -20),
  },
  pull_up: { view: 'front', scene: frontBar, poses: [puHang, puTop], floor: false },
  pull_up_weighted: { view: 'front', scene: frontBar, gear: beltWeight(true), poses: [puHang, puTop], floor: false },
  pull_up_band: { view: 'front', scene: frontBar, gear: bandGear, poses: [puFront(124, 19, 3), puFront(90, 19, 3)], floor: false },
  pull_up_assisted: { scene: assistScene, gear: assistGear, front: barRing, poses: [kneel([94, 120], -4), kneel([95, 90], -8)] },
  chin_up: { scene: chinScene, front: barRing, poses: [chinHang, chinTop], floor: false },
  chin_up_weighted: { scene: chinScene, front: barRing, gear: beltWeight(false), poses: [chinHang, chinTop], floor: false },
  chin_up_assisted: { scene: assistScene, gear: assistGear, front: barRing, poses: [kneel([97, 120], -2), kneel([96, 86], -6)] },
  inverted_row: {
    scene: irScene,
    gear: [{ k: 'barbell', plate: 11 }],
    poses: [
      { hip: [109, 165], torso: -77, hands: [IR_BAR, IR_BAR], feet: [[186, ANKLE], [184, ANKLE]] },
      { hip: [114, 142], torso: -62, hands: [IR_BAR, IR_BAR], feet: [[186, ANKLE], [184, ANKLE]], elbows: 1 },
    ],
  },
  single_arm_row_dumbbell: {
    scene: bench(52, 168, 146),
    gear: [{ k: 'dumbbell', only: 0 }],
    poses: [
      { ...rowBase, hands: [add(rowSh, 2, 52), [rowSh[0] + 4, 137]] },
      { ...rowBase, hands: [add(rowSh, -18, 18), [rowSh[0] + 4, 137]] },
    ],
  },
  straight_arm_pulldown_cable: {
    scene: column(180, 24),
    gear: [{ k: 'cable', from: [180, 24], handle: 'bar' }],
    poses: [
      { hip: [96, 104], torso: 24, hands: both(add(sapSh, 44, -32)), feet: [[104, ANKLE], [96, ANKLE]], elbows: 1 },
      { hip: [96, 104], torso: 24, hands: both(add(sapSh, 40, 37)), feet: [[104, ANKLE], [96, ANKLE]], elbows: 1 },
      { hip: [96, 104], torso: 24, hands: both(add(sapSh, -6, 54)), feet: [[104, ANKLE], [96, ANKLE]], elbows: 1 },
    ],
  },
  back_extension: { scene: bxScene, front: bxPad, poses: [bxPose(150), bxPose(98), bxPose(45)] },
  back_extension_weighted: { scene: bxScene, front: bxPad, gear: [{ k: 'plate' }], poses: [bxPose(150), bxPose(98), bxPose(45)] },
  good_morning_barbell: {
    gear: [{ k: 'barbell' }],
    poses: [gmPose(0, 100, 104), { ...gmPose(78, 88, 110), knees: 1 }],
  },
  shrug_barbell: { view: 'front', gear: [{ k: 'barbell' }, trapsGear], poses: [shrug(0, 22), shrug(1, 22)] },
  shrug_dumbbell: { view: 'front', gear: [{ k: 'dumbbell' }, trapsGear], poses: [shrug(0, 18), shrug(1, 18)] },
  face_pull_cable: {
    scene: column(176, FP[1], 30),
    gear: [{ k: 'cable', from: FP, handle: 'rope' }],
    poses: [
      { ...fpBase, hands: both(add(fpSh, 54, -6)), elbows: 1 },
      { ...fpBase, hands: both(add(fpSh, 20, -10)), elbows: 1 },
    ],
  },
  overhead_press_barbell: {
    gear: [{ k: 'barbell' }],
    poses: [{ ...ohp, hands: rack(ohpSh), elbows: -1, head: -10 }, { ...ohp, hands: lockout(ohpSh), elbows: -1 }],
  },
  overhead_press_dumbbell: { view: 'front', gear: [{ k: 'dumbbell' }], poses: [fPress(30, 36), fPress(0, 20)] },
  overhead_press_smith_machine: {
    view: 'front',
    scene: SMITH,
    gear: [smithSliders, { k: 'barbell' }],
    poses: [fPress(32, 36), fPress(0, 20)],
  },
  seated_overhead_press_barbell: {
    scene: uprightBench,
    gear: [{ k: 'barbell' }],
    poses: [{ ...seated, hands: rack(seatedSh), elbows: -1, head: -8 }, { ...seated, hands: lockout(seatedSh), elbows: -1 }],
  },
  seated_overhead_press_dumbbell: {
    scene: uprightBench,
    gear: [{ k: 'dumbbell' }],
    poses: [{ ...seated, hands: rack(seatedSh), elbows: -1 }, { ...seated, hands: lockout(seatedSh), elbows: -1 }],
  },
  shoulder_press_machine: {
    scene: [...adjustable(80, 120, 148, [86, 146], -8, 70), post([70, FLOOR], SP_PIVOT, 6), post([60, FLOOR], [126, FLOOR], 5)],
    gear: spLever,
    poses: [{ ...seated, hands: both(add(seatedSh, 12, -6)), elbows: -1 }, { ...seated, hands: both(add(seatedSh, 10, -52)), elbows: -1 }],
  },
  arnold_press_dumbbell: {
    view: 'front',
    gear: [{ k: 'dumbbell' }],
    poses: [
      { ...frontStand, hands: [[95, 48], [105, 48]], elbows: [-1, 1] },
      fPress(30, 36),
      fPress(0, 20),
    ],
  },
  push_press_barbell: {
    gear: [{ k: 'barbell' }],
    poses: [
      { ...ohp, hands: rack(ohpSh), elbows: -1 },
      (() => {
        const dip = { hip: [97, 114] as const, torso: 4, feet: [[104, ANKLE], [98, ANKLE]] as const };
        return { ...dip, hands: rack(shoulderOf(dip)), elbows: -1 as const };
      })(),
      { ...ohp, hip: [100, 102], hands: lockout(shoulderOf({ hip: [100, 102], torso: 0 })), elbows: -1, footTilt: 30, feet: [[104, ANKLE - 3], [98, ANKLE - 3]] },
      { ...ohp, hands: lockout(ohpSh), elbows: -1 },
    ],
  },
  lateral_raise_dumbbell: { view: 'front', gear: [{ k: 'dumbbell' }], poses: [latDown(), latUp()] },
  lateral_raise_cable: {
    view: 'front',
    scene: [post([166, 30], [166, FLOOR], 6), rect([174, FLOOR - 22], 12, 30, 0, 'scene')],
    gear: [{ k: 'cable', from: lrCable, to: 0 }],
    poses: [latDown({ hands: [[94, 108], [150, 92]] }), latUp({ hands: [[34, 62], [150, 92]] })],
  },
  lateral_raise_machine: {
    view: 'front',
    scene: [rect([100, 120], 40, 8, 0, 'scene'), post([100, 124], [100, FLOOR], 6), post([70, FLOOR], [130, FLOOR], 5)],
    gear: lrMachinePads,
    poses: [
      { ...lrMachine, hands: [[82, 114], [118, 114]], elbows: [1, -1] },
      { ...lrMachine, hands: [[46, 48], [154, 48]], elbows: [1, -1] },
    ],
  },
  front_raise_dumbbell: {
    gear: [{ k: 'dumbbell' }],
    poses: [{ ...frBase, hands: both(add(frSh, 6, 54)) }, { ...frBase, hands: both(add(frSh, 54, -6)), elbows: 1 }],
  },
  front_raise_plate: {
    gear: [{ k: 'plate' }],
    poses: [{ ...frBase, hands: both(add(frSh, 10, 50)) }, { ...frBase, hands: both(add(frSh, 52, -12)), elbows: 1 }],
  },
  reverse_fly_dumbbell: {
    gear: [{ k: 'dumbbell' }],
    poses: [
      { ...rfBent, hands: both(add(rfSh, 4, 52)), elbows: -1 },
      { ...rfBent, hands: both(add(rfSh, -14, -50)), elbows: -1 },
    ],
  },
  reverse_fly_machine: {
    view: 'front',
    scene: [rect([100, 120], 40, 8, 0, 'scene'), post([100, 124], [100, FLOOR], 6), post([70, FLOOR], [130, FLOOR], 5), post([100, 116], [100, 30], 8), dot([100, 34], 4, 'scene')],
    gear: [
      { k: 'attached', to: 'hand0', draw: (at) => [line(at, add(at, 0, 12), 4), line(add(at, 0, 6), [100, 34], 3)] },
      { k: 'attached', to: 'hand1', draw: (at) => [line(at, add(at, 0, 12), 4), line(add(at, 0, 6), [100, 34], 3)] },
    ],
    poses: [
      { ...lrMachine, hands: [[82, 90], [118, 90]], elbows: [-1, 1] },
      { ...lrMachine, hands: [[34, 66], [166, 66]], elbows: [-1, 1] },
    ],
  },
  reverse_fly_cable: {
    view: 'front',
    scene: [post([30, 20], [30, FLOOR], 6), post([170, 20], [170, FLOOR], 6)],
    gear: [
      { k: 'cable', from: [170, 54], to: 0 },
      { k: 'cable', from: [30, 54], to: 1 },
    ],
    poses: [flyIn(), flyT()],
  },
  upright_row_barbell: { view: 'front', gear: [{ k: 'barbell' }], poses: [urDown(), urUp()] },
  upright_row_cable: {
    view: 'front',
    scene: [rect([100, FLOOR - 6], 30, 12, 0, 'scene')],
    gear: [{ k: 'cable', from: [100, FLOOR - 10], handle: 'bar' }],
    poses: [urDown(), urUp()],
  },
};
