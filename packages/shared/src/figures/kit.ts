// Building blocks for writing figures: scenery pieces and common poses.

import { ANKLE, FLOOR, rect, type Ink, type P, type Pose, type Shape } from './engine';

export { ANKLE, FLOOR, rect };

/** A thick padded surface, e.g. a bench pad or backrest. */
export const pad = (a: P, b: P, w = 8): Shape => ({ t: 'line', a, b, w, c: 'scene' });
/** A thin frame part, e.g. a bench leg or machine post. */
export const post = (a: P, b: P, w = 4): Shape => ({ t: 'line', a, b, w, c: 'scene' });
export const line = (a: P, b: P, w = 3, c: Ink = 'gear'): Shape => ({ t: 'line', a, b, w, c });
export const dot = (at: P, r: number, c: Ink = 'gear', fill = true): Shape => ({ t: 'circle', at, r, c, fill, w: 2.5 });
export const poly = (pts: P[], c: Ink = 'scene', fill = true): Shape => ({ t: 'poly', pts, c, fill, w: 2 });

/** A flat bench with its top at y from x1 to x2. */
export function bench(x1: number, x2: number, y = 150): Shape[] {
  return [pad([x1, y], [x2, y], 9), post([x1 + 8, y], [x1 + 8, FLOOR]), post([x2 - 8, y], [x2 - 8, FLOOR])];
}

/** An adjustable bench: seat from (seatX1..seatX2, y) and a backrest from `hinge` at `deg` (0 = upright, -90 = flat towards -x). */
export function adjustable(seatX1: number, seatX2: number, y: number, hinge: P, deg: number, backLen = 62): Shape[] {
  const r = (deg * Math.PI) / 180;
  const top: P = [hinge[0] + Math.sin(r) * backLen, hinge[1] - Math.cos(r) * backLen];
  return [pad([seatX1, y], [seatX2, y], 9), pad(hinge, top, 9), post([(seatX1 + seatX2) / 2, y], [(seatX1 + seatX2) / 2, FLOOR]), post([seatX1 + 4, FLOOR], [seatX2 - 4, FLOOR], 5)];
}

/** A box or step with its top at y. */
export const box = (x1: number, x2: number, y: number): Shape => poly([[x1, y], [x2, y], [x2, FLOOR], [x1, FLOOR]]);

/** A pull-up bar seen end-on at `at`, with an upright behind it. */
export function pullupBar(at: P): Shape[] {
  return [post([at[0] - 14, at[1]], [at[0] - 14, FLOOR], 4), dot(at, 3.5, 'gear')];
}

/** Parallel dip bars seen end-on, handles at `at`. */
export function dipBars(at: P): Shape[] {
  return [post([at[0], at[1]], [at[0], FLOOR], 4), dot(at, 3.5, 'gear')];
}

/** A cable column at x with the pulley at `pulleyY`; returns the column. Use gear { k: 'cable', from: [x, pulleyY] }. */
export function column(x: number, pulleyY: number, top = Math.min(pulleyY, 40)): Shape[] {
  return [post([x, top - 6], [x, FLOOR], 6), rect([x - 9, FLOOR - 22], 12, 30, 0, 'scene')];
}

/** A machine seat (pad plus post) from x1 to x2 at height y. */
export function seat(x1: number, x2: number, y: number): Shape[] {
  return [pad([x1, y], [x2, y], 9), post([(x1 + x2) / 2, y], [(x1 + x2) / 2, FLOOR], 5), post([x1, FLOOR], [x2, FLOOR], 5)];
}

/** A round foam roller pad. */
export const roller = (at: P, r = 6): Shape => dot(at, r, 'scene');

/** Standing tall, arms hanging. Override any part. */
export function stand(o: Partial<Pose> = {}): Pose {
  return { hip: [100, 104], torso: 0, hands: [[103, 106], [99, 106]], feet: [[102, ANKLE], [98, ANKLE]], ...o };
}

/** Shoulder position for a pose (side view), handy for placing hands relative to it. */
export function shoulderOf(p: Pick<Pose, 'hip' | 'torso'>): P {
  const r = (p.torso * Math.PI) / 180;
  return [p.hip[0] + Math.sin(r) * 50, p.hip[1] - Math.cos(r) * 50];
}
