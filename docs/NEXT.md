# Open items

Keep this current: when you finish an item, remove it; when you find one, add it. Last updated 2026-11-29.

## Needs the owner (accounts or a real person)

1. **Turn analytics on.** Built and checked against a stand-in PostHog server (events arrive, no names, weights, dates, food text, page addresses or plan codes), but off until the key is set. Steps: copy the project API key (`phc_…`) from PostHog's project settings; in Vercel → Settings → Environment Variables add `NEXT_PUBLIC_POSTHOG_KEY` (and `NEXT_PUBLIC_POSTHOG_HOST` only for EU: `https://eu.i.posthog.com`) for Production; redeploy (the key is built into the page, so a redeploy is required); open the live site in a normal browser and confirm `landing_viewed` in PostHog's activity view; then run `npm run posthog:dashboard` once on a laptop with a personal API key and project ID (see `scripts/posthog-dashboard.ts`). The dashboard queries have never run against real data, so check the numbers when they arrive. PostHog ignores automated browsers, so test with a real one.
2. **Tag shared links**, e.g. `?utm_source=linkedin&utm_medium=social&utm_campaign=launch`, so the dashboard can tell sources apart.
3. **User interviews**: 5–10 people with a wedding in the next 2–12 months, watching them set up without help.
4. **Real-phone check.** Everything so far was tested at emulated phone sizes (on 2026-11-29 the sticky bar was checked at iPhone SE, 15 and 15 Pro Max sizes in Chromium: it shows only when no other start button is on screen and hides at the footer; Safari itself and the safe-area inset weren't tested). Check the sticky "Start my plan" bar, Describe your plans with a real keyboard, Add to Home Screen, a full workout and offline use on an actual phone.

## Can be done in code

5. **Free Gemini is sometimes busy** ("all free models busy"). `npm run coach:eval` last passed 30 of 30 but needs the Gemini key on the owner's machine. Only change timeouts if it keeps happening.
6. **The assistant experiment** (`experiment/README.md`) hasn't been run, so there are no results to quote.
7. **Not reviewed by a professional**: the sex, age and goal rules are best-practice heuristics. The README says so; a dietitian or trainer should check before any wider launch.
8. **Ideas not built**: show the coach's steps while it works, say which AI read a meal, exercise videos (`public/media/exercises/<id>.mp4` turns on automatically).
