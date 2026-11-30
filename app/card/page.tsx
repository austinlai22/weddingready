import type { Metadata } from 'next';
import { LogoMark } from '@/components/landing/LogoMark';
import { PrintButton } from '@/components/landing/PrintButton';
import { PRIMARY, SiteFooter, SiteHeader } from '@/components/landing/SiteChrome';

// A printable card for bridal shops and tailors to hand out at a first fitting.
// The short link /fit redirects to the home page tagged as coming from a shop
// (see next.config.ts), so the dashboard can count these visits.

export const metadata: Metadata = {
  title: 'Cards for bridal shops and tailors',
  description: 'A printable card for bridal shops and tailors to give customers at their first fitting.',
  robots: { index: false },
};

const SHORT_LINK = 'weddingready.vercel.app/fit';

function Card() {
  return (
    <div className="shop-card">
      <div className="flex items-center gap-2">
        <LogoMark className="h-7 w-7" />
        <span className="font-display text-lg font-semibold text-ink">WeddingReady</span>
      </div>
      <p className="mt-4 font-display text-[22px] font-semibold leading-tight text-ink">Fit your outfit on the day, not just at the fitting.</p>
      <p className="mt-2 text-[13px] leading-snug text-ink-2">
        A free training and food plan that works back from your fitting and your wedding, and holds steady before your alterations.
      </p>
      <p className="mt-4 text-[13px] text-muted">Free · no sign-up</p>
      <p className="mt-1 font-display text-lg font-semibold text-rose-dark">{SHORT_LINK}</p>
    </div>
  );
}

export default function CardPage() {
  return (
    <div className="bg-ground text-ink">
      <div className="print:hidden">
        <SiteHeader />
      </div>
      <main className="mx-auto max-w-4xl px-5 py-14 sm:px-8 print:p-0">
        <div className="print:hidden">
          <h1 className="font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">Cards for bridal shops and tailors</h1>
          <p className="mt-4 max-w-xl text-[17px] leading-relaxed text-ink-2">
            For a bridal shop, tailor or planner to hand out at a first fitting. Four cards print on one page; cut along the lines. The link on the card is short enough to type.
          </p>
          <div className="mt-8">
            <PrintButton className={PRIMARY} />
          </div>
          <h2 className="mt-14 font-display text-2xl font-semibold text-ink">The card</h2>
        </div>
        <div className="shop-sheet mt-6 print:mt-0">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={i === 0 ? '' : 'hidden print:block'}>
              <Card />
            </div>
          ))}
        </div>
      </main>
      <div className="print:hidden">
        <SiteFooter />
      </div>
    </div>
  );
}
