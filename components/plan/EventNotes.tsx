'use client';

import { useMemo, useState } from 'react';
import { track } from '@/lib/analytics';
import { DAY_NAMES, dayIndex, fmtShort } from '@/lib/engine/dates';
import type { DayPlan, Plan } from '@/lib/engine/plan';
import { bigNightMoves, eventName, eventsOn, isBigNight, type MoveOption } from '@/lib/events';
import { workoutMeta } from '@/lib/engine/workouts';
import { useApp } from '@/lib/state/store';
import { useSchedule, useUi } from '@/lib/ui';
import type { Equipment, WeddingEvent } from '@/lib/types';

const EQUIPMENT_NAME: Record<Equipment, string> = {
  home_db: 'your dumbbells',
  gym: 'a gym',
  bodyweight: 'no equipment',
};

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
  const logs = useApp((s) => s.logs);
  const patchProfile = useApp((s) => s.patchProfile);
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
    return <BigNight plan={plan} name={name} date={date} today={today} tonight={tonight} />;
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
      patchProfile({
        equipmentOverrides: [{ from, to, equipment }, ...overrides].slice(0, 20),
      });
      track('wedding_event_action', { kind: e.kind, action: equipment });
      showToast(`Workouts use ${EQUIPMENT_NAME[equipment]} until ${fmtShort(to)}.`, () => patchProfile({ equipmentOverrides: before }));
    };
    return (
      <Note title={title} body="What will you have to train with? Workouts switch for those dates, and change back after.">
        <div className="row-gap">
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
        </div>
      </Note>
    );
  }

  if (e.kind === 'fitting') return <Note title={`${name} ${when}.`} body="Train as planned." />;
  if (e.kind === 'other') return <Note title={`${name} ${when}.`} body="If it gets in the way of training, ask the coach to move the session." />;
  return null;
}

/**
 * A big night on a strength day: train earlier, or move the session to another
 * day this week. Only days that keep the recovery rules are offered (other
 * sessions may shift to make room); the person picks one, sees the change, and
 * nothing happens until Apply.
 */
function BigNight({ plan, name, date, today, tonight }: { plan: Plan; name: string; date: string; today: string; tonight: string }) {
  const schedule = useSchedule();
  const sessionsDone = useApp((s) => s.logs.sessionsDone);
  const overrides = useApp((s) => s.scheduleOverrides);
  const history = useApp((s) => s.scheduleHistory);
  const editScheduleThisWeek = useApp((s) => s.editScheduleThisWeek);
  const restoreSchedule = useApp((s) => s.restoreSchedule);
  const showToast = useUi((s) => s.showToast);
  const [picked, setPicked] = useState<MoveOption | null>(null);
  const moves = useMemo(() => bigNightMoves(plan, schedule, sessionsDone, date, today), [plan, schedule, sessionsDone, date, today]);
  if (!moves) return null;

  const label = (id: string) => {
    for (const day of moves.skip.days.concat(picked?.next.days ?? [])) {
      const s = day.find((x) => x.id === id);
      if (s?.kind === 'strength') return workoutMeta(s.workout, plan.profile.strengthDays).title;
    }
    return id === moves.sessionId ? 'This session' : 'A session';
  };
  const sessionName = (() => {
    const s = (picked?.next.days.flat() ?? []).find((x) => x.id === moves.sessionId);
    return s?.kind === 'strength' ? workoutMeta(s.workout, plan.profile.strengthDays).title : 'This session';
  })();
  const apply = (next: typeof moves.skip, message: string, action: string) => {
    const before = { overrides, history: history ?? [] };
    editScheduleThisWeek(next, moves.from);
    track('wedding_event_action', { kind: 'big_night', action });
    showToast(message, () => restoreSchedule(before));
    setPicked(null);
  };

  if (picked) {
    return (
      <Note title={`Move ${sessionName} to ${DAY_NAMES[picked.day]}?`} body="This week only. Your usual week stays the same.">
        <ul className="ev-moves">
          {picked.moved.map((m) => (
            <li key={m.id}>
              {label(m.id)}: {DAY_NAMES[m.from]} → <strong>{DAY_NAMES[m.to]}</strong>
            </li>
          ))}
        </ul>
        <div className="row-gap">
          <button type="button" className="btn-primary" style={{ minHeight: 44 }} onClick={() => apply(picked.next, `Moved to ${DAY_NAMES[picked.day]} for this week.`, 'move')}>
            Apply
          </button>
          <button type="button" className="btn-ghost" onClick={() => setPicked(null)}>
            Cancel
          </button>
        </div>
      </Note>
    );
  }

  return (
    <Note
      title={`${name} ${tonight}.`}
      body={
        moves.options.length
          ? 'Train earlier in the day if you can. Or move this session to another day this week; only days that keep your recovery right are shown.'
          : 'Train earlier in the day if you can. No other day this week keeps your recovery right, so if you can’t, skip it and carry on.'
      }
    >
      <div className="row-gap">
        {moves.options.map((o) => (
          <button key={o.day} type="button" className="btn-ghost" onClick={() => setPicked(o)}>
            {DAY_NAMES[o.day]}
          </button>
        ))}
        <button type="button" className="btn-ghost" onClick={() => apply(moves.skip, 'Skipped this week. Back to it next session.', 'skip')}>
          Skip it this week
        </button>
      </div>
    </Note>
  );
}

function Note({ title, body, children }: { title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="banner ev-banner" role="note">
      <p>
        <strong>{title}</strong> {body}
      </p>
      {children}
    </div>
  );
}
