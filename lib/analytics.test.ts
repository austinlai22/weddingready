import { describe, expect, it } from 'vitest';
import { leaksAddress, URL_PROPERTIES } from './analytics';

describe('analytics never sends a page address', () => {
  it('denies every PostHog property that holds an address or referrer', () => {
    // $session_entry_url carried the full address, plan code included, before this list named it.
    for (const k of ['$current_url', '$session_entry_url', '$session_entry_referrer', '$initial_current_url', '$referrer']) expect(URL_PROPERTIES).toContain(k);
  });

  it('spots address-like values the list might miss', () => {
    expect(leaksAddress('https://weddingready.vercel.app/setup#wr1.abc')).toBe(true);
    expect(leaksAddress('/setup#wr1.abc')).toBe(true);
    expect(leaksAddress('wr1.abc')).toBe(true);
    expect(leaksAddress('Chrome')).toBe(false);
    expect(leaksAddress('/setup')).toBe(false);
    expect(leaksAddress('linkedin')).toBe(false);
  });
});
