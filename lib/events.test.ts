import { describe, expect, it } from 'vitest';
import { PROTOTYPE_USER } from './engine/fixtures';
import { encodePlan, handoffFromProfile } from './handoff';
import { coachRequestFor, eventProblem, eventsOn, upcomingEvents } from './events';
import { ProfileSchema } from './state/schema';
import type { Profile, WeddingEvent } from './types';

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

  it('never leave the device: not in plan codes, not in the coach request', () => {
    const code = encodePlan(handoffFromProfile(withEvents));
    const decoded = Buffer.from(code.split('.')[1], 'base64url').toString('utf8');
    expect(decoded).not.toMatch(/bachelorette|2027-06-12|2027-05-01/);
    const ask = coachRequestFor(party, '2027-06-12');
    expect(ask).toBe('I have a party on Saturday and can’t train that day. Can you move that session?');
    expect(ask).not.toMatch(/Sam/);
  });
});
