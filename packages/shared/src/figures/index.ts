import type { Exercise } from '../schema';
import type { FigureDef } from './engine';
import { GROUP1 } from './defs/group1';
import { GROUP2 } from './defs/group2';
import { GROUP3 } from './defs/group3';
import { GROUP4 } from './defs/group4';
import { GROUP5 } from './defs/group5';

export * from './engine';

/** Animated figures for the built-in exercises, keyed by id without the "builtin:" prefix. */
export const FIGURES: Record<string, FigureDef> = {
  ...GROUP1,
  ...GROUP2,
  ...GROUP3,
  ...GROUP4,
  ...GROUP5,
};

/** The figure for an exercise: its own, or for a custom exercise the closest built-in by name. */
export function figureFor(ex: Pick<Exercise, 'id' | 'name'>): FigureDef | undefined {
  const own = FIGURES[ex.id.replace(/^builtin:/, '')];
  if (own) return own;
  if (ex.id.startsWith('builtin:')) return undefined;
  // Custom exercise: the built-in whose name shares the most words with it.
  const words = (s: string) => new Set(s.toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter((w) => w.length > 2));
  const mine = words(ex.name);
  let best: [number, FigureDef | undefined] = [0, undefined];
  for (const [key, def] of Object.entries(FIGURES)) {
    const theirs = words(key.replace(/_/g, ' '));
    let n = 0;
    for (const w of mine) if (theirs.has(w)) n++;
    const score = n / Math.max(theirs.size, 1);
    if (n > 0 && score > best[0]) best = [score, def];
  }
  return best[0] >= 0.5 ? best[1] : undefined;
}
