'use client';

import { useState } from 'react';
import { track } from '@/lib/analytics';
import { addDays } from '@/lib/engine/dates';
import type { Plan } from '@/lib/engine/plan';
import { EVENT_KIND_HINT, EVENT_KIND_LABEL, eventDates, eventName, eventProblem, newEventId, upcomingEvents } from '@/lib/events';
import { useApp } from '@/lib/state/store';
import { useUi } from '@/lib/ui';
import { EVENT_KINDS, type EventKind, type WeddingEvent } from '@/lib/types';

/**
 * Wedding-season dates the plan works around. On the day, Train and Eat say
 * what to do (train earlier or move the session, switch equipment for a trip,
 * don't skip meals before a big night).
 */
export function WeddingEvents({ plan, today }: { plan: Plan; today: string }) {
  const patchProfile = useApp((s) => s.patchProfile);
  const showToast = useUi((s) => s.showToast);
  const all = plan.profile.events ?? [];
  const list = upcomingEvents(plan.profile, today);
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState<EventKind>('party');
  const [date, setDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [label, setLabel] = useState('');
  const [err, setErr] = useState('');
  const wedding = plan.timeline.weddingDate;

  const reset = () => {
    setAdding(false);
    setKind('party');
    setDate('');
    setEndDate('');
    setLabel('');
    setErr('');
  };

  const add = () => {
    const e: WeddingEvent = { id: newEventId(), kind, date, ...(kind === 'travel' && endDate ? { endDate } : {}), ...(label.trim() ? { label: label.trim() } : {}) };
    const problem = eventProblem(e, today, wedding);
    if (problem) {
      setErr(problem);
      return;
    }
    patchProfile({ events: [...all, e].slice(-40) });
    track('wedding_event_added', { kind });
    showToast(`Added ${eventName(e)}.`);
    reset();
  };

  const remove = (e: WeddingEvent) => {
    const before = all;
    patchProfile({ events: all.filter((x) => x.id !== e.id) });
    showToast(`Removed ${eventName(e)}.`, () => patchProfile({ events: before }));
  };

  return (
    <section className="card-lg" aria-labelledby="events-heading">
      <h2 id="events-heading" className="h3">Wedding events</h2>
      <p className="small muted">
        Parties, tastings, trips and extra fittings. On the day, the plan tells you how to fit training and food around them. They stay on this device.
      </p>

      {list.length > 0 && (
        <ul className="ev-list">
          {list.map((e) => (
            <li key={e.id} className="ev-row">
              <span className={`ev-dot ev-${e.kind}`} aria-hidden="true" />
              <span className="ev-text">
                <span className="t">{eventName(e)}</span>
                <span className="s">
                  {eventDates(e)}
                  {e.label ? ` · ${EVENT_KIND_LABEL[e.kind]}` : ''}
                </span>
              </span>
              <button type="button" className="btn-link" onClick={() => remove(e)} aria-label={`Remove ${eventName(e)}`}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      {!adding ? (
        <button type="button" className="btn-ghost" onClick={() => setAdding(true)}>
          + Add an event
        </button>
      ) : (
        <div className="stack-12">
          <div className="field">
            <span>What is it?</span>
            <div className="pill-row" role="radiogroup" aria-label="Kind of event">
              {EVENT_KINDS.map((k) => (
                <button key={k} type="button" role="radio" aria-checked={kind === k} className="pill" onClick={() => setKind(k)}>
                  {EVENT_KIND_LABEL[k]}
                </button>
              ))}
            </div>
            <span className="small muted" style={{ fontWeight: 400 }}>{EVENT_KIND_HINT[kind]}</span>
          </div>
          <div className={kind === 'travel' ? 'ev-dates' : undefined}>
            <label className="field">
              <span>{kind === 'travel' ? 'First day away' : 'Date'}</span>
              <input className="input" type="date" value={date} min={today} max={wedding} onChange={(e) => setDate(e.target.value)} />
            </label>
            {kind === 'travel' && (
              <label className="field">
                <span>Last day away</span>
                <input className="input" type="date" value={endDate} min={date || today} max={date ? addDays(date, 60) : wedding} onChange={(e) => setEndDate(e.target.value)} />
              </label>
            )}
          </div>
          <label className="field">
            <span>Name (optional)</span>
            <input className="input" value={label} maxLength={40} placeholder={EVENT_KIND_LABEL[kind]} onChange={(e) => setLabel(e.target.value)} />
          </label>
          {err && (
            <p className="small" role="alert" style={{ color: 'var(--color-rose-dark)' }}>
              {err}
            </p>
          )}
          <div className="row-gap">
            <button type="button" className="btn-primary" onClick={add}>
              Add event
            </button>
            <button type="button" className="btn-ghost" onClick={reset}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
