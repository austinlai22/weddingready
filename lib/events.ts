// Wedding-season events: the dates around a wedding that throw a plan off
// (parties, tastings, trips, extra fittings). Pure helpers; the UI decides what
// to show. Events stay on the device: they're not in plan codes and the coach
// never receives them.

import { addDays, DAY_NAMES, dayIndex, fmtShort } from './engine/dates';
import type { EventKind, Profile, WeddingEvent } from './types';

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

/**
 * What to tell the coach when someone wants a session moved off an event day.
 * Uses the kind, never the person's own label, so nothing they typed is sent
 * unless they type it themselves.
 */
export function coachRequestFor(e: WeddingEvent, date: string): string {
  const what = e.kind === 'rehearsal' ? 'the rehearsal dinner' : e.kind === 'party' ? 'a party' : 'something on';
  return `I have ${what} on ${DAY_NAMES[dayIndex(date)]} and can’t train that day. Can you move that session?`;
}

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
