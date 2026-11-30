'use client';

import type { PostHog } from 'posthog-js';
import { attributionProps, rememberAttribution } from './attribution';

// Anonymous analytics (SPEC §12). PostHog with no cookies or local storage of
// its own (memory persistence); the app's random deviceId is the distinct ID.
// Events carry buckets and enums only: never names, dates, weights or food text.
// Funnel events also carry where the visitor first came from (lib/attribution.ts),
// and setup_completed an optional, anonymous "how did you hear about us" answer.
// No-op without NEXT_PUBLIC_POSTHOG_KEY, and when the user opts out.

export type AnalyticsEvent =
  | 'landing_viewed'
  | 'cta_clicked'
  | 'app_opened'
  | 'setup_started'
  | 'setup_step_completed'
  | 'setup_completed'
  | 'plan_viewed'
  | 'set_logged'
  | 'session_finished'
  | 'meal_logged'
  | 'ai_estimate'
  | 'schedule_edited'
  | 'ai_schedule'
  | 'pwa_installed'
  | 'settings_changed'
  | 'calendar_exported'
  | 'plan_code_copied'
  | 'coach'
  | 'setup_describe'
  | 'explain_opened'
  | 'wedding_event_added'
  | 'wedding_event_action';

type Props = Record<string, string | number | boolean | string[]>;

let client: PostHog | null = null;
let loading: Promise<PostHog | null> | null = null;
let deviceId = '';
let optedOut = false;
const queue: [AnalyticsEvent, Props | undefined][] = [];

/**
 * PostHog properties that hold a page address or referrer. Addresses can carry a
 * plan code after the "#" (wr1.…), so none of them are sent.
 */
export const URL_PROPERTIES = [
  '$ip',
  '$current_url',
  '$pathname',
  '$host',
  '$referrer',
  '$referring_domain',
  '$initial_referrer',
  '$initial_referring_domain',
  '$initial_current_url',
  '$initial_pathname',
  '$session_entry_url',
  '$session_entry_pathname',
  '$session_entry_host',
  '$session_entry_referrer',
  '$session_entry_referring_domain',
] as const;

/** True for a value that looks like a web address or contains a plan code. */
export function leaksAddress(v: string): boolean {
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(v) || /wr1\./.test(v) || v.includes('#');
}

const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';

export function configureAnalytics(id: string, optOut: boolean) {
  deviceId = id;
  optedOut = optOut;
  rememberAttribution();
  if (optOut) {
    queue.length = 0;
    client?.opt_out_capturing();
    return;
  }
  client?.opt_in_capturing();
  if (KEY && id && !loading) {
    loading = import('posthog-js')
      .then(({ default: posthog }) => {
        posthog.init(KEY, {
          api_host: HOST,
          persistence: 'memory',
          bootstrap: { distinctID: id, isIdentifiedID: false },
          person_profiles: 'identified_only',
          autocapture: false,
          capture_pageview: false,
          capture_pageleave: false,
          disable_session_recording: true,
          disable_surveys: true,
          // No feature flags: the flags request carries the first page address ($initial_current_url).
          advanced_disable_flags: true,
          disable_external_dependency_loading: true,
          save_referrer: false,
          property_denylist: [...URL_PROPERTIES],
          // Belt and braces: drop any address-like value PostHog adds that the denylist doesn't name.
          before_send: (e) => {
            if (e?.properties) for (const [k, v] of Object.entries(e.properties)) if (k.startsWith('$') && typeof v === 'string' && leaksAddress(v)) delete e.properties[k];
            return e;
          },
        });
        client = posthog;
        for (const [e, p] of queue.splice(0)) posthog.capture(e, p);
        return posthog;
      })
      .catch(() => null);
  }
}

/** Funnel steps carry first-touch attribution, so each source's conversion can be compared. */
const FUNNEL: ReadonlySet<AnalyticsEvent> = new Set(['landing_viewed', 'cta_clicked', 'setup_started', 'setup_completed']);

export function track(event: AnalyticsEvent, props?: Props) {
  if (optedOut || !KEY) return;
  if (FUNNEL.has(event)) props = { ...attributionProps(), ...props };
  if (client) client.capture(event, props);
  else if (queue.length < 50) queue.push([event, props]);
}

export function analyticsDeviceId() {
  return deviceId;
}
