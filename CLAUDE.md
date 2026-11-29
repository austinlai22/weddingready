@AGENTS.md

# WeddingReady

A free web app that plans training and food from today to a wedding, working back from the wedding and outfit-fitting dates. Live at https://weddingready.vercel.app. Vercel deploys `main` on every push. README.md has the full description, privacy model and code layout; docs/NEXT.md has open items. Update docs/NEXT.md when you finish or add one.

## Commands

- `npm install` once (`.npmrc` sets legacy-peer-deps). Node 20 is fine; Vitest is pinned to 4.x for that reason.
- `npm test` (Vitest), `npm run lint`, `npm run typecheck`, `npm run build`.
- `npm run typecheck` runs `next typegen` first. Bare `tsc --noEmit` shows false `LayoutProps`/`RouteContext` errors when `.next/types` is missing.
- `npm run e2e` needs `npm run build` first (it starts `next start` on port 3100) and Playwright's Chromium (`npx playwright install chromium`). If it won't install, run the rest and say e2e wasn't run.
- Needs keys, so only on a machine with `.env.local`: `npm run coach:eval`, `npm run demos:record` (also needs Chrome and ffmpeg), `npm run posthog:dashboard`. Don't try them without keys.
- `npm run plan:sweep` builds about 150,000 plans and checks the rules always hold. Run it after changing anything in lib/engine/.

Before saying a change is done: lint, typecheck, test and build all pass (CI runs the same, plus e2e on every push and pull request).

## How it fits together

- **Engine** (`lib/engine/`): pure functions, no clock reads ("today" is passed in). plan.ts, phases.ts, split.ts, replan.ts (best week when days are off-limits), recommend.ts ("Choose for me"), schedule.ts, workouts.ts, nutrition.ts, guardrails.ts, meals.ts, copy.ts.
- **Coach**: the tools and agent loop live in `lib/coach/session.ts` and run **in the browser** on the person's own data. `/api/coach` is a one-step relay to Gemini with instructions the server writes itself. `lib/server/coach.ts` also has `runCoach`, the whole loop server-side, for tests and the eval. UI: `components/coach/Coach.tsx`.
- **Describe your plans**: `lib/describe.ts` checks every value in code (never trust the model's dates); `lib/server/describe.ts`, `app/api/describe-setup/`.
- **AI plumbing**: `lib/server/ai.ts` (meal estimate, `callGemini`, `withDeadline`), `limits.ts`, `route.ts` (`checkLimits`, `runAi`, `fromOtherSite`).
- **Assistants**: MCP server at `/api/mcp` (`lib/server/mcp/`), page `/agents`. Plan codes (`wr1.…`, `lib/handoff.ts`) move a plan between chat and app. Calendar: `lib/calendar.ts`, `/api/ics`.
- **Analytics**: `lib/analytics.ts`, `lib/attribution.ts` (first-touch source), `components/landing/`, `components/AppShell.tsx` (`app_opened`). Anonymous, cookieless; off without `NEXT_PUBLIC_POSTHOG_KEY`.
- **State**: Zustand + localStorage, validated by Zod (`lib/state/`). Env variable names are in `.env.example`; real values live in Vercel and the owner's `.env.local`.

## Rules

- **Cost stays $0.** AI means Google's free Gemini tier only. The coach and Describe never use Claude, even if `ANTHROPIC_API_KEY` is set (leave it unset). No login or accounts.
- **Secrets** only in env vars. Never put keys in the repo or chat, and never print them.
- **Privacy.** The coach and Describe never receive weight, height, age or health answers. Plan codes carry sex (it changes rest times) but no body measurements. If you change what is sent anywhere, update `app/privacy/page.tsx` and the home FAQ "Where does my information go?" in the same change.
- **Safety rules** are enforced in the engine as well as the UI: under 18 blocked; pregnancy or postpartum means no deficit; an eating-disorder history means no calorie numbers or goal weight; BMI under 18.5 means no fat loss; weekly loss capped at 0.75% of body weight (0.5% from age 65) and 500 kcal a day alongside a strength goal; never below resting needs.
- **The coach only proposes.** Nothing changes until the person taps Apply. It asks when information is missing, and a one-off move only goes to a day the person named. A wrong change is worse than none.
- No session recording, GA4 or Clarity: the screens show health data.
- **Copy** on marketing pages: visual and simple, icons rather than bullets, plain words, no slogans or overclaims.
- Next.js 16 with cacheComponents: don't export `runtime` or `dynamic` from routes. Read `node_modules/next/dist/docs/` before writing route or page code.

## Changing things safely

- Coach: update `lib/server/coach.test.ts`, the scripted-model e2e in `e2e/plan.spec.ts` (the `fakeCoach` helper in `e2e/helpers.ts`) and `scripts/coach-eval.ts`.
- Plan code field: change `lib/handoff.ts` both ways and the privacy test in `lib/agentic.test.ts`.
- Engine rule: add a test in `lib/engine/goals-and-planning.test.ts`, then run `npm run plan:sweep`.
- Drag-and-drop e2e must not use `page.clock` (it freezes the animation frames dnd-kit needs).
- After changing anything on the home page's feature clips, re-record with `npm run demos:record -- <name>` (laptop only).

## Working style

- Commits: set `git config user.email 63883805+austinlai22@users.noreply.github.com` (never a personal address). Add the attribution line your session instructions specify.
- Work on a branch and open a pull request; the owner merges it. CI must be green first. After a merge, Vercel deploys `main`: check the live page.
- Confirm before anything destructive or outward-facing (account changes, deleting data, posting). Say plainly what changed and what you could not check.
