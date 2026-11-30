import Link from 'next/link';
import { daysBetween, fmtShort } from '@/lib/engine/dates';
import { examplePlan, PHASE_FILL } from '@/lib/example';
import { LineIcon, type IconName } from '@/components/ui/LineIcon';

const POINTS: { icon: IconName; title: string; body: string }[] = [
  { icon: 'calendar', title: 'Two dates, not one', body: 'It works back from your outfit fitting and your wedding.' },
  { icon: 'rest', title: 'Steady for alterations', body: 'From at least two weeks before the fitting, the calorie deficit ends and training holds steady, so your size settles before it’s altered.' },
  { icon: 'ban', title: 'No crash diet', body: 'Weight loss is capped at a safe weekly pace, and calories never go below what your body needs at rest.' },
  { icon: 'heart', title: 'Fresh on the day', body: 'The last ten days ease off, so you arrive rested, not sore.' },
];

/**
 * The home page's main argument, as a picture: a typical app's weeks run on with
 * no date in mind; this plan builds up, holds steady before the fitting, then
 * eases off. Drawn from the example plan, so it matches what the app does.
 */
export function WhyWedding() {
  const t = examplePlan.timeline;
  const fitting = examplePlan.profile.fittingDate!;
  const span = Math.max(1, daysBetween(t.startMonday, t.weddingDate) + 1);
  const pct = (date: string) => Math.min(100, Math.max(0, (daysBetween(t.startMonday, date) / span) * 100));
  const steady = pct(t.maintainStartDate);
  const taper = pct(t.taperStart);
  const fit = pct(fitting);
  return (
    <section aria-labelledby="why" className="border-t border-line bg-surface">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-24">
        <h2 id="why" className="max-w-2xl font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          Why a wedding needs its own plan
        </h2>
        <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-ink-2">A wedding has a date, and so does the fitting before it. A plan should know both.</p>

        <figure className="m-0 mt-12 space-y-10">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-muted">A typical workout app</p>
            <div className="mt-3 flex items-center gap-1.5" aria-hidden="true">
              {Array.from({ length: 12 }, (_, i) => (
                <div key={i} className="h-10 flex-1 rounded-md bg-chip" />
              ))}
              <span className="pl-2 font-display text-2xl text-muted">→</span>
            </div>
            <p className="mt-2 text-[15px] text-ink-2">The same kind of week, over and over, with no date in mind.</p>
          </div>

          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-rose-dark">WeddingReady</p>
            <div className="relative mt-3 h-5 text-[13px] leading-none" aria-hidden="true">
              <span className="absolute whitespace-nowrap pr-2 font-semibold text-rose-dark" style={{ right: `${100 - fit}%` }}>
                Fitting <span className="font-normal text-muted">{fmtShort(fitting)}</span>
              </span>
            </div>
            <div
              className="relative"
              role="img"
              aria-label={`Phases build from ${fmtShort(t.startMonday)}, hold steady from ${fmtShort(t.maintainStartDate)} (before the fitting on ${fmtShort(fitting)}), and ease off from ${fmtShort(t.taperStart)} to the wedding on ${fmtShort(t.weddingDate)}.`}
            >
              <div className="flex h-10 overflow-hidden rounded-md">
                {t.phases.map((p) => (
                  <div key={p.name} style={{ width: `${(p.weeks / t.totalWeeks) * 100}%`, background: PHASE_FILL[p.name] }} className="border-r-2 border-surface last:border-r-0" />
                ))}
              </div>
              {/* Final ten days, hatched over the end of the bar */}
              <div className="why-taper absolute top-0 h-10 rounded-r-md" style={{ left: `${taper}%`, right: 0 }} />
              {/* Fitting marker */}
              <div className="absolute -top-2 h-14 w-[3px] rounded bg-rose" style={{ left: `calc(${fit}% - 1.5px)` }} />
              {/* Steady bracket */}
              <div className="absolute top-12 h-2 rounded-b border-x-2 border-b-2 border-gold" style={{ left: `${steady}%`, right: 0 }} />
            </div>
            <div className="relative mt-6 h-4 text-[13px] leading-none" aria-hidden="true">
              <span className="absolute left-0 text-muted">Build up</span>
              <span className="absolute -translate-x-1/2 whitespace-nowrap font-semibold text-ink" style={{ left: `${(steady + 100) / 2}%` }}>
                Steady
              </span>
            </div>
            <div className="mt-3 flex justify-between text-[13px] text-muted" aria-hidden="true">
              <span>Start {fmtShort(t.startMonday)}</span>
              <span>
                Wedding <span className="font-semibold text-ink">{fmtShort(t.weddingDate)}</span>
              </span>
            </div>
            <p className="mt-4 text-[15px] text-ink-2">
              Builds up, <span className="font-semibold text-ink">holds steady</span> from at least two weeks before the fitting, then eases off for the last ten days.
            </p>
          </div>
          <figcaption className="text-[13px] text-muted">The example plan: {t.totalWeeks} weeks to the wedding.</figcaption>
        </figure>

        <ul className="mt-14 grid list-none grid-cols-1 gap-8 p-0 sm:grid-cols-2">
          {POINTS.map((p) => (
            <li key={p.title} className="flex gap-4">
              <LineIcon name={p.icon} />
              <div>
                <p className="font-display text-xl font-semibold text-ink">{p.title}</p>
                <p className="mt-1 text-[16px] leading-relaxed text-ink-2">{p.body}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-12">
          <Link href="/how-it-works" className="text-[15px] font-semibold">
            Read how the plan works, including where the numbers come from
          </Link>
        </p>
      </div>
    </section>
  );
}
