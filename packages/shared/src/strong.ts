// Import / export of the Strong app's CSV data export format.
//
// Known variants handled:
//  * comma-delimited (current) and semicolon-delimited (older) files
//  * optional "Weight Unit" / "Distance Unit" columns (older exports)
//  * "Set Order" as a number, or W / D / F for warm-up / drop / failure sets
//  * non-set rows such as "Rest Timer" are skipped
//  * Duration as "1h 5m", "45m", "30s" or "1:05:00"

import { parseCsv, toCsv } from './csv';
import { fromKg, toKg, type DistanceUnit, type WeightUnit } from './calc';
import { exerciseNameKey, findBuiltinByName, guessExerciseShape } from './exercises';
import type {
  ChangeSet,
  Exercise,
  SetKind,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from './schema';

export interface StrongImportOptions {
  /** Unit of the Weight column when the file has no "Weight Unit" column. */
  weightUnit: WeightUnit;
  /** Unit of the Distance column when the file has no "Distance Unit" column. */
  distanceUnit: DistanceUnit;
  /** User's existing custom exercises (to match by name before creating new ones). */
  existingExercises?: Exercise[];
  /**
   * Workouts already logged. A workout in the file with the same name and start
   * time (to the minute) is skipped, so a file exported from this app can be
   * imported back without duplicating what is already there.
   */
  existingWorkouts?: Workout[];
  /** Offset to apply to the naive timestamps in the file, in minutes (UTC = local + offset). Defaults to the runtime's local zone. */
  timezoneOffsetMinutes?: number;
  now?: number;
}

export interface StrongImportResult {
  changes: Required<Pick<ChangeSet, 'exercises' | 'workouts' | 'workoutExercises' | 'sets'>>;
  summary: {
    workouts: number;
    sets: number;
    newExercises: string[];
    /** Exercises from an earlier import whose type was corrected (reps only, now with a weight). */
    fixedExercises: string[];
    skippedRows: number;
    alreadyLogged: number;
  };
}

const HEADER_ALIASES: Record<string, string> = {
  'workout #': 'workoutNumber',
  date: 'date',
  'workout duration': 'duration',
  'workout name': 'workoutName',
  duration: 'duration',
  'exercise name': 'exerciseName',
  'set order': 'setOrder',
  weight: 'weight',
  'weight unit': 'weightUnit',
  reps: 'reps',
  distance: 'distance',
  'distance unit': 'distanceUnit',
  seconds: 'seconds',
  notes: 'notes',
  'workout notes': 'workoutNotes',
  rpe: 'rpe',
};

/** Small deterministic hash so re-importing the same file is idempotent. */
export function fnv1a(s: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ c, 0x5bd1e995) >>> 0;
  }
  return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
}

export function parseStrongDuration(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  const colon = t.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
  if (colon) {
    const [a, b, c] = [Number(colon[1]), Number(colon[2]), colon[3] ? Number(colon[3]) : null];
    return c == null ? a * 60 + b : a * 3600 + b * 60 + c;
  }
  let total = 0;
  let matched = false;
  for (const m of t.matchAll(/(\d+(?:\.\d+)?)\s*(h|m|s)/gi)) {
    matched = true;
    const v = Number(m[1]);
    const unit = m[2]!.toLowerCase();
    total += unit === 'h' ? v * 3600 : unit === 'm' ? v * 60 : v;
  }
  if (matched) return Math.round(total);
  return /^\d+$/.test(t) ? Number(t) : null;
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function parseNaiveDate(s: string, offsetMinutes?: number): number | null {
  let parts: number[] | null = null;
  const iso = s.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (iso) parts = iso.slice(1).map((x) => (x ? Number(x) : 0));
  // Localised English form used by newer exports: "22 Dec 2025, 08:00"
  const loc = s.trim().match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (!parts && loc) {
    const mo = MONTHS.indexOf(loc[2]!.toLowerCase());
    if (mo >= 0)
      parts = [Number(loc[3]), mo + 1, Number(loc[1]), Number(loc[4]), Number(loc[5]), loc[6] ? Number(loc[6]) : 0];
  }
  if (!parts) {
    const d = Date.parse(s);
    return Number.isNaN(d) ? null : d;
  }
  const [y, mo, d, h, mi, sec] = parts;
  if (offsetMinutes == null) return new Date(y!, mo! - 1, d!, h!, mi!, sec!).getTime();
  return Date.UTC(y!, mo! - 1, d!, h!, mi!, sec!) + offsetMinutes * 60_000;
}

function num(s: string | undefined): number | null {
  if (s == null) return null;
  const t = s.trim().replace(',', '.');
  if (!t) return null;
  const v = Number(t);
  return Number.isFinite(v) ? v : null;
}

function setKindFromOrder(order: string): SetKind | null {
  const o = order.trim().toUpperCase();
  if (/^\d+$/.test(o)) return 'normal';
  if (o === 'W') return 'warmup';
  if (o === 'D') return 'drop';
  if (o === 'F') return 'failure';
  return null; // e.g. "Rest Timer"
}

export function importStrongCsv(text: string, opts: StrongImportOptions): StrongImportResult {
  const rows = parseCsv(text);
  const now = opts.now ?? Date.now();
  const result: StrongImportResult = {
    changes: { exercises: [], workouts: [], workoutExercises: [], sets: [] },
    summary: { workouts: 0, sets: 0, newExercises: [], fixedExercises: [], skippedRows: 0, alreadyLogged: 0 },
  };
  if (rows.length < 2) return result;

  // Map columns by name. Newer exports put units in the header, e.g.
  // "Weight (kg)", "Weight (lbs)", "Distance (meters)", "Duration (sec)".
  let headerWeightUnit: WeightUnit | null = null;
  let headerDistanceUnit: string | null = null;
  let durationInSeconds = false;
  const header = rows[0]!.map((raw) => {
    const h = raw.trim().toLowerCase();
    const m = h.match(/^(.*?)\s*\(([^)]+)\)$/);
    const base = m ? m[1]! : h;
    const unit = m ? m[2]!.trim() : null;
    if (unit && base === 'weight') headerWeightUnit = unit.startsWith('lb') ? 'lb' : 'kg';
    if (unit && base === 'distance')
      headerDistanceUnit = unit.startsWith('met') || unit === 'm' ? 'm' : unit.startsWith('mi') ? 'mi' : unit.startsWith('f') ? 'ft' : 'km';
    if (unit && (base === 'duration' || base === 'workout duration') && unit.startsWith('s')) durationInSeconds = true;
    return HEADER_ALIASES[base] ?? HEADER_ALIASES[h] ?? raw.trim();
  });
  const col = (r: string[], key: string) => {
    const i = header.indexOf(key);
    return i >= 0 ? r[i] ?? '' : '';
  };
  if (!header.includes('date') || !header.includes('exerciseName')) {
    throw new Error('Not a Strong CSV export: missing "Date" or "Exercise Name" column');
  }

  const customByKey = new Map<string, Exercise>();
  for (const e of opts.existingExercises ?? []) {
    if (!e.deletedAt) customByKey.set(exerciseNameKey(e.name), e);
  }

  // What each exercise logs, judged from all of its rows. The first row alone is not
  // enough: a bodyweight warm-up before the loaded sets would make it "reps only".
  // Strong writes a weight that was left empty as "0.0" but a weight the exercise
  // does not have as "0", so "0.0" beside some reps also means there is a weight field.
  const hints = new Map<string, { hasWeight: boolean; hasDistance: boolean; hasDuration: boolean }>();
  for (const r of rows.slice(1)) {
    const exName = col(r, 'exerciseName').trim();
    const order = col(r, 'setOrder').trim();
    if (!exName || order.toLowerCase() === 'note' || setKindFromOrder(order || '1') == null) continue;
    const key = exerciseNameKey(exName);
    const h = hints.get(key) ?? { hasWeight: false, hasDistance: false, hasDuration: false };
    const weightText = col(r, 'weight').trim();
    if (num(weightText) || (/^0+[.,]0+$/.test(weightText) && num(col(r, 'reps')))) h.hasWeight = true;
    if (num(col(r, 'distance'))) h.hasDistance = true;
    if (num(col(r, 'seconds'))) h.hasDuration = true;
    hints.set(key, h);
  }

  // An earlier import may have guessed "reps only" for an exercise that does have a weight.
  for (const [key, h] of hints) {
    const ex = customByKey.get(key);
    if (!ex || !ex.id.startsWith('strong-ex-') || ex.logType !== 'reps' || findBuiltinByName(ex.name)) continue;
    const { logType } = guessExerciseShape(ex.name, h);
    if (logType === 'reps') continue;
    const fixed: Exercise = { ...ex, logType, updatedAt: now };
    customByKey.set(key, fixed);
    result.changes.exercises.push(fixed);
    result.summary.fixedExercises.push(ex.name);
  }

  const loggedKey = (name: string, startedAt: number) => `${name.trim().toLowerCase()}|${Math.round(startedAt / 60_000)}`;
  const logged = new Set<string>();
  for (const w of opts.existingWorkouts ?? []) {
    if (!w.deletedAt) logged.add(loggedKey(w.name, w.startedAt));
  }
  const duplicates = new Set<string>();

  const workouts = new Map<string, Workout>();
  const wexByKey = new Map<string, WorkoutExercise>();
  const setCounters = new Map<string, number>();

  for (const r of rows.slice(1)) {
    const dateStr = col(r, 'date');
    const exName = col(r, 'exerciseName').trim();
    const order = col(r, 'setOrder').trim();
    const isNoteRow = order.toLowerCase() === 'note';
    const kind = isNoteRow ? 'normal' : setKindFromOrder(order || '1');
    const startedAt = parseNaiveDate(dateStr, opts.timezoneOffsetMinutes);
    if (!exName || startedAt == null || kind == null) {
      result.summary.skippedRows++;
      continue;
    }
    const workoutName = col(r, 'workoutName').trim() || 'Workout';
    const wKey = `${col(r, 'workoutNumber').trim()}|${dateStr.trim()}|${workoutName}`;
    const workoutId = `strong-${fnv1a(wKey)}`;
    if (duplicates.has(workoutId)) continue;
    if (!workouts.has(workoutId) && logged.has(loggedKey(workoutName, startedAt))) {
      duplicates.add(workoutId);
      continue;
    }
    let w = workouts.get(workoutId);
    if (!w) {
      const durRaw = col(r, 'duration');
      const dur = durationInSeconds ? num(durRaw) : parseStrongDuration(durRaw);
      w = {
        id: workoutId,
        name: workoutName,
        startedAt,
        endedAt: dur != null ? startedAt + dur * 1000 : startedAt,
        notes: col(r, 'workoutNotes').trim() || null,
        templateId: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      workouts.set(workoutId, w);
    }

    // Resolve exercise.
    const key = exerciseNameKey(exName);
    let exerciseId = findBuiltinByName(exName)?.id ?? customByKey.get(key)?.id;
    const weightRaw = num(col(r, 'weight'));
    const distanceRaw = num(col(r, 'distance'));
    const seconds = num(col(r, 'seconds'));
    if (!exerciseId) {
      const shape = guessExerciseShape(exName, hints.get(key));
      const ex: Exercise = {
        id: `strong-ex-${fnv1a(key)}`,
        name: exName,
        ...shape,
        instructions: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      customByKey.set(key, ex);
      result.changes.exercises.push(ex);
      result.summary.newExercises.push(exName);
      exerciseId = ex.id;
    }

    // Exercises are grouped per workout in file order.
    const wexKey = `${workoutId}|${exerciseId}`;
    let wex = wexByKey.get(wexKey);
    if (!wex) {
      const position = [...wexByKey.values()].filter((x) => x.workoutId === workoutId).length;
      wex = {
        id: `${workoutId}-e${position}`,
        workoutId,
        exerciseId,
        position,
        supersetId: null,
        notes: col(r, 'notes').trim() || null,
        restSeconds: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      };
      wexByKey.set(wexKey, wex);
    } else if (!wex.notes && col(r, 'notes').trim()) {
      wex.notes = col(r, 'notes').trim();
    }

    if (isNoteRow) continue; // note text already attached to the exercise above

    const wUnitCol = col(r, 'weightUnit').trim().toLowerCase();
    const wUnit: WeightUnit = wUnitCol ? (wUnitCol.startsWith('lb') ? 'lb' : 'kg') : (headerWeightUnit ?? opts.weightUnit);
    const dUnitCol = col(r, 'distanceUnit').trim().toLowerCase();
    const dUnit = dUnitCol || headerDistanceUnit || opts.distanceUnit;
    const metres =
      distanceRaw == null
        ? null
        : dUnit === 'mi'
          ? distanceRaw * 1609.344
          : dUnit === 'm'
            ? distanceRaw
            : dUnit === 'ft'
              ? distanceRaw * 0.3048
              : distanceRaw * 1000;

    const position = setCounters.get(wex.id) ?? 0;
    setCounters.set(wex.id, position + 1);
    const reps = num(col(r, 'reps'));
    const rpe = num(col(r, 'rpe'));
    if (!weightRaw && !reps && !distanceRaw && !seconds) {
      // Empty placeholder rows carry no data.
      setCounters.set(wex.id, position);
      result.summary.skippedRows++;
      continue;
    }
    const set: WorkoutSet = {
      id: `${wex.id}-s${position}`,
      workoutId,
      workoutExerciseId: wex.id,
      position,
      kind,
      weight: weightRaw ? +toKg(weightRaw, wUnit).toFixed(4) : null,
      reps: reps != null ? Math.round(reps) : null,
      distance: metres ? +metres.toFixed(2) : null,
      duration: seconds || null,
      rpe: rpe != null && rpe >= 1 && rpe <= 10 ? rpe : null,
      completed: true,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    result.changes.sets.push(set);
  }

  result.changes.workouts = [...workouts.values()];
  result.changes.workoutExercises = [...wexByKey.values()];
  result.summary.workouts = workouts.size;
  result.summary.sets = result.changes.sets.length;
  result.summary.alreadyLogged = duplicates.size;
  return result;
}

// Same columns as Strong's current export. Units are in the header, so the
// file reads back correctly whatever units the importer has selected.
function strongHeader(units: { weightUnit: WeightUnit; distanceUnit: DistanceUnit }) {
  return [
    'Workout #',
    'Date',
    'Workout Name',
    'Duration (sec)',
    'Exercise Name',
    'Set Order',
    `Weight (${units.weightUnit === 'lb' ? 'lbs' : 'kg'})`,
    'Reps',
    'RPE',
    `Distance (${units.distanceUnit === 'mi' ? 'miles' : 'km'})`,
    'Seconds',
    'Notes',
    'Workout Notes',
  ];
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

/** Local wall-clock time; with an offset (UTC = local + offset, as from getTimezoneOffset) for a zone other than the runtime's. */
function formatNaive(ms: number, offsetMinutes?: number): string {
  if (offsetMinutes == null) {
    const d = new Date(ms);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  const d = new Date(ms - offsetMinutes * 60_000);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
}

/** Export workouts to a Strong-compatible CSV (importable by Strong-compatible apps). */
export function exportStrongCsv(
  data: {
    workouts: Workout[];
    workoutExercises: WorkoutExercise[];
    sets: WorkoutSet[];
    exerciseName: (id: string) => string;
  },
  units: { weightUnit: WeightUnit; distanceUnit: DistanceUnit; timezoneOffsetMinutes?: number },
): string {
  const alive = <T extends { deletedAt: number | null }>(x: T) => !x.deletedAt;
  const wexByWorkout = new Map<string, WorkoutExercise[]>();
  for (const we of data.workoutExercises.filter(alive)) {
    const arr = wexByWorkout.get(we.workoutId) ?? [];
    arr.push(we);
    wexByWorkout.set(we.workoutId, arr);
  }
  const setsByWex = new Map<string, WorkoutSet[]>();
  for (const s of data.sets.filter(alive)) {
    const arr = setsByWex.get(s.workoutExerciseId) ?? [];
    arr.push(s);
    setsByWex.set(s.workoutExerciseId, arr);
  }
  const out: (string | number | null)[][] = [strongHeader(units)];
  // Unfinished workouts aren't logs yet.
  const workouts = data.workouts.filter((w) => alive(w) && w.endedAt != null).sort((a, b) => a.startedAt - b.startedAt);
  let workoutNumber = 0;
  for (const w of workouts) {
    workoutNumber++;
    const dur = w.endedAt ? Math.max(0, Math.round((w.endedAt - w.startedAt) / 1000)) : 0;
    const wexs = (wexByWorkout.get(w.id) ?? []).sort((a, b) => a.position - b.position);
    for (const we of wexs) {
      const sets = (setsByWex.get(we.id) ?? []).sort((a, b) => a.position - b.position);
      let n = 0;
      for (const s of sets) {
        const order =
          s.kind === 'warmup' ? 'W' : s.kind === 'drop' ? 'D' : s.kind === 'failure' ? 'F' : String(++n);
        out.push([
          workoutNumber,
          formatNaive(w.startedAt, units.timezoneOffsetMinutes),
          w.name,
          dur,
          data.exerciseName(we.exerciseId),
          order,
          s.weight != null ? +fromKg(s.weight, units.weightUnit).toFixed(2) : 0,
          s.reps ?? 0,
          s.rpe ?? '',
          s.distance != null ? +(s.distance / (units.distanceUnit === 'mi' ? 1609.344 : 1000)).toFixed(3) : 0,
          s.duration ?? 0,
          we.notes ?? '',
          w.notes ?? '',
        ]);
      }
    }
  }
  return toCsv(out);
}
