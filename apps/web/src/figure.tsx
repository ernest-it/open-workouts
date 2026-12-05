import { useEffect, useMemo, useState } from 'react';
import { figureFor, floorShape, frameShapes, musclesOf, poseAt, toSvg, viewBox, type Exercise, type Ink } from '@open-workouts/shared';

// Theme colours come from the CSS variables, so the figure follows light and dark mode.
const INKS: Record<Ink, string> = {
  body: 'var(--text)',
  far: 'color-mix(in srgb, var(--text) 55%, var(--surface-2))',
  skin: 'var(--surface)',
  skinFar: 'color-mix(in srgb, var(--surface) 93%, var(--text))',
  hi: 'color-mix(in srgb, var(--accent) 58%, var(--surface))',
  hiFar: 'color-mix(in srgb, var(--accent) 30%, var(--surface))',
  gear: 'color-mix(in srgb, var(--muted) 85%, var(--text))',
  scene: 'color-mix(in srgb, var(--text) 20%, var(--surface-2))',
  floor: 'color-mix(in srgb, var(--text) 20%, var(--surface-2))',
};

/** The animated exercise figure (our own drawing). Click to pause. */
export function ExerciseFigure({ ex, size = 240 }: { ex: Pick<Exercise, 'id' | 'name' | 'bodyPart'>; size?: number }) {
  const def = figureFor(ex);
  const worked = useMemo(() => musclesOf(ex).primary, [ex]);
  const vb = useMemo(() => (def ? viewBox(def) : null), [def]);
  const [playing, setPlaying] = useState(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [ms, setMs] = useState(0);
  useEffect(() => {
    if (!def || !playing || def.poses.length < 2) return;
    let raf = 0;
    const start = performance.now() - ms;
    const tick = (now: number) => {
      setMs(now - start);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def, playing]);
  if (!def || !vb) return null;
  const floor = floorShape(def, vb);
  const svg = toSvg([...(floor ? [floor] : []), ...frameShapes(def, poseAt(def, ms), worked)], vb, INKS, size);
  return (
    <button
      type="button"
      className="figure"
      onClick={() => setPlaying((p) => !p)}
      aria-label={playing ? `Animation of ${ex.name}. Click to pause.` : `Animation of ${ex.name}, paused. Click to play.`}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
