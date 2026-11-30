// "Explain this": short, worked explanations of the numbers people see, built
// from the same engine values and rules that produced them (no AI, nothing sent
// anywhere). Each explanation is a few rows that read like a sum:
//   Your body at rest 1,380 kcal × 1.45 = 2,000 − 300 = ~1,580–1,840.

import { fmtShort } from './engine/dates';
import { OLDER_ADULT_AGE, STRENGTH_DEFICIT_CAP, bmi, calorieFloor, deficitSizing, weeklyLossCap, weeklySessions, weightAtBmi, type DeficitLimit, type Targets } from './engine/nutrition';
import { PHASE_COPY } from './engine/copy';
import type { DayPlan, Plan, StrengthSession } from './engine/plan';
import type { Prescribed } from './engine/workouts';

export interface WhyRow {
  /** How this row joins the one above it. */
  op?: '×' | '−' | '=';
  label: string;
  value: string;
  note?: string;
}

export interface Why {
  rows: WhyRow[];
  footnote?: string;
}

const LB_PER_KG = 2.20462;
const num = (n: number) => Math.round(n).toLocaleString('en-US');

function weightText(kg: number, units: 'imperial' | 'metric'): string {
  return units === 'imperial' ? `${num(kg * LB_PER_KG)} lb` : `${num(kg)} kg`;
}

const JOB_TEXT = { sitting: 'Desk job', mixed: 'Job that mixes sitting and moving', on_feet: 'On your feet at work' } as const;

function activityNote(plan: Plan): string {
  const p = plan.profile;
  const sessions = weeklySessions(p);
  const parts: string[] = [JOB_TEXT[p.job], `${sessions} ${sessions === 1 ? 'session' : 'sessions'} a week`];
  if (p.dailySteps) parts.push(`${num(p.dailySteps)} steps a day`);
  else if (p.dailyWalkMinutes) parts.push(`${p.dailyWalkMinutes} min of walking a day`);
  return parts.join(', ') + '.';
}

function limitNote(limit: DeficitLimit, plan: Plan): string {
  const p = plan.profile;
  switch (limit) {
    case 'gentle':
      return 'A gentle 15% of what you burn, so you still have energy to train.';
    case 'goal':
      return `Sized to reach your goal weight by ${fmtShort(plan.timeline.maintainStartDate)}, allowing for real life.`;
    case 'share':
      return 'Your goal would need more, but the plan stops at 20% of what you burn so training doesn’t suffer.';
    case 'strength':
      return `Capped at ${STRENGTH_DEFICIT_CAP} kcal, because bigger deficits hold back strength gains.`;
    case 'weekly': {
      const share = weeklyLossCap(p.age);
      const pct = share === 0.005 ? '0.5%' : '0.75%';
      const perWeek = share * p.weightKg;
      const amount = p.units === 'imperial' ? `${(perWeek * LB_PER_KG).toFixed(1)} lb` : `${perWeek.toFixed(1)} kg`;
      const older = p.age >= OLDER_ADULT_AGE ? ' From 65, dieting costs more muscle and bone, so the pace is gentler.' : '';
      return `Capped so you lose at most ${pct} of your weight a week (about ${amount}).${older}`;
    }
  }
}

/** Why the plan sets no deficit on this date. Mirrors deficitOn and the guardrails. */
function noDeficitNote(plan: Plan, date: string): string {
  const p = plan.profile;
  if (p.safety.pregnantOrPostpartum) return 'No deficit while pregnant or postpartum.';
  if (!p.goals.includes('lose_fat')) return 'Your goals don’t include losing fat, so you eat what you burn.';
  if (plan.shortTimeline) return 'With under 4 weeks to go, the plan skips any deficit.';
  if (p.goalReachedAt && date >= p.goalReachedAt) return 'You marked your goal as reached, so you eat what you burn.';
  if (date >= plan.timeline.maintainStartDate) {
    const forWhat = p.fittingDate && p.fittingDate < plan.timeline.weddingDate ? 'your fitting' : 'the day';
    return `Maintain started ${fmtShort(plan.timeline.maintainStartDate)}. Eating what you burn keeps your size steady for ${forWhat}.`;
  }
  return 'You’re already at your goal weight.';
}

/** Daily calories, worked from resting energy. Only for people who chose to see calorie numbers. */
export function whyCalories(plan: Plan, t: Targets, date: string): Why {
  const p = plan.profile;
  const rows: WhyRow[] = [
    {
      label: 'Your body at rest',
      value: `${num(t.bmr)} kcal`,
      note: p.sex === 'unspecified' ? 'From your age, height and weight, using the average of the standard equations.' : 'From your age, height, weight and sex (the Mifflin-St Jeor equation).',
    },
    { op: '×', label: 'Your daily activity', value: t.factor.toFixed(2), note: activityNote(plan) },
    { op: '=', label: 'You burn about', value: `${num(t.tdee)} kcal` },
  ];
  if (t.inDeficit) {
    const floor = calorieFloor(p, t.bmr);
    const sizing = deficitSizing(p, t.tdee, plan.deficitDays);
    // The floor stepped in when the deficit set is smaller than the rule asked for.
    const atFloor = t.deficit < Math.round(sizing.kcal) - 1;
    rows.push({
      op: '−',
      label: 'To lose fat',
      value: `${num(t.deficit)} kcal`,
      note: atFloor
        ? `Held back so you never eat under ${num(floor)} kcal${floor === t.bmr ? ', your resting needs' : ''}.`
        : limitNote(sizing.limit, plan),
    });
  } else {
    rows.push({ op: '−', label: 'Deficit', value: '0 kcal', note: noDeficitNote(plan, date) });
  }
  rows.push({ op: '=', label: 'Daily aim', value: `~${num(t.kcalRange[0])}–${num(t.kcalRange[1])} kcal`, note: 'A range, because estimates like these can be off by 10% or more.' });
  return { rows };
}

/** Daily protein, from body weight (or the weight at BMI 27 for a BMI of 30 or more). */
export function whyProtein(plan: Plan, t: Targets): Why {
  const p = plan.profile;
  const high = bmi(p.weightKg, p.heightCm) >= 30;
  const refKg = high ? weightAtBmi(27, p.heightCm) : p.weightKg;
  const imperial = p.units === 'imperial';
  return {
    rows: [
      high
        ? { label: 'Weight it’s based on', value: weightText(refKg, p.units), note: 'The weight at a BMI of 27. Protein needs follow muscle more than total weight.' }
        : { label: 'Your weight', value: weightText(refKg, p.units) },
      { op: '×', label: imperial ? 'Protein per pound' : 'Protein per kg', value: imperial ? '0.7–0.9 g' : '1.6–2.0 g' },
      { op: '=', label: 'Daily aim', value: `${t.protein[0]}–${t.protein[1]} g` },
    ],
    footnote: 'Muscle gains from training level off around 1.6 g per kg (0.7 g per pound). Going up to 2.0 g helps keep muscle while eating less.',
  };
}

const MAIN_REASON = {
  foundation: 'Moderate weight and more reps while you learn the moves.',
  strength: 'Fewer, heavier reps build strength.',
  shape: 'Moderate weight and more reps build shape.',
  build: 'Fewer, heavier reps build strength.',
  maintain: 'Enough to hold what you’ve built.',
  feelgood: 'Enough to hold what you’ve built.',
} as const;

const repsOf = (e: Prescribed) => `${e.sets} × ${e.reps}`;
const counted = (e: Prescribed) => !e.exercise.fixedReps && !e.exercise.rirOnly;

/** Sets, reps and rest for one strength session, from the phase and week it falls in. */
export function whySession(plan: Plan, day: DayPlan, s: StrengthSession): Why {
  const p = plan.profile;
  const phase = day.phase.name;
  const main = s.exercises.find((e) => e.main && counted(e));
  const other = s.exercises.find((e) => !e.main && !e.focus && counted(e));
  const focus = s.exercises.find((e) => !e.main && e.focus && counted(e));
  const rows: WhyRow[] = [{ label: 'Phase', value: day.phase.label, note: PHASE_COPY[phase].focus }];
  if (main) rows.push({ label: 'Main lifts', value: repsOf(main), note: day.recovery || day.taper ? undefined : MAIN_REASON[phase] });
  if (other) rows.push({ label: 'Other moves', value: repsOf(other) });
  if (focus && other && focus.sets > other.sets) rows.push({ label: 'Focus muscles', value: `+${focus.sets - other.sets} set`, note: 'Extra work where you asked for it.' });
  if (day.taper) rows.push({ label: 'Final 10 days', value: '2 sets', note: 'Same weights, less work, so you feel fresh on the day.' });
  else if (day.recovery) rows.push({ label: 'Recovery week', value: '2 sets', note: 'Every 6th week is lighter so your body can catch up. Same weights.' });
  const restNote =
    p.sex === 'female'
      ? 'Women tend to recover faster between sets, so rest on other moves is 15 sec shorter.'
      : p.sex === 'male'
        ? 'Heavier main lifts take longer to recover from, so their rest is 30 sec longer.'
        : 'Longer after heavy lifts, shorter after lighter moves.';
  const restOther = other ?? focus;
  const sec = (e: Prescribed) => `${e.restMin}–${e.restMax} sec`;
  if (main && restOther && sec(main) !== sec(restOther)) {
    rows.push({ label: 'Rest, main lifts', value: sec(main) }, { label: 'Rest, other moves', value: sec(restOther), note: restNote });
  } else {
    rows.push({ label: 'Rest', value: `${s.restMin}–${s.restMax} sec`, note: restNote });
  }
  const labels = [...new Set(s.exercises.flatMap((e) => (e.group ? [e.group.label] : [])))];
  if (labels.length) {
    rows.push({
      label: 'Supersets and circuits',
      value: labels.join(', '),
      note: `Exercises in a group are done back to back, one set of each, then you rest. That fits more exercises into a 30-minute session. Main lifts are paired with moves that don’t tire the same muscles.${s.exercises.some((e) => e.group?.finisher) ? ' Each group ends with a 30-second cardio finisher.' : ''}`,
    });
  }
  return { rows };
}

/** Why the phases fall where they do: worked back from the wedding and the fitting. */
export function whyPhases(plan: Plan): Why {
  const t = plan.timeline;
  const p = plan.profile;
  const rows: WhyRow[] = [{ label: 'Wedding', value: fmtShort(t.weddingDate), note: `${t.totalWeeks} ${t.totalWeeks === 1 ? 'week' : 'weeks'} away when the plan started. Everything works back from it.` }];
  if (plan.shortTimeline) {
    rows.push({ label: 'Feel-good', value: 'the whole plan', note: 'With under 4 weeks, one steady phase: no new moves and no deficit.' });
    return { rows };
  }
  const fitting = p.fittingDate && p.fittingDate < t.weddingDate ? p.fittingDate : undefined;
  if (fitting) {
    rows.push({
      label: 'Fitting',
      value: fmtShort(fitting),
      note: t.fittingConstrained
        ? 'Maintain should start 2 weeks before it, but that would cut the early phases too short, so it starts as early as it can.'
        : 'Maintain starts at least 2 weeks before it, so your size is steady for alterations.',
    });
  }
  // The phases before Maintain, in order, each with its length; the goal tilt goes on the phase it lengthens.
  const strengthOnly = p.goals.includes('strength') && !p.goals.includes('tone');
  const toneOnly = p.goals.includes('tone') && !p.goals.includes('strength');
  const PHASE_WHY: Partial<Record<string, string>> = {
    foundation: 'Learn the moves first.',
    strength: strengthOnly ? 'Heavier lifts. Your strength goal gives this phase a little more time.' : 'Heavier lifts.',
    shape: toneOnly ? 'Extra work for your focus muscles. Your tone goal gives this phase a little more time.' : 'Extra work for your focus muscles.',
    build: 'With under 4 months, Strength and Shape run together as one Build phase.',
  };
  for (const ph of t.phases.filter((x) => x.name !== 'maintain')) {
    rows.push({ label: ph.label, value: `${ph.weeks} ${ph.weeks === 1 ? 'week' : 'weeks'}`, note: PHASE_WHY[ph.name] });
  }
  rows.push({ label: 'Maintain', value: `from ${fmtShort(t.maintainStartDate)}`, note: fitting ? undefined : 'The last stretch holds what you’ve built.' });
  if (t.recoveryWeeks.length) {
    rows.push({ label: 'Lighter weeks', value: `${t.recoveryWeeks.length === 1 ? 'week' : 'weeks'} ${t.recoveryWeeks.join(', ')}`, note: 'Every 6th week after Foundation, so your body can catch up.' });
  }
  rows.push({ label: 'Final 10 days', value: `from ${fmtShort(t.taperStart)}`, note: 'Fewer sets and nothing new.' });
  return { rows };
}

