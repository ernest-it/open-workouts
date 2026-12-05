// A tiny figure engine for the exercise animations. A figure is posed by placing its pelvis, torso
// angle, hands and feet; elbows and knees are solved with two-bone IK, so poses stay easy to write
// and the limbs keep their length while animating. The output is a list of plain shapes that each
// platform draws with its own SVG library (react-native-svg on the phone, SVG strings on the web).
//
// Coordinates: x grows to the right (the way the figure faces in side view), y grows downwards.
// The floor is at y = FLOOR. A standing figure is about 160 units tall. The drawing is fitted to the
// box around every key pose, so the absolute position doesn't matter.

import type { Muscle } from '../muscles';

export type P = readonly [number, number];
export type Bend = 1 | -1;

export const FLOOR = 188;
/** Ankle height when the foot is flat on the floor. */
export const ANKLE = 182;
export const BONES = { torso: 50, neck: 6, headR: 9, upperArm: 29, forearm: 27, thigh: 40, shin: 39, foot: 11 };
/** Half the shoulder and hip width, used in front view. */
const SHOULDER_HALF = 13;
const HIP_HALF = 8;

export interface Pose {
  /** Pelvis centre. */
  hip: P;
  /**
   * Torso angle in degrees: 0 = upright, 90 = leaning forward until flat (head towards +x),
   * -90 = leaning back until flat (head towards -x), 180 = upside down.
   */
  torso: number;
  /** Head tilt relative to the torso, in degrees (same direction as torso). */
  head?: number;
  /** Side view: near and far hand. Front view: the hand on the viewer's left, then right. */
  hands: readonly [P, P];
  /** Side view: near and far foot (ankle position). Front view: viewer's left, then right. */
  feet: readonly [P, P];
  /**
   * Which side of the shoulder→hand line the elbow goes: 1 = to the left of the direction of travel,
   * -1 = to the right. For an arm hanging down in side view, -1 puts the elbow behind (towards -x).
   * Defaults: side view -1, front view [-1, 1] (elbows out).
   */
  elbows?: Bend | readonly [Bend, Bend];
  /** Same for knees. For a leg pointing down in side view, 1 puts the knee forward (towards +x). */
  knees?: Bend | readonly [Bend, Bend];
  /** Foot direction in degrees, relative to the shin turned forward; 0 = normal flat foot. */
  footTilt?: number;
}

/** body, far: outlines. skin, skinFar: body fill. hi, hiFar: fill of the worked body parts. */
export type Ink = 'body' | 'far' | 'skin' | 'skinFar' | 'hi' | 'hiFar' | 'gear' | 'scene' | 'floor';

export type Shape =
  | { t: 'line'; a: P; b: P; w: number; c: Ink }
  | { t: 'circle'; at: P; r: number; c: Ink; fill?: boolean; w?: number }
  /** A filled poly is outlined in `s` when given, else in its fill colour. */
  | { t: 'poly'; pts: readonly P[]; c: Ink; fill?: boolean; w?: number; open?: boolean; s?: Ink };

/** Something drawn relative to the hands or feet every frame. */
export type Anchor = 'hands' | 'feet' | 'hand0' | 'hand1' | 'foot0' | 'foot1';
export type Gear =
  /** Side view: a plate at the hands; front view: a bar across both hands. */
  | { k: 'barbell'; plate?: number }
  | { k: 'ezbar' }
  /** One dumbbell per hand (or only one hand). */
  | { k: 'dumbbell'; only?: 0 | 1 }
  /** One kettlebell held in both hands, or in one hand. */
  | { k: 'kettlebell'; only?: 0 | 1 }
  | { k: 'plate' }
  /** A cable from a pulley to the hands (mid), one hand, or each hand. */
  | { k: 'cable'; from: P; to?: 'mid' | 0 | 1 | 'each'; handle?: 'bar' | 'rope' | 'grip' }
  | { k: 'band'; from: P; to?: 'mid' | 0 | 1 | 'each' }
  /** Anything else that moves with a hand or foot, e.g. a machine handle or a leg pad. */
  | { k: 'attached'; to: Anchor; draw: (at: P, pose: Pose) => Shape[] };

export interface FigureDef {
  view?: 'side' | 'front';
  /** Key poses; the animation eases between them. */
  poses: readonly Pose[];
  /** pingpong (default): 0→1→…→n→…→0. cycle: 0→1→…→n→0, e.g. pedalling. */
  loop?: 'pingpong' | 'cycle';
  /** Milliseconds per move between two key poses (default 900). */
  ms?: number;
  /** Static scenery drawn behind the figure (benches, racks, machines). */
  scene?: readonly Shape[];
  /** Gear that moves with the figure. */
  gear?: readonly Gear[];
  /** Static scenery drawn in front of the figure (e.g. a pad over the thighs). */
  front?: readonly Shape[];
  /** Draw the floor line (default true). */
  floor?: boolean;
}

// ---------- small vector helpers ----------

const rad = (d: number) => (d * Math.PI) / 180;
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const mul = (a: P, k: number): P => [a[0] * k, a[1] * k];
const len = (a: P) => Math.hypot(a[0], a[1]);
const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** Unit vector of a torso-style angle: 0 = up, 90 = +x, -90 = -x. */
const dirOf = (deg: number): P => [Math.sin(rad(deg)), -Math.cos(rad(deg))];
/** Rotates a vector clockwise on screen by deg. */
const rot = (v: P, deg: number): P => {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
};

/** Two-bone IK: the middle joint and the end point (the target, or as close as the limb reaches). */
function solve(root: P, target: P, a: number, b: number, bend: Bend): [P, P] {
  const d0 = sub(target, root);
  const dist = len(d0) || 0.0001;
  const u = mul(d0, 1 / dist);
  if (dist >= a + b) return [add(root, mul(u, a)), add(root, mul(u, a + b))];
  const d = Math.max(dist, Math.abs(a - b) + 0.001);
  const cos = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d)));
  const sin = Math.sqrt(1 - cos * cos);
  const left: P = [u[1], -u[0]];
  const joint = add(root, add(mul(u, a * cos), mul(left, a * sin * bend)));
  // A target closer than the limb can fold: stop at the closest reachable point.
  return [joint, d === dist ? target : add(root, mul(u, d))];
}

const pick = (v: Bend | readonly [Bend, Bend] | undefined, i: 0 | 1, def: readonly [Bend, Bend]): Bend =>
  v == null ? def[i] : typeof v === 'number' ? v : v[i];

export interface Skeleton {
  hip: [P, P];
  shoulder: [P, P];
  neckTop: P;
  head: P;
  elbow: [P, P];
  hand: [P, P];
  knee: [P, P];
  ankle: [P, P];
  toe: [P, P];
}

export function skeleton(pose: Pose, view: 'side' | 'front' = 'side'): Skeleton {
  const up = dirOf(pose.torso);
  const across: P = [-up[1], up[0]]; // perpendicular, towards +x when upright
  const sh = add(pose.hip, mul(up, BONES.torso));
  const headDir = dirOf(pose.torso + (pose.head ?? 0));
  const neckTop = add(sh, mul(headDir, BONES.neck));
  const head = add(sh, mul(headDir, BONES.neck + BONES.headR));
  const front = view === 'front';
  const shoulder: [P, P] = front ? [add(sh, mul(across, -SHOULDER_HALF)), add(sh, mul(across, SHOULDER_HALF))] : [sh, sh];
  const hip: [P, P] = front ? [add(pose.hip, mul(across, -HIP_HALF)), add(pose.hip, mul(across, HIP_HALF))] : [pose.hip, pose.hip];
  const elbowDef: readonly [Bend, Bend] = front ? [-1, 1] : [-1, -1];
  const kneeDef: readonly [Bend, Bend] = front ? [-1, 1] : [1, 1];
  const arm = (i: 0 | 1) => solve(shoulder[i], pose.hands[i], BONES.upperArm, BONES.forearm, pick(pose.elbows, i, elbowDef));
  const leg = (i: 0 | 1) => solve(hip[i], pose.feet[i], BONES.thigh, BONES.shin, pick(pose.knees, i, kneeDef));
  const [a0, a1] = [arm(0), arm(1)];
  const [l0, l1] = [leg(0), leg(1)];
  const toe = (i: 0 | 1, knee: P, ankle: P): P => {
    if (front) return add(ankle, [i === 0 ? -5 : 5, 4]);
    const shin = sub(ankle, knee);
    const u = mul(shin, 1 / (len(shin) || 1));
    return add(ankle, mul(rot(u, -90 + (pose.footTilt ?? 0)), BONES.foot));
  };
  return {
    hip,
    shoulder,
    neckTop,
    head,
    elbow: [a0[0], a1[0]],
    hand: [a0[1], a1[1]],
    knee: [l0[0], l1[0]],
    ankle: [l0[1], l1[1]],
    toe: [toe(0, l0[0], l0[1]), toe(1, l1[0], l1[1])],
  };
}

// ---------- gear ----------

function anchorOf(s: Skeleton, a: Anchor): P {
  if (a === 'hands') return mid(s.hand[0], s.hand[1]);
  if (a === 'feet') return mid(s.ankle[0], s.ankle[1]);
  if (a === 'hand0') return s.hand[0];
  if (a === 'hand1') return s.hand[1];
  if (a === 'foot0') return s.ankle[0];
  return s.ankle[1];
}

/** A rectangle centred on c, w × h, rotated by deg. */
export function rect(c: P, w: number, h: number, deg = 0, ink: Ink = 'gear', fill = true): Shape {
  const pts: P[] = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ].map((p) => add(c, rot(p as unknown as P, deg)));
  return { t: 'poly', pts, c: ink, fill, w: 2 };
}

function dumbbell(at: P, front: boolean, ink: Ink): Shape[] {
  if (!front) return [{ t: 'circle', at, r: 8, c: ink, fill: true }];
  return [
    { t: 'line', a: add(at, [-9, 0]), b: add(at, [9, 0]), w: 3, c: ink },
    rect(add(at, [-9, 0]), 5, 13, 0, ink),
    rect(add(at, [9, 0]), 5, 13, 0, ink),
  ];
}

function gearShapes(g: Gear, s: Skeleton, pose: Pose, front: boolean, layer: 'back' | 'front'): Shape[] {
  const hands = mid(s.hand[0], s.hand[1]);
  switch (g.k) {
    case 'barbell':
    case 'ezbar': {
      if (layer !== 'front') return [];
      if (!front) {
        const r = g.k === 'barbell' ? (g.plate ?? 15) : 11;
        return [
          { t: 'circle', at: hands, r, c: 'gear', fill: false, w: 3.5 },
          { t: 'circle', at: hands, r: 3, c: 'gear', fill: true },
        ];
      }
      const d = sub(s.hand[1], s.hand[0]);
      const u = mul(d, 1 / (len(d) || 1));
      const a = add(s.hand[0], mul(u, -34));
      const b = add(s.hand[1], mul(u, 34));
      const deg = (Math.atan2(u[1], u[0]) * 180) / Math.PI;
      return [{ t: 'line', a, b, w: 3, c: 'gear' }, rect(add(a, mul(u, 6)), 6, 26, deg), rect(add(b, mul(u, -6)), 6, 26, deg)];
    }
    case 'dumbbell': {
      const out: Shape[] = [];
      for (const i of [0, 1] as const) {
        if (g.only != null && g.only !== i) continue;
        // In side view the far dumbbell is drawn behind the body.
        const isBack = !front && i === 1;
        if ((layer === 'back') !== isBack) continue;
        out.push(...dumbbell(s.hand[i], front, isBack ? 'far' : 'gear'));
      }
      return out;
    }
    case 'kettlebell': {
      if (layer !== 'front') return [];
      const at = g.only != null ? s.hand[g.only] : hands;
      // The bell hangs below the handle, whichever way the arm points.
      return [
        { t: 'circle', at: add(at, [0, 4]), r: 4, c: 'gear', fill: false, w: 2.5 },
        { t: 'circle', at: add(at, [0, 12]), r: 7.5, c: 'gear', fill: true },
      ];
    }
    case 'plate':
      return layer === 'front' ? [{ t: 'circle', at: hands, r: 12, c: 'gear', fill: false, w: 4 }] : [];
    case 'cable':
    case 'band': {
      if (layer !== 'back') return [];
      const to = g.to ?? 'mid';
      const ends = to === 'each' ? [s.hand[0], s.hand[1]] : [to === 'mid' ? hands : s.hand[to]];
      const out: Shape[] = [];
      if (g.k === 'cable') out.push({ t: 'circle', at: g.from, r: 4, c: 'gear', fill: false, w: 2 });
      for (const e of ends) out.push({ t: 'line', a: g.from, b: e, w: g.k === 'cable' ? 1.6 : 3, c: g.k === 'cable' ? 'gear' : 'hiFar' });
      if (g.k === 'cable' && g.handle === 'bar') out.push({ t: 'line', a: add(hands, [-10, 0]), b: add(hands, [10, 0]), w: 3, c: 'gear' });
      return out;
    }
    case 'attached':
      return layer === 'front' ? g.draw(anchorOf(s, g.to), pose) : [];
  }
}

// ---------- body ----------

/**
 * A limb's outline: [t along the bone (0 = root, 1 = end), half width on the front side, half width
 * on the back side]. "Front" is the anterior side: the kneecap side of a leg, the biceps side of an
 * arm, the chest side of the torso.
 */
type Profile = readonly (readonly [number, number, number])[];
type Part = 'torso' | 'torsoFront' | 'upperArm' | 'forearm' | 'thigh' | 'shin' | 'neck';
const PROFILE: Record<Part, Profile> = {
  // Side view torso, from below the hip (shorts, glutes) to the top of the shoulder.
  torso: [
    [-0.2, 8, 8],
    [-0.05, 9, 12.6],
    [0.12, 9, 12.2],
    [0.32, 8.8, 8.4],
    [0.55, 10.2, 9.8],
    [0.72, 14, 11.8],
    [0.88, 12.4, 12],
    [1, 8, 9],
  ],
  torsoFront: [
    [-0.26, 15, 15],
    [0, 13.6, 13.6],
    [0.28, 11.6, 11.6],
    [0.58, 15, 15],
    [0.78, 17.4, 17.4],
    [0.92, 16, 16],
    [1.03, 8, 8],
  ],
  upperArm: [
    [0, 7.8, 7.8],
    [0.18, 6.6, 6.8],
    [0.5, 6.6, 5.8],
    [0.85, 4.5, 4.6],
    [1, 4, 4],
  ],
  forearm: [
    [0, 4.4, 4.2],
    [0.25, 5.4, 4.9],
    [0.7, 3.6, 3.4],
    [1, 2.8, 2.8],
  ],
  thigh: [
    [0, 9.6, 9.6],
    [0.3, 9.8, 8.6],
    [0.7, 7.6, 6.6],
    [0.9, 5.8, 5.2],
    [1, 5.2, 5],
  ],
  shin: [
    [0, 5, 4.8],
    [0.22, 4.6, 7.4],
    [0.5, 4, 5.8],
    [0.85, 2.9, 3],
    [1, 2.8, 2.8],
  ],
  neck: [
    [0, 4.6, 4.6],
    [1, 3.8, 3.8],
  ],
};

/**
 * Muscle lines drawn on each body part, as curves of [t, side] points (see Patch for the axes). In
 * front view "front" (side 1) is the side towards the middle of the body.
 */
type Curve = readonly (readonly [number, number])[];
const LINES: Record<'side' | 'front', Partial<Record<Part, readonly Curve[]>>> = {
  side: {
    torso: [
      [[0.7, 1], [0.6, 0.6], [0.6, 0.2]], // chest
      [[0.52, 1], [0.48, 0.75]], // abs
      [[0.4, 1], [0.37, 0.75]],
      [[0.27, 1], [0.25, 0.75]],
      [[0.5, 0.35], [0.3, 0.45], [0.08, 0.55]], // obliques
      [[0.6, 0.45], [0.55, 0.25]], // serratus
      [[0.66, 0.5], [0.61, 0.3]],
      [[0.88, -0.85], [0.68, -0.4], [0.42, -0.5]], // shoulder blade and lats
      [[0.02, -0.15], [-0.1, -0.5], [-0.12, -0.9]], // glutes
    ],
    upperArm: [
      [[0.1, 0.95], [0.4, 0.05], [0.12, -0.95]], // deltoid
      [[0.45, -0.05], [0.8, 0]], // biceps / triceps
    ],
    forearm: [[[0.08, 0.5], [0.5, 0], [0.85, -0.15]]],
    thigh: [
      [[0.12, 0.6], [0.5, 0.5], [0.86, 0.15]], // quads
      [[0.25, -0.45], [0.8, -0.35]], // hamstrings
      [[0.9, 0.9], [0.99, 0.45], [1.06, 0.8]], // kneecap
    ],
    shin: [
      [[0.06, -0.45], [0.3, -0.3], [0.55, -0.05]], // calf
      [[0.25, 0.55], [0.8, 0.35]], // shin bone
    ],
  },
  front: {
    torsoFront: [
      [[0.25, -0.28], [0.25, 0.28]], // abs
      [[0.37, -0.3], [0.37, 0.3]],
      [[0.49, -0.32], [0.49, 0.32]],
      [[0.08, -0.12], [0.28, -0.42], [0.55, -0.44]], // obliques
      [[0.08, 0.12], [0.28, 0.42], [0.55, 0.44]],
      [[0.6, -0.62], [0.55, -0.48]], // serratus
      [[0.6, 0.62], [0.55, 0.48]],
      [[0.67, -0.65], [0.62, -0.5]],
      [[0.67, 0.65], [0.62, 0.5]],
      [[1.02, -0.4], [0.94, -0.75]], // traps
      [[1.02, 0.4], [0.94, 0.75]],
    ],
    upperArm: [
      [[0.1, 0.95], [0.4, 0.05], [0.12, -0.95]], // deltoid
      [[0.45, 0.1], [0.82, 0.05]], // biceps
    ],
    forearm: [[[0.08, -0.5], [0.5, 0], [0.85, 0.15]]],
    thigh: [
      [[0.6, 0.75], [0.85, 0.5], [0.97, 0.15]], // inner quad
      [[0.15, -0.5], [0.55, -0.45], [0.86, -0.2]], // outer quad
      [[0.95, -0.45], [1.05, 0], [0.95, 0.45]], // kneecap
    ],
    shin: [
      [[0.1, -0.6], [0.35, -0.45]], // calf
      [[0.12, 0.6], [0.4, 0.5]],
    ],
  },
};

/**
 * Where each muscle sits on a body part: [t from, t to, side from, side to], where side runs from
 * -1 (back edge) through 0 (the bone) to 1 (front edge). Side view and front view differ.
 */
type Patch = readonly [number, number, number, number];
const MUSCLE_AT: Record<'side' | 'front', Partial<Record<Muscle, readonly [Part, Patch][]>>> = {
  side: {
    chest: [['torso', [0.56, 0.9, 0.1, 1]]],
    abs: [['torso', [0.06, 0.56, 0.3, 1]]],
    lats: [['torso', [0.34, 0.8, -1, -0.15]]],
    upper_back: [['torso', [0.6, 0.94, -1, -0.2]]],
    traps: [['torso', [0.86, 1, -1, -0.1]]],
    lower_back: [['torso', [0.06, 0.42, -1, -0.4]]],
    glutes: [['torso', [-0.2, 0.16, -1, -0.1]]],
    shoulders: [['upperArm', [0, 0.36, -1, 1]]],
    biceps: [['upperArm', [0.3, 0.88, 0.05, 1]]],
    triceps: [['upperArm', [0.3, 0.9, -1, -0.05]]],
    forearms: [['forearm', [0, 0.85, -1, 1]]],
    quads: [['thigh', [0.04, 0.96, -0.1, 1]]],
    hamstrings: [['thigh', [0.1, 0.96, -1, -0.05]]],
    calves: [['shin', [0.04, 0.7, -1, 0.1]]],
  },
  front: {
    chest: [['torsoFront', [0.6, 0.86, -0.88, 0.88]]],
    abs: [['torsoFront', [0.1, 0.6, -0.4, 0.4]]],
    lats: [
      ['torsoFront', [0.34, 0.76, 0.6, 1]],
      ['torsoFront', [0.34, 0.76, -1, -0.6]],
    ],
    upper_back: [
      ['torsoFront', [0.6, 0.9, 0.75, 1]],
      ['torsoFront', [0.6, 0.9, -1, -0.75]],
    ],
    traps: [
      ['torsoFront', [0.9, 1.02, 0.3, 0.85]],
      ['torsoFront', [0.9, 1.02, -0.85, -0.3]],
    ],
    lower_back: [
      ['torsoFront', [0.06, 0.34, 0.6, 1]],
      ['torsoFront', [0.06, 0.34, -1, -0.6]],
    ],
    glutes: [['thigh', [0, 0.2, -1, 1]]],
    shoulders: [['upperArm', [0, 0.36, -1, 1]]],
    biceps: [['upperArm', [0.32, 0.88, -0.7, 0.7]]],
    triceps: [['upperArm', [0.32, 0.88, -0.7, 0.7]]],
    forearms: [['forearm', [0, 0.85, -1, 1]]],
    quads: [['thigh', [0.04, 0.96, -1, 1]]],
    hamstrings: [['thigh', [0.1, 0.96, -1, 1]]],
    calves: [['shin', [0.04, 0.7, -1, 1]]],
  },
};

const smooth = (t: number) => t * t * (3 - 2 * t);
const unit = (v: P): P => mul(v, 1 / (len(v) || 1));

function widthAt(p: Profile, t: number, side: 1 | 2): number {
  if (t <= p[0]![0]) return p[0]![side];
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1]!;
    const b = p[i]!;
    if (t <= b[0]) return a[side] + (b[side] - a[side]) * smooth((t - a[0]) / (b[0] - a[0]));
  }
  return p[p.length - 1]![side];
}

/** A body part laid along a bone from a to b. */
function limb(a: P, b: P, prof: Profile, anterior?: P) {
  const d = sub(b, a);
  const L = len(d) || 0.0001;
  const u = mul(d, 1 / L);
  let n: P = [u[1], -u[0]];
  // `anterior` says which way the front side faces; without it the front is the left of a→b.
  if (anterior && n[0] * anterior[0] + n[1] * anterior[1] < 0) n = mul(n, -1);
  /** A point at t along the bone, `side` of the way to the front (1) or back (-1) edge. */
  const at = (t: number, side: number): P => add(add(a, mul(u, t * L)), mul(n, side >= 0 ? side * widthAt(prof, t, 1) : side * widthAt(prof, t, 2)));
  const t0 = prof[0]![0];
  const t1 = prof[prof.length - 1]![0];
  const N = 10;
  const ts = Array.from({ length: N + 1 }, (_, k) => t0 + ((t1 - t0) * k) / N);
  // A rounded end from one side to the other, bulging outwards along `out`.
  const cap = (from: P, to: P, out: P): P[] => {
    const c = mid(from, to);
    const half = sub(from, c);
    const r = len(half);
    return [1, 2, 3, 4, 5, 6].map((k) => add(c, add(mul(half, Math.cos((Math.PI * k) / 7)), mul(out, r * Math.sin((Math.PI * k) / 7) * 0.9))));
  };
  const fr = ts.map((t) => at(t, 1));
  const bk = ts.map((t) => at(t, -1));
  const outline = [...fr, ...cap(fr[N]!, bk[N]!, u), ...[...bk].reverse(), ...cap(bk[0]!, fr[0]!, mul(u, -1))];
  // A muscle belly: full width in the middle, rounded off towards both ends. An edge that lies on
  // the outline stays there, so the shading fills the body out to its line.
  const patch = ([pa, pb, sa, sb]: Patch): P[] => {
    const k = 8;
    const c = (sa + sb) / 2;
    const side = (v: number, f: number) => (Math.abs(v) >= 1 ? v : c + (v - c) * f);
    const pts: P[] = [];
    for (let i = 0; i <= k; i++) {
      const f = Math.pow(Math.sin((Math.PI * i) / k), 0.6);
      pts.push(at(pa + ((pb - pa) * i) / k, side(sb, f)));
    }
    for (let i = k; i >= 0; i--) {
      const f = Math.pow(Math.sin((Math.PI * i) / k), 0.6);
      pts.push(at(pa + ((pb - pa) * i) / k, side(sa, f)));
    }
    return pts;
  };
  return { outline, patch, at };
}

/** A smooth curve through the points (Catmull-Rom), as a polyline. */
function curve(pts: readonly P[], steps = 4): P[] {
  if (pts.length < 3) return [...pts];
  const out: P[] = [pts[0]!];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    for (let k = 1; k <= steps; k++) {
      const t = k / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (a: number, b: number, c2: number, d: number) =>
        0.5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t2 + (-a + 3 * b - 3 * c2 + d) * t3);
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  return out;
}

function ellipse(c: P, rx: number, ry: number, upDir: P, k = 18): P[] {
  const across: P = [-upDir[1], upDir[0]];
  return Array.from({ length: k }, (_, i) => {
    const th = (2 * Math.PI * i) / k;
    return add(c, add(mul(across, rx * Math.cos(th)), mul(upDir, ry * Math.sin(th))));
  });
}

export interface FrameOptions {
  /** Outline width in drawing units (default 1.8). Thumbnails pass a thicker line. */
  stroke?: number;
  /** Draw the muscle lines (default true). Small thumbnails leave them out. */
  lines?: boolean;
}

/** Shapes for one frame. `worked` muscles are shaded in. */
export function frameShapes(def: FigureDef, pose: Pose, worked: readonly Muscle[] = [], opts: FrameOptions = {}): Shape[] {
  const view = def.view ?? 'side';
  const front = view === 'front';
  const s = skeleton(pose, view);
  const sw = opts.stroke ?? 1.8;
  const muscleMap = MUSCLE_AT[view];
  const out: Shape[] = [...(def.scene ?? [])];
  const gear = def.gear ?? [];
  for (const g of gear) out.push(...gearShapes(g, s, pose, front, 'back'));

  const detail = (pts: P[], far = false): Shape => ({ t: 'poly', pts, c: far ? 'far' : 'body', w: sw * 0.6, open: true });
  /** Draws a body part: skin, the worked muscles on it, its outline, then its muscle lines. */
  const draw = (part: Part, a: P, b: P, far: boolean, anterior?: P) => {
    const l = limb(a, b, PROFILE[part], anterior);
    const patches = worked.flatMap((m) => (muscleMap[m] ?? []).filter(([p]) => p === part).map(([, at]) => l.patch(at)));
    const line: Ink = far ? 'far' : 'body';
    if (!patches.length) out.push({ t: 'poly', pts: l.outline, c: far ? 'skinFar' : 'skin', s: line, fill: true, w: sw });
    else {
      out.push({ t: 'poly', pts: l.outline, c: far ? 'skinFar' : 'skin', fill: true, w: 0 });
      for (const pts of patches) out.push({ t: 'poly', pts, c: far ? 'hiFar' : 'hi', fill: true, w: 0.5 });
      out.push({ t: 'poly', pts: l.outline, c: line, w: sw });
    }
    if (opts.lines !== false) for (const c of LINES[view][part] ?? []) out.push(detail(curve(c.map(([t, sd]) => l.at(t, sd))), far));
  };
  const blob = (pts: P[], far: boolean) => out.push({ t: 'poly', pts, c: far ? 'skinFar' : 'skin', s: far ? 'far' : 'body', fill: true, w: sw });

  const up = dirOf(pose.torso);
  const across: P = [-up[1], up[0]];
  const sh = mid(s.shoulder[0], s.shoulder[1]);
  const at = (t: number, x: number): P => add(add(pose.hip, mul(up, BONES.torso * t)), mul(across, x));

  /** The front (anterior) direction of a limb, from the side its middle joint sits on. */
  const anterior = (root: P, end: P, joint: P, kneeLike: boolean): P | undefined => {
    if (front) return undefined;
    const d = sub(end, root);
    const left: P = [d[1], -d[0]];
    const j = sub(joint, root);
    const side = Math.sign(j[0] * left[0] + j[1] * left[1]) || 1;
    // Knees point to the front of the leg; elbows point to the back of the arm.
    return mul(left, kneeLike ? side : -side);
  };

  const foot = (i: 0 | 1, far: boolean) => {
    const a = s.ankle[i];
    if (front) return blob(ellipse(add(a, [i === 0 ? -2 : 2, 3.5]), 5, 3.4, [0, -1], 12), far);
    const dn = unit(sub(a, s.knee[i]));
    const f = unit(sub(s.toe[i], a));
    const pt = (x: number, y: number) => add(a, add(mul(f, x), mul(dn, y)));
    blob([pt(-3.5, -3), pt(-4.5, 2), pt(-3.5, 5.5), pt(12, 5.5), pt(13.5, 3.5), pt(11, 1.5), pt(4, -1), pt(2.5, -3.5)], far);
  };
  // In front view a limb's "front" side is the one towards the middle of the body.
  const inward = (i: 0 | 1): P => mul(across, i === 0 ? 1 : -1);
  const leg = (i: 0 | 1, far: boolean) => {
    const ant = front ? inward(i) : anterior(s.hip[i], s.ankle[i], s.knee[i], true);
    foot(i, far);
    draw('shin', s.knee[i], s.ankle[i], far, ant);
    draw('thigh', s.hip[i], s.knee[i], far, ant);
    // The hem of the shorts.
    const ku = unit(sub(s.knee[i], s.hip[i]));
    const kn: P = [ku[1], -ku[0]];
    const hem = add(s.hip[i], mul(ku, BONES.thigh * 0.38));
    out.push(detail([add(hem, mul(kn, 9.2)), add(hem, mul(ku, 1.5)), add(hem, mul(kn, -8.8))], far));
  };
  const arm = (i: 0 | 1, far: boolean) => {
    const ant = front ? inward(i) : anterior(s.shoulder[i], s.hand[i], s.elbow[i], false);
    draw('forearm', s.elbow[i], s.hand[i], far, ant);
    draw('upperArm', s.shoulder[i], s.elbow[i], far, ant);
    blob(ellipse(s.hand[i], 3.6, 4.2, unit(sub(s.hand[i], s.elbow[i])), 12), far);
  };

  // Back to front: far limbs, near leg, torso (covering the tops of the thighs like shorts), head, near arm.
  if (!front) {
    leg(1, true);
    arm(1, true);
    leg(0, false);
  } else {
    leg(0, false);
    leg(1, false);
  }
  draw('neck', sh, s.neckTop, false);
  if (front) {
    draw('torsoFront', pose.hip, sh, false, across);
    out.push(detail([at(0.02, -13.4), at(0.04, 0), at(0.02, 13.4)])); // waistband
    out.push(detail([at(-0.25, 0), at(-0.1, 0)])); // shorts seam
    out.push(detail([at(0.12, 0), at(0.7, 0)])); // abs
    out.push(detail(curve([at(0.76, 0.5), at(0.62, 6), at(0.64, 12), at(0.74, 15.5)]))); // chest
    out.push(detail(curve([at(0.76, -0.5), at(0.62, -6), at(0.64, -12), at(0.74, -15.5)])));
  } else {
    draw('torso', pose.hip, sh, false, across);
    out.push(detail([at(0.04, 8.9), at(0.06, 0), at(0.05, -11.6)])); // waistband
  }
  const hu = unit(sub(s.head, s.neckTop));
  const ha: P = [-hu[1], hu[0]];
  blob(ellipse(front ? s.head : add(s.head, mul(ha, 1)), 7.6, 9.6, hu), false);
  // Held gear sits between the body and the near arm, so the near hand grips it.
  for (const g of gear) out.push(...gearShapes(g, s, pose, front, 'front'));
  if (front) {
    arm(0, false);
    arm(1, false);
  } else {
    arm(0, false);
  }
  out.push(...(def.front ?? []));
  return out;
}

// ---------- animation ----------

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpP = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function blend(a: Pose, b: Pose, t: number): Pose {
  return {
    hip: lerpP(a.hip, b.hip, t),
    torso: lerp(a.torso, b.torso, t),
    head: lerp(a.head ?? 0, b.head ?? 0, t),
    hands: [lerpP(a.hands[0], b.hands[0], t), lerpP(a.hands[1], b.hands[1], t)],
    feet: [lerpP(a.feet[0], b.feet[0], t), lerpP(a.feet[1], b.feet[1], t)],
    elbows: t < 0.5 ? a.elbows : b.elbows,
    knees: t < 0.5 ? a.knees : b.knees,
    footTilt: lerp(a.footTilt ?? 0, b.footTilt ?? 0, t),
  };
}

/** Pauses at each key pose, as a fraction of a move. */
const HOLD = 0.35;

/** Length of one full loop in milliseconds. */
export function loopMs(def: FigureDef): number {
  const n = def.poses.length;
  if (n < 2) return 1;
  const moves = def.loop === 'cycle' ? n : (n - 1) * 2;
  return moves * (def.ms ?? 900) * (1 + (def.loop === 'cycle' ? 0 : HOLD));
}

/** The pose at a point in time (milliseconds since the start). */
export function poseAt(def: FigureDef, ms: number): Pose {
  const ps = def.poses;
  if (ps.length < 2) return ps[0]!;
  const cycle = def.loop === 'cycle';
  const order = cycle ? [...ps.map((_, i) => i), 0] : [...ps.map((_, i) => i), ...ps.map((_, i) => ps.length - 2 - i).slice(0, ps.length - 1)];
  const moves = order.length - 1;
  const step = (def.ms ?? 900) * (1 + (cycle ? 0 : HOLD));
  const t = (((ms % (moves * step)) + moves * step) % (moves * step)) / step;
  const i = Math.floor(t);
  let f = t - i;
  if (cycle) f = f; // constant speed for cycles (pedalling, running)
  else f = f < HOLD / (1 + HOLD) ? 0 : ease((f - HOLD / (1 + HOLD)) * (1 + HOLD));
  const a = ps[order[i]!]!;
  const b = ps[order[i + 1]!]!;
  return settle(def, a, b, blend(a, b, Math.min(1, f)), Math.min(1, f));
}

/**
 * Picks each elbow's and knee's bend side for an in-between frame: the side whose joint lands
 * closest to where the joint is travelling between the two key poses. Without this a joint whose
 * bend side differs between key poses would flip over halfway.
 */
function settle(def: FigureDef, a: Pose, b: Pose, p: Pose, t: number): Pose {
  if (t <= 0 || t >= 1) return p;
  const view = def.view ?? 'side';
  const sa = skeleton(a, view);
  const sb = skeleton(b, view);
  const elbows: [Bend, Bend] = [1, 1];
  const knees: [Bend, Bend] = [1, 1];
  const plus = skeleton({ ...p, elbows: 1, knees: 1 }, view);
  const minus = skeleton({ ...p, elbows: -1, knees: -1 }, view);
  for (const i of [0, 1] as const) {
    const e = lerpP(sa.elbow[i], sb.elbow[i], t);
    const k = lerpP(sa.knee[i], sb.knee[i], t);
    elbows[i] = len(sub(plus.elbow[i], e)) <= len(sub(minus.elbow[i], e)) ? 1 : -1;
    knees[i] = len(sub(plus.knee[i], k)) <= len(sub(minus.knee[i], k)) ? 1 : -1;
  }
  return { ...p, elbows, knees };
}

// ---------- bounds and SVG ----------

function extend(box: [number, number, number, number], p: P, pad = 0) {
  box[0] = Math.min(box[0], p[0] - pad);
  box[1] = Math.min(box[1], p[1] - pad);
  box[2] = Math.max(box[2], p[0] + pad);
  box[3] = Math.max(box[3], p[1] + pad);
}

/** A square view box [x, y, size, size] that fits every key pose and the floor. */
export function viewBox(def: FigureDef): [number, number, number, number] {
  const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const pose of def.poses)
    for (const sh of frameShapes(def, pose)) {
      if (sh.t === 'line') {
        extend(box, sh.a, sh.w / 2);
        extend(box, sh.b, sh.w / 2);
      } else if (sh.t === 'circle') extend(box, sh.at, sh.r + (sh.w ?? 0));
      else for (const p of sh.pts) extend(box, p, (sh.w ?? 0) / 2);
    }
  if (def.floor !== false) extend(box, [box[0], FLOOR + 2]);
  const w = box[2] - box[0];
  const h = box[3] - box[1];
  const size = Math.max(w, h) + 16;
  return [box[0] - (size - w) / 2, box[1] - (size - h) / 2, size, size];
}

/** The floor line for a view box. */
export function floorShape(def: FigureDef, vb: readonly number[]): Shape | null {
  if (def.floor === false) return null;
  return { t: 'line', a: [vb[0]! + 4, FLOOR + 1], b: [vb[0]! + vb[2]! - 4, FLOOR + 1], w: 2.5, c: 'floor' };
}

const f1 = (n: number) => Math.round(n * 10) / 10;

/** An SVG string, for the web app and previews. */
export function toSvg(shapes: readonly Shape[], vb: readonly number[], inks: Record<Ink, string>, size = 200): string {
  const body = shapes
    .map((s) => {
      if (s.t === 'line')
        return `<line x1="${f1(s.a[0])}" y1="${f1(s.a[1])}" x2="${f1(s.b[0])}" y2="${f1(s.b[1])}" stroke="${inks[s.c]}" stroke-width="${s.w}" stroke-linecap="round"/>`;
      if (s.t === 'circle')
        return `<circle cx="${f1(s.at[0])}" cy="${f1(s.at[1])}" r="${f1(s.r)}" ${s.fill ? `fill="${inks[s.c]}"` : `fill="none" stroke="${inks[s.c]}" stroke-width="${s.w ?? 2}"`}/>`;
      const pts = s.pts.map((p) => `${f1(p[0])},${f1(p[1])}`).join(' ');
      return `<${s.open ? 'polyline' : 'polygon'} points="${pts}" ${s.fill ? `fill="${inks[s.c]}"` : 'fill="none"'} stroke="${inks[s.s ?? s.c]}" stroke-width="${s.w ?? 2}" stroke-linejoin="round" stroke-linecap="round"/>`;
    })
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${vb.map(f1).join(' ')}">${body}</svg>`;
}

/** The frame a fraction t of the way from key pose a to key pose b, as the animation shows it. */
export function between(def: FigureDef, a: Pose, b: Pose, t: number): Pose {
  return settle(def, a, b, blend(a, b, t), t);
}
