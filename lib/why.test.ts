import { describe, expect, it } from 'vitest';
import { PROTOTYPE_USER } from './engine/fixtures';
import { addDays } from './engine/dates';
import { buildPlan, dayPlan, targetsFor, type StrengthSession } from './engine/plan';
import type { Profile } from './types';
import { whyCalories, whyPhases, whyProtein, whySession, type Why } from './why';

const user = (p: Partial<Profile> = {}): Profile => ({ ...PROTOTYPE_USER, ...p });
const row = (w: Why, label: string) => w.rows.find((r) => r.label === label);
const kcal = (s: string) => Number(s.replace(/[^\d]/g, ''));

describe('Explain this', () => {
  it('works calories out as a sum that matches the targets shown', () => {
    const plan = buildPlan(user());
    const date = '2026-12-01';
    const t = targetsFor(plan, date);
    const w = whyCalories(plan, t, date);
    expect(kcal(row(w, 'Your body at rest')!.value)).toBe(t.bmr);
    expect(row(w, 'Your daily activity')!.value).toBe(t.factor.toFixed(2));
    expect(kcal(row(w, 'You burn about')!.value)).toBe(t.tdee);
    expect(kcal(row(w, 'To lose fat')!.value)).toBe(t.deficit);
    expect(row(w, 'Daily aim')!.value).toBe(`~${t.kcalRange[0].toLocaleString('en-US')}–${t.kcalRange[1].toLocaleString('en-US')} kcal`);
    expect(row(w, 'Your daily activity')!.note).toMatch(/^Desk job, 4 sessions a week, 60 min of walking a day\.$/);
    // tdee - deficit is the target the range is built around.
    expect(t.tdee - t.deficit).toBeCloseTo(t.kcal, -1);
  });

  it('says which rule capped the deficit', () => {
    const date = '2026-12-01';
    const strong = buildPlan(user({ weightKg: 110, heightCm: 185, sex: 'male', goals: ['lose_fat', 'strength'], job: 'on_feet' }));
    expect(row(whyCalories(strong, targetsFor(strong, date), date), 'To lose fat')!.note).toMatch(/500 kcal/);
    const gentle = buildPlan(user());
    expect(row(whyCalories(gentle, targetsFor(gentle, date), date), 'To lose fat')!.note).toMatch(/15%|lose at most 0\.75%/);
    const older = buildPlan(user({ age: 70, weightKg: 75, heightCm: 195, sex: 'male', job: 'on_feet' }));
    expect(row(whyCalories(older, targetsFor(older, date), date), 'To lose fat')!.note).toMatch(/0\.5%.*From 65/);
  });

  it('explains a day with no deficit without inventing one', () => {
    const plan = buildPlan(user({ goals: ['tone'] }));
    const w = whyCalories(plan, targetsFor(plan, '2026-12-01'), '2026-12-01');
    expect(row(w, 'Deficit')).toMatchObject({ value: '0 kcal', note: expect.stringMatching(/don’t include losing fat/) });
    const p = buildPlan(user({ safety: { pregnantOrPostpartum: true, edHistory: false, medicalCondition: false } }));
    expect(row(whyCalories(p, targetsFor(p, '2026-12-01'), '2026-12-01'), 'Deficit')!.note).toMatch(/pregnant/);
    const lose = buildPlan(user());
    const late = addDays(lose.timeline.maintainStartDate, 3);
    expect(row(whyCalories(lose, targetsFor(lose, late), late), 'Deficit')!.note).toMatch(/^Maintain started/);
  });

  it('works protein out from weight, in the person’s units', () => {
    const plan = buildPlan(user());
    const t = targetsFor(plan, '2026-12-01');
    const w = whyProtein(plan, t);
    expect(row(w, 'Your weight')!.value).toBe('135 lb');
    expect(row(w, 'Protein per pound')!.value).toBe('0.7–0.9 g');
    expect(row(w, 'Daily aim')!.value).toBe(`${t.protein[0]}–${t.protein[1]} g`);
    const big = buildPlan(user({ weightKg: 110, units: 'metric' }));
    expect(row(whyProtein(big, targetsFor(big, '2026-12-01')), 'Weight it’s based on')!.note).toMatch(/BMI of 27/);
  });

  it('explains a session from its real sets, reps and rest', () => {
    const plan = buildPlan(user());
    // First strength day of the plan (Foundation).
    let date = plan.profile.startDate;
    let s: StrengthSession | undefined;
    while (!s) {
      s = dayPlan(plan, null, date).sessions.find((x): x is StrengthSession => x.kind === 'strength');
      if (!s) date = addDays(date, 1);
    }
    const day = dayPlan(plan, null, date);
    const w = whySession(plan, day, s);
    expect(row(w, 'Phase')!.value).toBe('Foundation');
    expect(row(w, 'Main lifts')!.value).toBe('3 × 10–12');
    expect(row(w, 'Rest, main lifts')!.value).toBe('60–90 sec');
    expect(row(w, 'Rest, other moves')).toMatchObject({ value: '45–75 sec', note: expect.stringMatching(/15 sec shorter/) });
    // A recovery week says so.
    const rec = plan.timeline.recoveryWeeks[0];
    const recDate = addDays(plan.timeline.startMonday, (rec - 1) * 7);
    for (let d = 0; d < 7; d++) {
      const dp = dayPlan(plan, null, addDays(recDate, d));
      const rs = dp.sessions.find((x): x is StrengthSession => x.kind === 'strength');
      if (rs) {
        expect(row(whySession(plan, dp, rs), 'Recovery week')!.value).toBe('2 sets');
        break;
      }
    }
  });

  it('explains the phase dates from the wedding and fitting', () => {
    const plan = buildPlan(user({ fittingDate: '2027-09-12' }));
    const w = whyPhases(plan);
    expect(row(w, 'Fitting')!.note).toMatch(/2 weeks before/);
    expect(w.rows.map((r) => r.label)).toEqual(['Wedding', 'Fitting', 'Foundation', 'Strength', 'Shape', 'Maintain', 'Lighter weeks', 'Final 10 days']);
    expect(row(w, 'Shape')!.note).toMatch(/tone goal/);
    expect(row(w, 'Lighter weeks')).toBeDefined();
    const short = buildPlan(user({ weddingDate: '2026-12-05' }));
    expect(row(whyPhases(short), 'Feel-good')).toBeDefined();
  });
});
