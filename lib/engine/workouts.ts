import exercisesData from '../../data/exercises.json';
import type { Equipment, FocusArea, Goal, Experience, Sex, WorkoutKey } from '../types';
import type { PhaseName } from './phases';

export type Pattern =
  | 'squat' | 'hinge' | 'lunge' | 'bridge' | 'hpush' | 'vpush' | 'hpull' | 'vpull'
  | 'lateral_raise' | 'rear_delt' | 'biceps' | 'triceps' | 'core_ext' | 'core_rot' | 'calf';

export interface Exercise {
  id: string;
  name: string;
  pattern: Pattern;
  equipment: Equipment;
  primaryMuscles: string[];
  focusTags: FocusArea[];
  isMain: boolean;
  unit: 'reps' | 'seconds' | 'per-side';
  cues: string[];
  loaded: boolean;
  sideLabel?: 'leg' | 'side' | 'arm';
  fixedReps?: string;
  rirOnly?: boolean;
  note?: string;
  media: { type: 'video' | 'gif'; src: string; poster?: string; credit: string; license: string } | null;
}

export const EXERCISES = exercisesData as Exercise[];
const BY_ID = new Map(EXERCISES.map((e) => [e.id, e]));

export function exerciseById(id: string): Exercise {
  const ex = BY_ID.get(id);
  if (!ex) throw new Error(`Unknown exercise ${id}`);
  return ex;
}

type Pick = Record<Equipment, string>;
interface Slot { pick: Pick; main: boolean }

export interface WorkoutMeta {
  key: WorkoutKey;
  title: string;
  subtitle: string;
  tag: string;
}

// Session templates as ordered slots. Home-dumbbell A and B reproduce the
// reference prototype's two workouts exactly; the rest follow the same shape.
const TEMPLATES: Record<Exclude<WorkoutKey, 'F'>, Slot[]> = {
  A: [
    { main: true, pick: { home_db: 'goblet-squat', gym: 'back-squat', bodyweight: 'bw-squat' } },
    { main: true, pick: { home_db: 'db-rdl', gym: 'bb-rdl', bodyweight: 'bw-sl-hinge' } },
    { main: true, pick: { home_db: 'floor-press', gym: 'db-bench', bodyweight: 'pushup' } },
    { main: false, pick: { home_db: 'bulgarian-split-squat', gym: 'gym-split-squat', bodyweight: 'bw-split-squat' } },
    { main: false, pick: { home_db: 'lateral-raise', gym: 'cable-lateral-raise', bodyweight: 'y-raise' } },
    { main: false, pick: { home_db: 'overhead-triceps-extension', gym: 'triceps-pushdown', bodyweight: 'bench-dip' } },
    { main: false, pick: { home_db: 'dead-bug', gym: 'ab-rollout', bodyweight: 'dead-bug' } },
  ],
  B: [
    { main: true, pick: { home_db: 'hip-thrust', gym: 'bb-hip-thrust', bodyweight: 'bw-sl-bridge' } },
    { main: true, pick: { home_db: 'reverse-lunge', gym: 'walking-lunge', bodyweight: 'bw-reverse-lunge' } },
    { main: true, pick: { home_db: 'one-arm-row', gym: 'cable-row', bodyweight: 'table-row' } },
    { main: false, pick: { home_db: 'ohp', gym: 'shoulder-press', bodyweight: 'pike-pushup' } },
    { main: false, pick: { home_db: 'rear-delt-fly', gym: 'face-pull', bodyweight: 't-raise' } },
    { main: false, pick: { home_db: 'pushup', gym: 'pushup', bodyweight: 'bw-incline-pushup' } },
    { main: false, pick: { home_db: 'side-plank', gym: 'pallof-press', bodyweight: 'side-plank' } },
  ],
  C: [
    { main: true, pick: { home_db: 'db-sumo-squat', gym: 'leg-press', bodyweight: 'bw-squat' } },
    { main: true, pick: { home_db: 'db-pullover', gym: 'lat-pulldown', bodyweight: 'floor-pulldown' } },
    { main: false, pick: { home_db: 'db-sl-rdl', gym: 'back-extension', bodyweight: 'bw-sl-hinge' } },
    { main: false, pick: { home_db: 'pushup', gym: 'incline-press', bodyweight: 'bw-incline-pushup' } },
    { main: false, pick: { home_db: 'db-curl', gym: 'cable-curl', bodyweight: 'towel-curl' } },
    { main: false, pick: { home_db: 'db-calf-raise', gym: 'machine-calf-raise', bodyweight: 'sl-calf-raise' } },
    { main: false, pick: { home_db: 'suitcase-carry', gym: 'pallof-press', bodyweight: 'bird-dog' } },
  ],
  U: [
    { main: true, pick: { home_db: 'floor-press', gym: 'db-bench', bodyweight: 'pushup' } },
    { main: true, pick: { home_db: 'one-arm-row', gym: 'cable-row', bodyweight: 'table-row' } },
    { main: false, pick: { home_db: 'ohp', gym: 'shoulder-press', bodyweight: 'pike-pushup' } },
    { main: false, pick: { home_db: 'db-pullover', gym: 'lat-pulldown', bodyweight: 'floor-pulldown' } },
    { main: false, pick: { home_db: 'lateral-raise', gym: 'cable-lateral-raise', bodyweight: 'y-raise' } },
    { main: false, pick: { home_db: 'db-curl', gym: 'cable-curl', bodyweight: 'towel-curl' } },
    { main: false, pick: { home_db: 'overhead-triceps-extension', gym: 'triceps-pushdown', bodyweight: 'bench-dip' } },
  ],
  // 5 days: push, pull and legs, so each muscle group gets a second session after Upper and Lower.
  P: [
    { main: true, pick: { home_db: 'floor-press', gym: 'db-bench', bodyweight: 'pushup' } },
    { main: true, pick: { home_db: 'ohp', gym: 'shoulder-press', bodyweight: 'pike-pushup' } },
    { main: false, pick: { home_db: 'db-floor-fly', gym: 'incline-press', bodyweight: 'bw-incline-pushup' } },
    { main: false, pick: { home_db: 'lateral-raise', gym: 'cable-lateral-raise', bodyweight: 'y-raise' } },
    { main: false, pick: { home_db: 'overhead-triceps-extension', gym: 'triceps-pushdown', bodyweight: 'bench-dip' } },
    { main: false, pick: { home_db: 'db-deadbug', gym: 'ab-rollout', bodyweight: 'plank' } },
  ],
  R: [
    { main: true, pick: { home_db: 'one-arm-row', gym: 'cable-row', bodyweight: 'table-row' } },
    { main: true, pick: { home_db: 'db-pullover', gym: 'lat-pulldown', bodyweight: 'floor-pulldown' } },
    { main: false, pick: { home_db: 'rear-delt-fly', gym: 'face-pull', bodyweight: 't-raise' } },
    { main: false, pick: { home_db: 'db-curl', gym: 'cable-curl', bodyweight: 'towel-curl' } },
    { main: false, pick: { home_db: 'suitcase-carry', gym: 'pallof-press', bodyweight: 'bird-dog' } },
  ],
  G: [
    { main: true, pick: { home_db: 'hip-thrust', gym: 'bb-hip-thrust', bodyweight: 'bw-sl-bridge' } },
    { main: true, pick: { home_db: 'bulgarian-split-squat', gym: 'gym-split-squat', bodyweight: 'bw-split-squat' } },
    // Main so the legs day is never placed the day after Lower (they share the hinge).
    { main: true, pick: { home_db: 'db-sl-rdl', gym: 'back-extension', bodyweight: 'bw-sl-hinge' } },
    { main: false, pick: { home_db: 'db-sumo-squat', gym: 'leg-press', bodyweight: 'bw-squat' } },
    { main: false, pick: { home_db: 'db-calf-raise', gym: 'machine-calf-raise', bodyweight: 'sl-calf-raise' } },
    { main: false, pick: { home_db: 'side-plank', gym: 'pallof-press', bodyweight: 'side-plank' } },
  ],
  L: [
    { main: true, pick: { home_db: 'goblet-squat', gym: 'back-squat', bodyweight: 'bw-squat' } },
    { main: true, pick: { home_db: 'db-rdl', gym: 'bb-rdl', bodyweight: 'bw-sl-hinge' } },
    { main: false, pick: { home_db: 'hip-thrust', gym: 'bb-hip-thrust', bodyweight: 'bw-sl-bridge' } },
    { main: false, pick: { home_db: 'reverse-lunge', gym: 'walking-lunge', bodyweight: 'bw-reverse-lunge' } },
    { main: false, pick: { home_db: 'db-calf-raise', gym: 'machine-calf-raise', bodyweight: 'sl-calf-raise' } },
    { main: false, pick: { home_db: 'dead-bug', gym: 'ab-rollout', bodyweight: 'plank' } },
  ],
};

/**
 * Display names. A, B and C are the full-body sessions (2–3 days); U and L the
 * upper/lower split (4 days, and 5 with the Focus day). `strengthDays` is kept
 * for callers that label by plan size; the names don't currently depend on it.
 */
export function workoutMeta(key: WorkoutKey, strengthDays?: number): WorkoutMeta {
  void strengthDays;
  switch (key) {
    case 'A':
      return { key, title: 'Strength A', subtitle: 'Legs & push', tag: 'Str A' };
    case 'B':
      return { key, title: 'Strength B', subtitle: 'Glutes & pull', tag: 'Str B' };
    case 'C':
      return { key, title: 'Strength C', subtitle: 'Full body', tag: 'Str C' };
    case 'U':
      return { key, title: 'Upper body', subtitle: 'Chest, back, shoulders & arms', tag: 'Upper' };
    case 'L':
      return { key, title: 'Lower body', subtitle: 'Legs & glutes', tag: 'Lower' };
    case 'P':
      return { key, title: 'Push', subtitle: 'Chest, shoulders & triceps', tag: 'Push' };
    case 'R':
      return { key, title: 'Pull', subtitle: 'Back, rear shoulders & biceps', tag: 'Pull' };
    case 'G':
      return { key, title: 'Legs', subtitle: 'Glutes, hamstrings & single-leg work', tag: 'Legs' };
    case 'F':
      return { key, title: 'Focus day', subtitle: 'Your focus areas + core', tag: 'Focus' };
  }
}

const ALLOWED_EQUIPMENT: Record<Equipment, Equipment[]> = {
  home_db: ['home_db', 'bodyweight'],
  gym: ['gym', 'home_db', 'bodyweight'],
  bodyweight: ['bodyweight'],
};

const DEFAULT_FOCUS: FocusArea[] = ['upper_back', 'glutes', 'shoulders'];

/** The 5-day plan's Focus day: two moves per focus area, then one of each core pattern. */
function focusSlots(equipment: Equipment, focusAreas: FocusArea[]): { id: string; main: boolean }[] {
  const allowed = ALLOWED_EQUIPMENT[equipment];
  const rank = (e: Exercise) => allowed.indexOf(e.equipment);
  const chosen: string[] = [];
  const areas = (focusAreas.length ? focusAreas : DEFAULT_FOCUS).filter((a) => a !== 'core');
  for (const area of areas) {
    const pool = EXERCISES.filter(
      (e) => e.focusTags.includes(area) && allowed.includes(e.equipment) && !e.pattern.startsWith('core') && !chosen.includes(e.id),
    ).sort((a, b) => rank(a) - rank(b) || Number(a.isMain) - Number(b.isMain));
    const patterns = new Set<string>();
    for (const e of pool) {
      if (patterns.has(e.pattern)) continue;
      chosen.push(e.id);
      patterns.add(e.pattern);
      if (patterns.size === 2) break;
    }
  }
  for (const pattern of ['core_ext', 'core_rot'] as const) {
    const e = EXERCISES.filter((x) => x.pattern === pattern && allowed.includes(x.equipment)).sort((a, b) => rank(a) - rank(b))[0];
    if (e && !chosen.includes(e.id)) chosen.push(e.id);
  }
  return chosen.map((id) => ({ id, main: false }));
}

export function workoutSlots(key: WorkoutKey, equipment: Equipment, focusAreas: FocusArea[]): { id: string; main: boolean }[] {
  if (key === 'F') return focusSlots(equipment, focusAreas);
  return TEMPLATES[key].map((s) => ({ id: s.pick[equipment], main: s.main }));
}

/** Main-lift patterns a session trains, for the same-pattern-on-consecutive-days warning. */
export function mainPatterns(key: WorkoutKey, equipment: Equipment, focusAreas: FocusArea[]): Pattern[] {
  return workoutSlots(key, equipment, focusAreas)
    .filter((s) => s.main)
    .map((s) => exerciseById(s.id).pattern);
}

// ---------- Prescription (SPEC §6.2) ----------

export interface RxContext {
  phase: PhaseName;
  goals: Goal[];
  experience: Experience;
  focusAreas: FocusArea[];
  recovery: boolean;
  taper: boolean;
  /** Changes rest between sets (see sexAdjustedRest). Unspecified keeps the defaults. */
  sex?: Sex;
  /** No jumping: pregnancy or postpartum, 65 and over, or a BMI of 30 or more. Picks the gentler cardio finishers. */
  lowImpact?: boolean;
}

export interface Prescribed {
  exercise: Exercise;
  main: boolean;
  focus: boolean;
  sets: number;
  reps: string;
  rx: string;
  /** True when phase, recovery or taper changed the prescription from the Foundation baseline (shown bold). */
  changed: boolean;
  restMin: number;
  restMax: number;
  /** Seconds added to (or taken from) the default rest by sexAdjustedRest; counted in sessionMinutes. */
  restShift?: number;
  /** Part of a superset or circuit: done back to back with the rest of the group, one set each, then rest. */
  group?: ExerciseGroup;
}

export interface ExerciseGroup {
  /** A, B, C… in order through the session. */
  label: string;
  kind: 'superset' | 'circuit';
  /** 1-based position in the group (A1, A2…). */
  index: number;
  size: number;
  /** A short burst of cardio after the last round of the group. */
  finisher?: Finisher;
}

export interface Finisher {
  name: string;
  how: string;
  seconds: number;
}

/** 30-second cardio finishers, one per group in turn; the low-impact ones never leave the floor. */
const FINISHERS: Finisher[] = [
  { name: 'Jumping jacks', how: 'Arms overhead as your feet jump out, back in. Quick and light.', seconds: 30 },
  { name: 'High knees', how: 'Run on the spot, knees to hip height, pumping your arms.', seconds: 30 },
  { name: 'Mountain climbers', how: 'Hands under shoulders, drive your knees to your chest in turn, hips low.', seconds: 30 },
];
const LOW_IMPACT_FINISHERS: Finisher[] = [
  { name: 'Step jacks', how: 'Step one foot out as your arms go up, back in, then the other side. No jumping.', seconds: 30 },
  { name: 'Fast march', how: 'March on the spot as fast as is comfortable, knees up, arms swinging.', seconds: 30 },
  { name: 'Standing knee drives', how: 'Reach up, then pull one knee up as your arms come down. Alternate sides, quick but steady.', seconds: 30 },
];

const SIDE_TEXT = { leg: 'per leg', side: 'per side', arm: 'per arm' } as const;

function strengthMainReps(ctx: RxContext): string {
  return ctx.goals.includes('strength') && ctx.experience !== 'new' ? '6–8' : '8–10';
}

export function prescribe(ex: Exercise, main: boolean, ctx: RxContext): Prescribed {
  const focus = ex.focusTags.some((t) => ctx.focusAreas.includes(t));
  const baseReps = main ? '10–12' : '12–15';
  let sets = 3;
  let reps = baseReps;
  let restMin = 60;
  let restMax = 90;

  switch (ctx.phase) {
    case 'strength':
      if (main) {
        sets = 4;
        reps = strengthMainReps(ctx);
        restMin = 90;
        restMax = 120;
      } else {
        reps = '10–12';
      }
      break;
    case 'shape':
      if (focus) sets = 4;
      break;
    case 'build':
      if (main) {
        sets = 4;
        reps = strengthMainReps(ctx);
        restMin = 90;
        restMax = 120;
      } else {
        reps = '10–12';
        if (focus) sets = 4;
      }
      break;
    default:
      break;
  }

  // Maintain & energized: Strength/Shape/Build stay, one set fewer on accessories.
  if (ctx.goals.includes('maintain') && !main && ['strength', 'shape', 'build'].includes(ctx.phase)) {
    sets = Math.max(2, sets - 1);
  }
  if (ctx.recovery || ctx.taper) sets = 2;
  const defaultRest = restMin;
  [restMin, restMax] = sexAdjustedRest(restMin, restMax, main, ctx.sex);
  const restShift = restMin - defaultRest;

  const side = ex.unit !== 'reps' && ex.sideLabel ? ` ${SIDE_TEXT[ex.sideLabel]}` : '';
  let rx: string;
  let shownReps = reps;
  if (ex.rirOnly) {
    rx = `${sets} sets · stop 2 reps before failure`;
    shownReps = '';
  } else if (ex.fixedReps) {
    shownReps = ex.unit === 'seconds' ? `${ex.fixedReps} sec` : ex.fixedReps;
    rx = `${sets} × ${shownReps}${side}`;
  } else {
    rx = `${sets} × ${reps}${side}`;
  }
  const changed = sets !== 3 || (!ex.fixedReps && !ex.rirOnly && reps !== baseReps);
  return { exercise: ex, main, focus, sets, reps: shownReps, rx, changed, restMin, restMax, ...(restShift ? { restShift } : {}) };
}

/** Rest for a phase as people see it on the plan, from the same rules as the workouts (so it includes sex differences). */
export function phaseRest(phase: PhaseName, sex?: Sex): string {
  const ctx: RxContext = { phase, goals: ['tone'], experience: 'some', focusAreas: [], recovery: false, taper: false, sex };
  const main = prescribe(EXERCISES[0], true, ctx);
  const other = prescribe(EXERCISES[0], false, ctx);
  const f = (x: Prescribed) => `${x.restMin}–${x.restMax} sec`;
  return main.restMin === other.restMin && main.restMax === other.restMax ? f(main) : `${f(main)} main lifts · ${f(other)} others`;
}

/** About how long one set takes to do, and moving between exercises in a superset or circuit, in minutes. */
const WORK_MIN = 0.75;
const SWITCH_MIN = 0.25;

/**
 * Minutes for a list of prescriptions: 5 min warm-up + 2.5 min per main set +
 * 1.75 min per accessory set (a set plus the default rest), adjusted for any
 * longer or shorter rest. In a superset or circuit, each round is one set of
 * every exercise back to back (0.75 min each, 0.25 min to switch), then one rest
 * (the longest any of them needs), so a group takes less time than the same sets
 * done one exercise at a time.
 */
export function sessionMinutes(list: Prescribed[]): number {
  let total = 5;
  for (const g of groupsOf(list)) {
    const rounds = Math.max(...g.map((p) => p.sets));
    for (let r = 1; r <= rounds; r++) {
      const inRound = g.filter((p) => p.sets >= r);
      const rest = Math.max(...inRound.map((p) => (p.main ? 2.5 : 1.75) - WORK_MIN + (p.restShift ?? 0) / 60));
      total += inRound.length * WORK_MIN + (inRound.length - 1) * SWITCH_MIN + rest;
    }
    const finisher = g[0].group?.finisher;
    if (finisher) total += finisher.seconds / 60 + SWITCH_MIN;
  }
  return total;
}

/** Consecutive exercises that share a group, or each exercise on its own. */
export function groupsOf(list: Prescribed[]): Prescribed[][] {
  const out: Prescribed[][] = [];
  for (const p of list) {
    const last = out[out.length - 1];
    if (p.group && last?.[0].group?.label === p.group.label) last.push(p);
    else out.push([p]);
  }
  return out;
}

type Region = 'lower' | 'push' | 'pull' | 'other';
const REGION: Record<Pattern, Region> = {
  squat: 'lower', hinge: 'lower', lunge: 'lower', bridge: 'lower',
  hpush: 'push', vpush: 'push', triceps: 'push', lateral_raise: 'push',
  hpull: 'pull', vpull: 'pull', biceps: 'pull', rear_delt: 'pull',
  core_ext: 'other', core_rot: 'other', calf: 'other',
};
const QUADS: ReadonlySet<Pattern> = new Set(['squat', 'lunge']);
const HIPS: ReadonlySet<Pattern> = new Set(['hinge', 'bridge']);

/** Two exercises that can be done back to back without one tiring the muscles the other needs. */
function nonCompeting(a: Pattern, b: Pattern): boolean {
  const ra = REGION[a];
  const rb = REGION[b];
  if (ra !== rb || ra === 'other') return true;
  // A squat or lunge (mostly quads) with a hinge or bridge (mostly hips and hamstrings).
  return ra === 'lower' && ((QUADS.has(a) && HIPS.has(b)) || (HIPS.has(a) && QUADS.has(b)));
}

/**
 * Supersets and circuits for short sessions. Each main lift is paired with the
 * next main lift if they don't compete (push with pull, upper with lower, a
 * squat with a hinge), otherwise with a lighter move that doesn't (core, calves,
 * or another area), or failing that a different movement for the same area
 * (an overhead press with a chest fly). The other moves go in circuits of 3, or
 * supersets of 2.
 */
export function groupForShortSession(list: Prescribed[], opts: { finisher?: boolean; lowImpact?: boolean } = {}): Prescribed[] {
  const plain = list.map(({ group: _g, ...p }) => (void _g, p as Prescribed));
  const chunks: Prescribed[][] = [];
  const mains = plain.filter((p) => p.main);
  const others = plain.filter((p) => !p.main);
  for (let i = 0; i < mains.length; i++) {
    const a = mains[i];
    const b = mains[i + 1];
    if (b && nonCompeting(a.exercise.pattern, b.exercise.pattern)) {
      chunks.push([a, b]);
      i++;
      continue;
    }
    // A non-competing move if there is one; otherwise (a push or pull day) a different movement for the same area.
    let j = others.findIndex((o) => nonCompeting(a.exercise.pattern, o.exercise.pattern));
    if (j < 0) j = others.findIndex((o) => o.exercise.pattern !== a.exercise.pattern);
    chunks.push(j >= 0 ? [a, others.splice(j, 1)[0]] : [a]);
  }
  let at = 0;
  while (at < others.length) {
    const n = others.length - at;
    const size = n === 4 ? 2 : Math.min(3, n);
    chunks.push(others.slice(at, at + size));
    at += size;
  }
  let letter = 0;
  return chunks.flatMap((c) => {
    if (c.length === 1) return c;
    const label = String.fromCharCode(65 + letter++);
    const kind = c.length === 2 ? 'superset' : 'circuit';
    const pool = opts.lowImpact ? LOW_IMPACT_FINISHERS : FINISHERS;
    const finisher = opts.finisher ? pool[(letter - 1) % pool.length] : undefined;
    // The timer runs after the last exercise of a round, for the longest rest any of them needs.
    const restMin = Math.max(...c.map((p) => p.restMin));
    const restMax = Math.max(...c.map((p) => p.restMax));
    return c.map((p, i) => ({ ...p, group: { label, kind, index: i + 1, size: c.length, ...(finisher ? { finisher } : {}) }, ...(i === c.length - 1 ? { restMin, restMax } : {}) }));
  });
}

/** Drops accessories from the end until the session fits. Main lifts are never trimmed. With `grouped`, supersets and circuits are re-formed each time. */
export function trimToFit(list: Prescribed[], minutes: number, grouped: false | { finisher?: boolean; lowImpact?: boolean } = false): Prescribed[] {
  let out = grouped ? groupForShortSession(list, grouped) : [...list];
  while (sessionMinutes(out) > minutes) {
    let idx = -1;
    for (let i = out.length - 1; i >= 0; i--) {
      if (!out[i].main) {
        idx = i;
        break;
      }
    }
    if (idx === -1) break;
    out.splice(idx, 1);
    if (grouped) out = groupForShortSession(out, grouped);
  }
  return out;
}

/** Minutes a grouped 30-minute session may run over: about 30–35 minutes in all. */
export const GROUPED_EXTRA_MIN = 5;

/** Women's 30-minute sessions use supersets and circuits to fit more exercises in. */
export function usesGroups(sessionLength: number, sex?: Sex): boolean {
  return sex === 'female' && sessionLength <= 30;
}

/**
 * Training principles are the same for everyone; rest is where the evidence
 * shows a reliable difference. Women typically recover faster between sets
 * (more fatigue-resistant muscle), so accessory rest is 15 s shorter. Men
 * typically lift heavier absolute loads on the main lifts, which need longer to
 * recover from, so main-lift rest is 30 s longer.
 */
export function sexAdjustedRest(min: number, max: number, main: boolean, sex?: Sex): [number, number] {
  if (sex === 'female' && !main) return [min - 15, max - 15];
  if (sex === 'male' && main) return [min + 30, max + 30];
  return [min, max];
}

/**
 * New lifters start from where they are. Women typically have less upper-body
 * strength relative to body weight, so a new lifter's push-up starts on an
 * incline (hands on a counter) during Foundation, then moves to the floor
 * (the push-up keeps "hands on a counter if needed"). Never when the workout
 * already has an incline push-up.
 */
function startingVariant(id: string, ctx: { experience: Experience; sex?: Sex }, slotIds: string[]): string {
  if (ctx.experience === 'new' && ctx.sex === 'female' && id === 'pushup' && !slotIds.includes('bw-incline-pushup')) return 'bw-incline-pushup';
  return id;
}

/**
 * The exercise a slot shows: the person's swap if they made one (saved under
 * the slot's exercise or the starting variant they were shown), otherwise the
 * starting variant during Foundation, otherwise the slot's exercise.
 */
function resolveSlot(slotId: string, slotIds: string[], ctx: RxContext, swaps: Record<string, string>): string {
  const variant = startingVariant(slotId, ctx, slotIds);
  const to = swaps[slotId] ?? (variant !== slotId ? swaps[variant] : undefined);
  if (to && BY_ID.has(to)) return to;
  return ctx.phase === 'foundation' ? variant : slotId;
}

/** Every exercise id each workout can show (slot, starting variant, swap), for checking what's already in a session. */
export function possibleExerciseIds(key: WorkoutKey, equipment: Equipment, focusAreas: FocusArea[], ctx: { experience: Experience; sex?: Sex }, swaps: Record<string, string> = {}): string[] {
  const slots = workoutSlots(key, equipment, focusAreas);
  const ids = slots.map((s) => s.id);
  return slots.flatMap((s) => {
    const variant = startingVariant(s.id, ctx, ids);
    return [s.id, variant, swaps[s.id], swaps[variant]].filter((x): x is string => !!x);
  });
}

export function buildWorkout(
  key: WorkoutKey,
  equipment: Equipment,
  sessionLength: number,
  ctx: RxContext,
  swaps: Record<string, string> = {},
): Prescribed[] {
  const slots = workoutSlots(key, equipment, ctx.focusAreas);
  const ids = slots.map((s) => s.id);
  const list = slots.map((s) => prescribe(exerciseById(resolveSlot(s.id, ids, ctx, swaps)), s.main, ctx));
  // Grouped sessions may run to about 35 minutes ("30–35"), the room supersets and circuits need to add exercises.
  // Each superset or circuit ends with a 30-second cardio finisher, except in lighter weeks (recovery, the final 10 days).
  const grouped = usesGroups(sessionLength, ctx.sex);
  return trimToFit(list, grouped ? sessionLength + GROUPED_EXTRA_MIN : sessionLength, grouped && { finisher: !ctx.recovery && !ctx.taper, lowImpact: ctx.lowImpact });
}

// Patterns that can stand in for each other when a joint needs a break.
const KINDER: Partial<Record<Pattern, Pattern[]>> = {
  squat: ['bridge', 'hinge'],
  lunge: ['bridge', 'hinge'],
  hinge: ['bridge'],
  vpush: ['hpush', 'lateral_raise'],
  hpush: ['vpush'],
  vpull: ['hpull'],
  hpull: ['vpull'],
  core_ext: ['core_rot'],
};

/** Exercises that can replace `id` with this equipment: the same movement first, then gentler related ones. */
export function alternativesFor(id: string, equipment: Equipment): { exercise: Exercise; same: boolean }[] {
  const ex = exerciseById(id);
  const allowed = ALLOWED_EQUIPMENT[equipment];
  const pool = (patterns: Pattern[]) => EXERCISES.filter((e) => e.id !== id && patterns.includes(e.pattern) && allowed.includes(e.equipment));
  return [...pool([ex.pattern]).map((e) => ({ exercise: e, same: true })), ...pool(KINDER[ex.pattern] ?? []).map((e) => ({ exercise: e, same: false }))];
}

/** Equipment for a given date: a temporary change if one covers it, else the usual. */
export function equipmentOn(p: { equipment: Equipment; equipmentOverrides?: { from: string; to: string; equipment: Equipment }[] }, date: string): Equipment {
  return p.equipmentOverrides?.find((o) => o.from <= date && date <= o.to)?.equipment ?? p.equipment;
}

export const WARMUP: Record<Equipment, string> = {
  home_db: '20 squats · 10 glute bridges · 10 arm circles each way · 10 light rows',
  gym: '5 min easy bike or rower · 10 bodyweight squats · 10 band pull-aparts or light rows',
  bodyweight: '20 squats · 10 glute bridges · 10 arm circles each way · 10 incline push-ups',
};

export function weightTip(phase: PhaseName, units: 'imperial' | 'metric'): string {
  const light = units === 'imperial' ? 'often 5–12 lb' : 'often 2–5 kg';
  switch (phase) {
    case 'foundation':
      return `Pick a weight where the last 2 reps feel hard, with about 2 left in you. Raises and flys usually need light dumbbells (${light}).`;
    case 'maintain':
    case 'feelgood':
      return 'Keep the weights you have. The goal now is to feel strong and rested.';
    default:
      return 'Hit the top of the rep range on every set, with about 2 reps left in you? Go up to the next weight next time.';
  }
}
