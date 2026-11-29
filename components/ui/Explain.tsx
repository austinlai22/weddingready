'use client';

import { useId, useState } from 'react';
import { track } from '@/lib/analytics';
import type { Why } from '@/lib/why';

const OP_WORD = { '×': 'times', '−': 'minus', '=': 'equals' } as const;

export type ExplainTopic = 'calories' | 'protein' | 'session' | 'phases';

export interface ExplainItem {
  topic: ExplainTopic;
  /** The question on the button, e.g. "Why this protein?" */
  label: string;
  why: Why;
}

/**
 * "Explain this": small question buttons that open a worked explanation of a
 * number, laid out like a sum. One open at a time; the panel sits under the
 * buttons at full width. Everything is worked out on the device.
 */
export function Explain({ items, tone = 'light' }: { items: ExplainItem[]; tone?: 'light' | 'dark' }) {
  const [open, setOpen] = useState<ExplainTopic | null>(null);
  const base = useId();
  const current = items.find((i) => i.topic === open);
  return (
    <div className={`why why-${tone}`}>
      <div className="why-btns">
        {items.map((i) => {
          const on = open === i.topic;
          return (
            <button
              key={i.topic}
              type="button"
              className="why-btn"
              aria-expanded={on}
              aria-controls={`${base}-${i.topic}`}
              onClick={() => {
                setOpen(on ? null : i.topic);
                if (!on) track('explain_opened', { topic: i.topic });
              }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                {on ? <path d="M8.5 12h7" /> : <path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6M12 17h.01" />}
              </svg>
              {i.label}
            </button>
          );
        })}
      </div>
      {items.map((i) => (
        <div key={i.topic} id={`${base}-${i.topic}`} className="why-panel" hidden={i !== current} role="region" aria-label={i.label}>
          {i === current && (
            <>
              <dl className={`why-rows${i.why.rows.some((r) => r.op) ? '' : ' why-plain'}`}>
                {i.why.rows.map((r, n) => (
                  <div key={n} className={`why-row${r.op === '=' ? ' why-total' : ''}`}>
                    <dt>
                      <span className="why-op" aria-hidden="true">{r.op ?? ''}</span>
                      {r.op && <span className="sr-only">{OP_WORD[r.op]} </span>}
                      {r.label}
                    </dt>
                    <dd>{r.value}</dd>
                    {r.note && <dd className="why-note">{r.note}</dd>}
                  </div>
                ))}
              </dl>
              {i.why.footnote && <p className="why-foot">{i.why.footnote}</p>}
            </>
          )}
        </div>
      ))}
    </div>
  );
}
