// Wedding-season events: the dates around a wedding that throw a plan off
// (parties, tastings, trips, extra fittings). Pure helpers; the UI decides what
// to show. Events stay on the device: they're not in plan codes and the coach
// never receives them.

import { addDays, DAY_NAMES, dayIndex, fmtShort, mondayOf } from './engine/dates';
import type { Plan } from './engine/plan';
import { replanWeek, type ReplanResult } from './engine/replan';
import { applyOps, cloneTemplate, templateForDate, type Schedule } from './engine/schedule';
import { equipmentOn } from './engine/workouts';
import type { EventKind, Profile, WeddingEvent, WeekTemplate } from './types';

export const EVENT_KIND_LABEL: Record<EventKind, string> = {
  fitting: 'Fitting',
  party: 'Party',
  tasting: 'Tasting',
  travel: 'Trip',
  rehearsal: 'Rehearsal dinner',
  other: 'Other',
};

/** Shown under each kind when adding one, so people know what fits. */
export const EVENT_KIND_HINT: Record<EventKind, string> = {
  fitting: 'Another fitting, besides the main one in Settings',
  party: 'Bachelor or bachelorette party, engagement party, shower',
  tasting: 'Menu or cake tasting',
  travel: 'Away from your usual gym or equipment',
  rehearsal: 'The night before, usually',
  other: 'Anything else that changes your day',
};

export function eventName(e: WeddingEvent): string {
  return e.label?.trim() || EVENT_KIND_LABEL[e.kind];
}

/** Events that cover `date` (a trip covers every day from its start to its end). */
export function eventsOn(p: Pick<Profile, 'events'>, date: string): WeddingEvent[] {
  return (p.events ?? []).filter((e) => (e.endDate ? e.date <= date && date <= e.endDate : e.date === date));
}

/** Events that haven't finished by `today`, soonest first. */
export function upcomingEvents(p: Pick<Profile, 'events'>, today: string): WeddingEvent[] {
  return (p.events ?? []).filter((e) => (e.endDate ?? e.date) >= today).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

export function eventDates(e: WeddingEvent): string {
  return e.endDate && e.endDate !== e.date ? `${fmtShort(e.date)}–${fmtShort(e.endDate)}` : `${DAY_NAMES[dayIndex(e.date)].slice(0, 3)}, ${fmtShort(e.date)}`;
}

/** A late night: the day's training is better done earlier, or moved. */
export const isBigNight = (e: WeddingEvent) => e.kind === 'party' || e.kind === 'rehearsal';

/** Validates a new event as entered; returns a problem to show, or null. */
export function eventProblem(e: Pick<WeddingEvent, 'kind' | 'date' | 'endDate'>, today: string, weddingDate: string): string | null {
  if (!e.date) return 'Pick a date.';
  if (e.date < today) return 'That date has passed.';
  if (e.date > weddingDate) return 'That’s after the wedding.';
  if (e.kind === 'travel') {
    if (!e.endDate) return 'Pick the last day of the trip.';
    if (e.endDate < e.date) return 'The trip has to end after it starts.';
    if (e.endDate > addDays(e.date, 60)) return 'Trips can be up to 60 days.';
  }
  return null;
}

export function newEventId(): string {
  return `ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export interface MoveOption {
  /** The day (0 = Monday) the person picks for the missed session. */
  day: number;
  /** The week after the move: the session lands on `day`, and other sessions shift if the recovery rules need it. */
  next: WeekTemplate;
  moved: ReplanResult['moved'];
}

export interface BigNightMoves {
  /** When the change starts: today, or the Monday of the event's week if that's later. */
  from: string;
  sessionId: string;
  options: MoveOption[];
  /** The week with the session dropped, for "skip it this week". */
  skip: WeekTemplate;
}

/**
 * Days a strength session on a big-night date can move to, this week only,
 * worked out by the same planner the coach uses (lib/engine/replan.ts): each
 * offered day keeps the recovery rules, possibly by shifting other sessions
 * later in the week. The person picks the day; nothing is guessed for them.
 */
export function bigNightMoves(plan: Plan, schedule: Schedule, sessionsDone: Record<string, string[]>, date: string, today: string): BigNightMoves | null {
  if (date < today) return null;
  const p = plan.profile;
  const monday = mondayOf(date);
  const from = today > monday ? today : monday;
  const template = templateForDate(p, schedule, from);
  const eventDay = dayIndex(date);
  const fromDay = dayIndex(from);
  const done = Array.from({ length: 7 }, (_, i) => sessionsDone[addDays(monday, i)] ?? []).flat();
  const session = template.days[eventDay].find((s) => s.kind === 'strength' && !done.includes(s.id));
  if (!session) return null;
  const common = { template, fromDay, scope: 'this_week' as const, unavailable: [eventDay], done, equipment: equipmentOn(p, date), focusAreas: p.focusAreas };
  const options: MoveOption[] = [];
  for (let d = fromDay; d < 7; d++) {
    if (d === eventDay) continue;
    const r = replanWeek({ ...common, preferred: [d] });
    if (!r.changed || r.skipped.length || r.problems.length || !r.moved.some((m) => m.id === session.id && m.to === d)) continue;
    options.push({ day: d, next: applyOps(template, r.ops, p), moved: r.moved });
  }
  const skip = cloneTemplate(template);
  skip.days[eventDay] = skip.days[eventDay].filter((s) => s.id !== session.id);
  return { from, sessionId: session.id, options, skip };
}
