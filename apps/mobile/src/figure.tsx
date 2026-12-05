import { memo, useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Polygon, Polyline } from 'react-native-svg';
import Ionicons from '@expo/vector-icons/Ionicons';
import { floorShape, frameShapes, mix, musclesOf, poseAt, viewBox, type Exercise, type FigureDef, type Ink, type Pose, type Shape } from '@open-workouts/shared';
import { figureFor } from '@open-workouts/shared';
import { useTheme } from './ui';

function useInks(): Record<Ink, string> {
  const t = useTheme();
  return useMemo(() => {
    const skin = t.dark ? mix(t.surface2, t.text, 0.06) : '#ffffff';
    const skinFar = mix(skin, t.text, 0.07);
    return {
      body: t.text,
      far: mix(t.surface2, t.text, 0.55),
      skin,
      skinFar,
      hi: mix(skin, t.accent, t.dark ? 0.55 : 0.6),
      hiFar: mix(skinFar, t.accent, 0.3),
      gear: mix(t.muted, t.text, 0.15),
      scene: mix(t.surface2, t.text, 0.2),
      floor: mix(t.surface2, t.text, 0.2),
    };
  }, [t]);
}

function Shapes({ shapes, inks }: { shapes: readonly Shape[]; inks: Record<Ink, string> }) {
  return shapes.map((s, i) => {
    if (s.t === 'line')
      return <Line key={i} x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} stroke={inks[s.c]} strokeWidth={s.w} strokeLinecap="round" />;
    if (s.t === 'circle')
      return s.fill ? (
        <Circle key={i} cx={s.at[0]} cy={s.at[1]} r={s.r} fill={inks[s.c]} />
      ) : (
        <Circle key={i} cx={s.at[0]} cy={s.at[1]} r={s.r} fill="none" stroke={inks[s.c]} strokeWidth={s.w ?? 2} />
      );
    const pts = s.pts.map((p) => `${p[0]},${p[1]}`).join(' ');
    const P = s.open ? Polyline : Polygon;
    return <P key={i} points={pts} fill={s.fill ? inks[s.c] : 'none'} stroke={inks[s.s ?? s.c]} strokeWidth={s.w ?? 2} strokeLinejoin="round" strokeLinecap="round" />;
  });
}

const Frame = memo(function Frame({ def, pose, worked, size, vb }: { def: FigureDef; pose: Pose; worked: ReturnType<typeof musclesOf>['primary']; size: number; vb: number[] }) {
  // Muscle lines only where there is room for them.
  const lines = size >= 120;
  const inks = useInks();
  const floor = floorShape(def, vb);
  // About 1.2 px outlines whatever the size, never thinner than the drawing's own line.
  const stroke = Math.max(1.8, (vb[2]! / size) * 1.2);
  return (
    <Svg width={size} height={size} viewBox={vb.join(' ')}>
      <Shapes shapes={floor ? [floor] : []} inks={inks} />
      <Shapes shapes={frameShapes(def, pose, worked, { stroke, lines })} inks={inks} />
    </Svg>
  );
});

/** True while the app is in the foreground, so animations stop in the background. */
function useActive() {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => sub.remove();
  }, []);
  return active;
}

/** The animated exercise figure. Tap to pause. */
export function ExerciseFigure({ ex, size = 230 }: { ex: Pick<Exercise, 'id' | 'name' | 'bodyPart'>; size?: number }) {
  const t = useTheme();
  const def = figureFor(ex);
  const worked = useMemo(() => musclesOf(ex).primary, [ex]);
  const vb = useMemo(() => (def ? viewBox(def) : [0, 0, 1, 1]), [def]);
  const [playing, setPlaying] = useState(true);
  const active = useActive();
  const [ms, setMs] = useState(0);
  useEffect(() => {
    if (!def || !playing || !active || def.poses.length < 2) return;
    let raf = 0;
    let last = 0;
    const start = Date.now() - ms;
    const tick = () => {
      const now = Date.now();
      // ~30 fps is plenty for these figures and keeps the work small.
      if (now - last > 32) {
        last = now;
        setMs(now - start);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def, playing, active]);
  if (!def) return null;
  return (
    <Pressable
      onPress={() => setPlaying((p) => !p)}
      accessibilityRole="button"
      accessibilityLabel={playing ? `Animation of ${ex.name}. Tap to pause.` : `Animation of ${ex.name}, paused. Tap to play.`}
      style={[local.box, { backgroundColor: t.surface2 }]}
    >
      <Frame def={def} pose={poseAt(def, ms)} worked={worked} size={size} vb={vb} />
      {!playing && (
        <View style={[local.paused, { backgroundColor: t.surface }]}>
          <Ionicons name="play" size={16} color={t.text} />
        </View>
      )}
    </Pressable>
  );
}

/** A still of the figure for lists; null when there is none. */
export function FigureThumb({ ex, size = 40 }: { ex: Pick<Exercise, 'id' | 'name' | 'bodyPart'>; size?: number }) {
  const t = useTheme();
  const def = figureFor(ex);
  const worked = useMemo(() => musclesOf(ex).primary, [ex]);
  const vb = useMemo(() => (def ? viewBox(def) : null), [def]);
  if (!def || !vb) return null;
  return (
    <View style={[local.thumb, { width: size, height: size, backgroundColor: t.surface2 }]}>
      <Frame def={def} pose={def.poses[def.poses.length > 2 ? 0 : def.poses.length - 1]!} worked={worked} size={size - 2} vb={vb} />
    </View>
  );
}

const local = StyleSheet.create({
  box: { borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingVertical: 6, overflow: 'hidden' },
  thumb: { borderRadius: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  paused: { position: 'absolute', right: 8, bottom: 8, width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
});
