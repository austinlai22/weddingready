import type { Activity, Equipment, Experience, FocusArea, Goal, Sex } from '../types';
import { DAY_NAMES } from './dates';
import { OLDER_ADULT_AGE } from './nutrition';
import { validateTemplate } from './schedule';
import { defaultWeekTemplate, isHardActivity, placeStrengthDays } from './split';

// "Choose for me": a week for someone who doesn't know how many days to train.
// Rules, not guesswork, from widely used guidance:
// - New lifters progress well on 2–3 full-body sessions a week; 3 trains each
//   muscle three times a week, which is plenty while learning the moves.
// - Lifters with some experience and a strength goal do well on an
//   upper/lower split (4 days); experienced ones with a long runway, 5.
// - Adults are advised to get about 150 minutes of moderate activity a week
//   alongside strength training; easy cardio fills the gap without hurting
//   recovery, a little more of it when the goal is losing fat.
// - A week already full of hard sessions gets one fewer strength day.
// - From 65, recovery between hard sessions takes longer, so no 5-day split;
//   WHO advises balance work alongside strength, which goes in the warm-up.
// - Women start from a different default (an owner decision for busy weeks,
//   not a claim about sex differences): 5 workout days a week with 2 rest days,
//   counting what they already do, and 30-minute strength sessions (supersets
//   and circuits, about 30–35 minutes; see groupForShortSession). New lifters
//   keep 2–3 full-body days and fill the rest with easy cardio; from 65, at most
//   4 strength days. Everything stays editable.

export { EASY_CARDIO_ID } from '../types';
import { EASY_CARDIO_ID } from '../types';
export const EASY_CARDIO_LABEL = 'Easy cardio';

export interface WeekRecommendation {
  strengthDays: 2 | 3 | 4 | 5;
  /** Set when the recommendation also picks a session length (the women's default). */
  sessionMinutes?: 30 | 45 | 60;
  /** Easy cardio to add (as an activity on chosen days), or null when what they do already covers it. */
  cardio: Activity | null;
  reasons: string[];
}

interface Inputs {
  goals: Goal[];
  experience: Experience;
  weeksToWedding: number;
  /** What they already do (any earlier easy-cardio suggestion is ignored). */
  activities: Activity[];
  dailyWalkMinutes?: number;
  /** Years; changes the advice from 65. */
  age?: number;
  equipment: Equipment;
  focusAreas: FocusArea[];
  /** Women get the 5-workout-day default (see above). */
  sex?: Sex;
}

/** Workout days a week for the women's default: 2 rest days. */
export const WOMEN_WORKOUT_DAYS = 5;
export const WOMEN_SESSION_MINUTES = 30;

/** Days that already have a workout: runs, rides, Pilates, yoga, workout classes, sports, other. Walks and suggested easy cardio don't count. */
export function workoutDays(activities: Activity[]): Set<number> {
  return new Set(activities.filter((a) => a.type !== 'walk' && a.id !== EASY_CARDIO_ID).flatMap((a) => a.days.filter((d) => d >= 0 && d <= 6)));
}

/** The women's default: strength days that bring the week to 5 workout days, within the experience and age limits and the recovery rules. */
export function womensStrengthDays(i: Inputs): { days: 2 | 3 | 4 | 5; cap: 'new' | 'older' | null } {
  const own = i.activities.filter((a) => a.id !== EASY_CARDIO_ID);
  if (i.weeksToWedding < 4) return { days: 2, cap: null };
  const maintainOnly = i.goals.length === 1 && i.goals[0] === 'maintain';
  let cap = 5;
  let why: 'new' | 'older' | null = null;
  if (i.experience === 'new') {
    cap = i.weeksToWedding >= 8 && !maintainOnly ? 3 : 2;
    why = 'new';
  } else if ((i.age ?? 0) >= OLDER_ADULT_AGE) {
    cap = 4;
    why = 'older';
  }
  let days = Math.max(2, Math.min(cap, WOMEN_WORKOUT_DAYS - workoutDays(own).size));
  // Fewer if the week can't keep the recovery rules with that many.
  while (days > 2 && validateTemplate(defaultWeekTemplate(days, own, i.equipment, i.focusAreas), i.equipment, i.focusAreas).some((w) => w.severity === 'rule')) days--;
  return { days: days as 2 | 3 | 4 | 5, cap: days === cap ? why : null };
}

function recommendWomensWeek(i: Inputs): WeekRecommendation {
  const own = i.activities.filter((a) => a.id !== EASY_CARDIO_ID);
  const { days, cap } = womensStrengthDays(i);
  const already = workoutDays(own);
  const reasons: string[] = [];
  if (i.weeksToWedding < 4) {
    reasons.push('With under a month to go, 2 full-body days keep you strong without anything new to recover from.');
    return { strengthDays: 2, sessionMinutes: WOMEN_SESSION_MINUTES, cardio: null, reasons };
  }
  reasons.push(
    `${WOMEN_WORKOUT_DAYS} workout days a week with 2 rest days, and 30–35 minute strength sessions using supersets and circuits: a starting point built for busy weeks${already.size ? `, counting the ${already.size} day${already.size === 1 ? '' : 's'} you already work out` : ''}. Change anything below.`,
  );
  reasons.push(`${days} strength days${days <= 3 ? ', full body' : days === 4 ? ', upper and lower body' : ' (upper, lower, push, pull, legs)'}.`);
  if (cap === 'new') reasons.push('New lifters start with full-body days and a rest day between them while learning the moves; easy cardio fills the other workout days.');
  if (cap === 'older') reasons.push('From 65, recovery takes a little longer, so the plan stops at 4 strength days. Each warm-up includes a short balance drill, which the WHO advises from 65.');
  // Easy cardio fills the week up to 5 workout days, on free days only, so 2 rest days stay free.
  const strength = new Set(placeStrengthDays(days, own, i.equipment, i.focusAreas));
  const free = [0, 1, 2, 3, 4, 5, 6].filter((d) => !strength.has(d) && !already.has(d));
  const want = Math.max(0, Math.min(free.length - 2, WOMEN_WORKOUT_DAYS - new Set([...strength, ...already]).size));
  if (want <= 0) return { strengthDays: days, sessionMinutes: WOMEN_SESSION_MINUTES, cardio: null, reasons };
  const pick = [...free].sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3)).slice(0, want).sort((a, b) => a - b);
  reasons.push(`${pick.length} easy cardio session${pick.length === 1 ? '' : 's'} of 30 minutes (${pick.map((d) => DAY_NAMES[d]).join(', ')}): a brisk walk, bike or swim at a pace you could talk through.`);
  return { strengthDays: days, sessionMinutes: WOMEN_SESSION_MINUTES, cardio: { id: EASY_CARDIO_ID, type: 'walk', label: EASY_CARDIO_LABEL, days: pick, minutes: 30 }, reasons };
}

const ACTIVE_MINUTES_GOAL = 150;
const MINUTES_PER_HARD_SESSION = 45;

function strengthDaysFor(i: Inputs): { days: 2 | 3 | 4 | 5; why: string } {
  if (i.weeksToWedding < 4) return { days: 2, why: 'With under a month to go, 2 full-body days keep you strong without anything new to recover from.' };
  const wantsStrength = i.goals.includes('strength');
  if (i.experience === 'new') {
    return i.weeksToWedding >= 8 && !(i.goals.length === 1 && i.goals[0] === 'maintain')
      ? { days: 3, why: '3 full-body strength days: the most reliable start for someone new. Each muscle gets worked three times a week while you learn the moves, with a rest day between sessions.' }
      : { days: 2, why: '2 full-body strength days: enough to build the habit and get stronger, with plenty of recovery.' };
  }
  const older = (i.age ?? 0) >= OLDER_ADULT_AGE;
  if (i.experience === 'experienced' && wantsStrength && i.weeksToWedding >= 12 && older) {
    return { days: 4, why: '4 days, upper and lower body: every muscle twice a week. From 65, recovery takes a little longer, so the plan stops short of 5 days.' };
  }
  if (i.experience === 'experienced' && wantsStrength && i.weeksToWedding >= 12) {
    return { days: 5, why: '5 days (upper, lower, push, pull, legs): every muscle twice a week, the volume an experienced lifter needs to keep progressing.' };
  }
  if (wantsStrength || i.experience === 'experienced') {
    return { days: 4, why: '4 days, upper and lower body: every muscle twice a week, and back-to-back days are fine because they work different muscles.' };
  }
  return { days: 3, why: '3 full-body strength days: every muscle trained regularly, with a rest day between sessions.' };
}

export function recommendWeek(i: Inputs): WeekRecommendation {
  if (i.sex === 'female') return recommendWomensWeek(i);
  const own = i.activities.filter((a) => a.id !== EASY_CARDIO_ID);
  const hardSessions = own.filter((a) => isHardActivity(a.type)).reduce((t, a) => t + new Set(a.days).size, 0);
  const first = strengthDaysFor(i);
  let days = first.days;
  const reasons = [first.why];
  if ((i.age ?? 0) >= OLDER_ADULT_AGE) reasons.push('Each warm-up includes a short balance drill, which the WHO advises from 65 alongside strength training.');
  if (hardSessions >= 4 && days > 2) {
    days = (days - 1) as 2 | 3 | 4;
    reasons.push(`One fewer strength day because you already do ${hardSessions} hard sessions a week; recovery matters as much as the training.`);
  }

  // Easy cardio to reach ~150 active minutes, counting what they already do.
  const walkPerWeek = (i.dailyWalkMinutes ?? 0) >= 20 ? (i.dailyWalkMinutes ?? 0) * 7 : 0;
  const ownMinutes = hardSessions * MINUTES_PER_HARD_SESSION + walkPerWeek;
  const losingFat = i.goals.includes('lose_fat');
  const want = losingFat ? { sessions: 3, minutes: 35 } : { sessions: 2, minutes: 30 };
  const shortfall = ACTIVE_MINUTES_GOAL + (losingFat ? 45 : 0) - ownMinutes;
  const sessions = i.weeksToWedding < 4 ? 0 : Math.min(want.sessions, Math.max(0, Math.ceil(shortfall / want.minutes)));

  let cardio: Activity | null = null;
  if (sessions > 0) {
    const strength = new Set(placeStrengthDays(days, own, i.equipment, i.focusAreas));
    const busy = new Set(own.filter((a) => isHardActivity(a.type)).flatMap((a) => a.days));
    // Free days first (no lifting, no hard session), spread out; then strength days if needed.
    const free = [0, 1, 2, 3, 4, 5, 6].filter((d) => !strength.has(d) && !busy.has(d));
    const pick: number[] = [];
    const spread = [...free].sort((a, b) => Math.abs(a - 3) - Math.abs(b - 3)); // a mid-week day first
    for (const d of spread) {
      if (pick.length >= sessions) break;
      if (!pick.some((p) => Math.abs(p - d) === 1)) pick.push(d);
    }
    for (const d of [...free, ...[...strength].sort()]) {
      if (pick.length >= sessions) break;
      if (!pick.includes(d)) pick.push(d);
    }
    pick.sort((a, b) => a - b);
    cardio = { id: EASY_CARDIO_ID, type: 'walk', label: EASY_CARDIO_LABEL, days: pick, minutes: want.minutes };
    reasons.push(
      `${pick.length} easy cardio session${pick.length === 1 ? '' : 's'} of ${want.minutes} minutes (${pick.map((d) => DAY_NAMES[d]).join(', ')}): a brisk walk, bike or swim at a pace you could talk through. ` +
        (losingFat ? 'With your strength days that’s a steady amount of activity for losing fat, without getting in the way of recovery.' : 'With your strength days that’s about the 150 active minutes a week adults are advised to get.'),
    );
  } else if (i.weeksToWedding >= 4) {
    reasons.push('No extra cardio: what you already do covers the 150 active minutes a week adults are advised to get.');
  }
  return { strengthDays: days, cardio, reasons };
}
