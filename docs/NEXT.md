# Open items

Keep this current: when you finish an item, remove it; when you find one, add it. Last updated 2026-11-28.

## Needs the owner (accounts or a real person)

1. **Turn analytics on.** Analytics are built but off. Add `NEXT_PUBLIC_POSTHOG_KEY` in Vercel and redeploy, then run `npm run posthog:dashboard` once on a laptop (needs a personal PostHog key and project ID; see the comments in `scripts/posthog-dashboard.ts`). The dashboard queries have never run against real data, so check the numbers when they arrive.
2. **Tag shared links**, e.g. `?utm_source=linkedin&utm_medium=social&utm_campaign=launch`, so the dashboard can tell sources apart.
3. **User interviews**: 5–10 people with a wedding in the next 2–12 months, watching them set up without help.
4. **Real-phone check.** Everything so far was tested at emulated phone sizes. Check the sticky "Start my plan" bar, Describe your plans with a real keyboard, Add to Home Screen, a full workout and offline use on an actual phone.

## Can be done in code

5. **Re-run Lighthouse** on the home page, How the plan works and the app tabs. The README's 100 scores predate the sticky bar, analytics and Describe.
6. **Free Gemini is sometimes busy** ("all free models busy"). `npm run coach:eval` last passed 30 of 30 but needs the Gemini key on the owner's machine. Only change timeouts if it keeps happening.
7. **The assistant experiment** (`experiment/README.md`) hasn't been run, so there are no results to quote.
8. **Not reviewed by a professional**: the sex, age and goal rules are best-practice heuristics. The README says so; a dietitian or trainer should check before any wider launch.
9. **Ideas not built**: show the coach's steps while it works, "Explain this" buttons, say which AI read a meal, exercise videos (`public/media/exercises/<id>.mp4` turns on automatically).
