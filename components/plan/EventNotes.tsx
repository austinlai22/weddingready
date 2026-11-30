'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { track } from '@/lib/analytics';
import { DAY_NAMES, dayIndex, fmtShort } from '@/lib/engine/dates';
import type { DayPlan, Plan } from '@/lib/engine/plan';
import { coachRequestFor, eventName, eventsOn, isBigNight } from '@/lib/events';
import { useApp } from '@/lib/state/store';
import { useUi } from '@/lib/ui';
import type { Equipment, WeddingEvent } from '@/lib/types';

const EQUIPMENT_NAME: Record<Equipment, string> = { home_db: 'your dumbbells', gym: 'a gym', bodyweight: 'no equipment' };

/**
 * What a wedding event means for this day, on Train or Eat. Past days get
 * nothing: there's nothing left to change.
 */
export function EventNotes({ plan, date, today, tab, day }: { plan: Plan; date: string; today: string; tab: 'train' | 'eat'; day?: DayPlan }) {
  const events = date < today ? [] : eventsOn(plan.profile, date);
  if (!events.length) return null;
  return (
    <>
      {events.map((e) => (
        <EventNote key={e.id} plan={plan} e={e} date={date} today={today} tab={tab} day={day} />
      ))}
    </>
  );
}

function EventNote({ plan, e, date, today, tab, day }: { plan: Plan; e: WeddingEvent; date: string; today: string; tab: 'train' | 'eat'; day?: DayPlan }) {
  const router = useRouter();
  const logs = useApp((s) => s.logs);
  const patchProfile = useApp((s) => s.patchProfile);
  const setCoachDraft = useUi((s) => s.setCoachDraft);
  const showToast = useUi((s) => s.showToast);
  const [kept, setKept] = useState(false);
  const name = eventName(e);
  const when = date === today ? 'today' : `on ${DAY_NAMES[dayIndex(date)]}`;
  const tonight = date === today ? 'tonight' : `${DAY_NAMES[dayIndex(date)]} night`;

  if (tab === 'eat') {
    if (isBigNight(e)) return <Note title={`${name} ${tonight}.`} body="Don’t skip meals beforehand. Enjoy it, then back to the plan at your next meal." />;
    if (e.kind === 'tasting') return <Note title={`${name} ${when}.`} body="Enjoy it. Log it under Extras if you like, and keep the rest of the day as planned." />;
    return null;
  }

  // Train
  const done = new Set(logs.sessionsDone[date] ?? []);
  const strengthLeft = day?.sessions.some((s) => s.kind === 'strength' && !done.has(s.ref.id)) ?? false;

  if (isBigNight(e)) {
    if (!strengthLeft) return <Note title={`${name} ${tonight}.`} body="No strength session to fit in. Enjoy it." />;
    return (
      <Note title={`${name} ${tonight}.`} body="Train earlier in the day if you can. If you can’t fit it in, the coach can move this session to a day that keeps your recovery right.">
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setCoachDraft(coachRequestFor(e, date));
            track('wedding_event_action', { kind: e.kind, action: 'ask_coach' });
            router.push('/plan#coach');
          }}
        >
          Ask the coach to move it
        </button>
      </Note>
    );
  }

  if (e.kind === 'travel' && e.endDate) {
    const from = date;
    const to = e.endDate;
    const overrides = plan.profile.equipmentOverrides ?? [];
    const covered = overrides.find((o) => o.from <= from && to <= o.to);
    const title = `${name}: away until ${fmtShort(to)}.`;
    if (covered) return <Note title={title} body={`Workouts use ${EQUIPMENT_NAME[covered.equipment]} until ${fmtShort(covered.to)}.`} />;
    if (kept) return <Note title={title} body="Workouts stay as usual." />;
    const choose = (equipment: Equipment) => {
      const before = plan.profile.equipmentOverrides;
      // Newest first, so it wins over any older change for the same dates.
      patchProfile({ equipmentOverrides: [{ from, to, equipment }, ...overrides].slice(0, 20) });
      track('wedding_event_action', { kind: e.kind, action: equipment });
      showToast(`Workouts use ${EQUIPMENT_NAME[equipment]} until ${fmtShort(to)}.`, () => patchProfile({ equipmentOverrides: before }));
    };
    return (
      <Note title={title} body="What will you have to train with? Workouts switch for those dates, and change back after.">
        {plan.profile.equipment !== 'gym' && (
          <button type="button" className="btn-ghost" onClick={() => choose('gym')}>
            A gym
          </button>
        )}
        {plan.profile.equipment !== 'bodyweight' && (
          <button type="button" className="btn-ghost" onClick={() => choose('bodyweight')}>
            No equipment
          </button>
        )}
        <button type="button" className="btn-ghost" onClick={() => setKept(true)}>
          Same as usual
        </button>
      </Note>
    );
  }

  if (e.kind === 'fitting') return <Note title={`${name} ${when}.`} body="Train as planned." />;
  if (e.kind === 'other') return <Note title={`${name} ${when}.`} body="If it gets in the way of training, ask the coach to move the session." />;
  return null;
}

function Note({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="banner ev-banner" role="note">
      <p>
        <strong>{title}</strong> {body}
      </p>
      {children && <div className="row-gap">{children}</div>}
    </div>
  );
}
