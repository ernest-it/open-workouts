import { describe, expect, it } from 'vitest';
import { BONES, BUILTIN_EXERCISES, FIGURES, HOWTO, figureFor, frameShapes, loopMs, poseAt, skeleton, viewBox } from '../src';

const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!);

describe('exercise figures', () => {
  it('has a figure and written instructions for every built-in exercise', () => {
    const ids = BUILTIN_EXERCISES.map((e) => e.id.replace('builtin:', ''));
    expect(ids.filter((id) => !FIGURES[id])).toEqual([]);
    expect(ids.filter((id) => !HOWTO[id])).toEqual([]);
  });

  it('keeps limb lengths while animating', () => {
    for (const [id, def] of Object.entries(FIGURES)) {
      const total = loopMs(def);
      for (let i = 0; i < 12; i++) {
        const s = skeleton(poseAt(def, (total * i) / 12), def.view);
        for (const k of [0, 1] as const) {
          expect(dist(s.shoulder[k], s.elbow[k]), id).toBeCloseTo(BONES.upperArm, 3);
          expect(dist(s.hip[k], s.knee[k]), id).toBeCloseTo(BONES.thigh, 3);
          // The hand may stop short of an unreachable target, but never further than the arm.
          expect(dist(s.elbow[k], s.hand[k]), id).toBeLessThanOrEqual(BONES.forearm + 0.01);
          expect(dist(s.knee[k], s.ankle[k]), id).toBeLessThanOrEqual(BONES.shin + 0.01);
        }
      }
    }
  });

  it('produces finite shapes and a usable view box', () => {
    for (const [id, def] of Object.entries(FIGURES)) {
      const vb = viewBox(def);
      expect(vb.every(Number.isFinite), id).toBe(true);
      expect(vb[2], id).toBeGreaterThan(50);
      for (const s of frameShapes(def, poseAt(def, 300))) {
        const pts = s.t === 'line' ? [s.a, s.b] : s.t === 'circle' ? [s.at] : s.pts;
        for (const p of pts) expect(Number.isFinite(p[0]) && Number.isFinite(p[1]), id).toBe(true);
      }
    }
  });

  it('loops back to the first pose', () => {
    for (const def of Object.values(FIGURES)) {
      const a = poseAt(def, 0);
      const b = poseAt(def, loopMs(def));
      expect(dist(a.hip, b.hip)).toBeLessThan(0.01);
    }
  });

  it('finds a figure for a custom exercise by name', () => {
    expect(figureFor({ id: 'x1', name: 'Bench Press (Barbell)' })).toBe(FIGURES.bench_press_barbell);
    expect(figureFor({ id: 'x2', name: 'Underwater basket weaving' })).toBeUndefined();
  });
});
