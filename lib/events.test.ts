import { describe, expect, it } from 'vitest';
import { PROTOTYPE_USER } from './engine/fixtures';
import { encodePlan, handoffFromProfile } from './handoff';
import { bigNightMoves, eventProblem, eventsOn, upcomingEvents } from './events';
import { ProfileSchema } from './state/schema';
import { buildPlan } from './engine/plan';
import { validateTemplate } from './engine/schedule';
import type { Profile, WeddingEvent, WeekTemplate } from './types';

const party: WeddingEvent = { id: 'a', kind: 'party', date: '2027-06-12', label: 'Sam’s bachelorette' };
const trip: WeddingEvent = { id: 'b', kind: 'travel', date: '2027-05-01', endDate: '2027-05-05' };
const withEvents: Profile = { ...PROTOTYPE_USER, events: [party, trip] };

describe('wedding events', () => {
  it('finds the events on a day, including every day of a trip', () => {
    expect(eventsOn(withEvents, '2027-06-12')).toEqual([party]);
    expect(eventsOn(withEvents, '2027-05-03')).toEqual([trip]);
    expect(eventsOn(withEvents, '2027-05-06')).toEqual([]);
    expect(upcomingEvents(withEvents, '2027-05-04').map((e) => e.id)).toEqual(['b', 'a']);
    expect(upcomingEvents(withEvents, '2027-05-06').map((e) => e.id)).toEqual(['a']);
  });

  it('checks dates before saving', () => {
    expect(eventProblem({ kind: 'party', date: '' }, '2027-01-01', '2027-10-17')).toMatch(/Pick a date/);
    expect(eventProblem({ kind: 'party', date: '2026-12-01' }, '2027-01-01', '2027-10-17')).toMatch(/passed/);
    expect(eventProblem({ kind: 'party', date: '2027-11-01' }, '2027-01-01', '2027-10-17')).toMatch(/after the wedding/);
    expect(eventProblem({ kind: 'travel', date: '2027-05-01' }, '2027-01-01', '2027-10-17')).toMatch(/last day/);
    expect(eventProblem({ kind: 'travel', date: '2027-05-01', endDate: '2027-04-30' }, '2027-01-01', '2027-10-17')).toMatch(/end after/);
    expect(eventProblem({ kind: 'travel', date: '2027-05-01', endDate: '2027-05-05' }, '2027-01-01', '2027-10-17')).toBeNull();
  });

  it('are saved and validated with the profile', () => {
    expect(ProfileSchema.safeParse(withEvents).success).toBe(true);
    expect(ProfileSchema.safeParse({ ...withEvents, events: [{ ...trip, endDate: '2027-04-01' }] }).success).toBe(false);
    expect(ProfileSchema.safeParse({ ...withEvents, events: [{ ...party, kind: 'brunch' }] }).success).toBe(false);
    // Older saved data has no events at all.
    expect(ProfileSchema.safeParse(PROTOTYPE_USER).success).toBe(true);
  });

  it('never leave the device: not in plan codes', () => {
    const code = encodePlan(handoffFromProfile(withEvents));
    const decoded = Buffer.from(code.split('.')[1], 'base64url').toString('utf8');
    expect(decoded).not.toMatch(/bachelorette|2027-06-12|2027-05-01/);
  });
});

describe('a big night on a strength day', () => {
  const plan = buildPlan(PROTOTYPE_USER);
  const empty = { overrides: null, history: [] };
  const strengthOn = (t: WeekTemplate, d: number) => t.days[d].filter((x) => x.kind === 'strength').map((x) => x.id);

  it('offers only days that keep the recovery rules, and moves the session there this week only', () => {
    // Monday Nov 16 has Strength A; the party is that night.
    const m = bigNightMoves(plan, empty, {}, '2026-11-16', '2026-11-16')!;
    expect(m.from).toBe('2026-11-16');
    expect(m.options.length).toBeGreaterThan(0);
    for (const o of m.options) {
      expect(strengthOn(o.next, 0)).toEqual([]);
      expect(strengthOn(o.next, o.day)).toContain(m.sessionId);
      expect(validateTemplate(o.next, 'home_db', PROTOTYPE_USER.focusAreas).filter((w) => w.severity === 'rule')).toEqual([]);
    }
    expect(strengthOn(m.skip, 0)).toEqual([]);
  });

  it('works out a later week from its Monday, and does nothing for past or finished days', () => {
    const later = bigNightMoves(plan, empty, {}, '2026-11-26', '2026-11-16')!;
    expect(later.from).toBe('2026-11-23');
    expect(bigNightMoves(plan, empty, {}, '2026-11-16', '2026-11-17')).toBeNull();
    const done = { '2026-11-16': [bigNightMoves(plan, empty, {}, '2026-11-16', '2026-11-16')!.sessionId] };
    expect(bigNightMoves(plan, empty, done, '2026-11-16', '2026-11-16')).toBeNull();
    // A day with no strength session has nothing to move.
    expect(bigNightMoves(plan, empty, {}, '2026-11-17', '2026-11-16')).toBeNull();
  });
});
