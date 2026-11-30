import { expect, test } from '@playwright/test';
import { MONDAY, seed, stored, watchConsole } from './helpers';

test('log every set with the rest timer, then finish the workout', async ({ page }) => {
  const con = watchConsole(page);
  await page.clock.install({ time: MONDAY });
  await seed(page);
  await page.goto('/train');
  await expect(page.getByRole('heading', { level: 1, name: 'Strength A' })).toBeVisible();
  await expect(page.getByText('Today · Monday, Nov 16')).toBeVisible();

  // Prototype list, focus dots on the focus-muscle moves
  await expect(page.getByRole('button', { name: /Lateral raise \(focus muscle\)/ })).toBeVisible();

  await page.getByRole('button', { name: /^Warm-up/ }).click();
  await page.getByLabel('Goblet squat weight in pounds').fill('25');

  await page.getByRole('button', { name: 'Goblet squat set 1', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Rest timer started: 60 to 90 seconds.' })).toBeAttached();
  await expect(page.locator('.rest-timer .clock')).toHaveText('1:00');
  await page.clock.runFor(61_000);
  await expect(page.getByText(/Ready for your next set \(rest up to 90 sec/)).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Rest done.' })).toBeAttached();
  await page.getByRole('button', { name: 'Close' }).click();

  // Undo a set by tapping it again
  await page.getByRole('button', { name: 'Goblet squat set 1, done' }).click();
  await expect(page.getByRole('button', { name: 'Goblet squat set 1', exact: true })).toHaveAttribute('aria-pressed', 'false');

  const bubbles = page.locator('.bubble[aria-pressed="false"]');
  const n = await bubbles.count();
  expect(n).toBe(21);
  for (let i = 0; i < n; i++) await page.locator('.bubble[aria-pressed="false"]').first().click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Finish workout', exact: true }).click();
  await expect(page.getByText('Done. Nice work.')).toBeVisible();
  await expect(page.getByRole('button', { name: /Monday \(today\), Strength A, done/ })).toBeVisible();

  const s = await stored(page);
  expect(s.logs.sessionsDone['2026-11-16']).toContain('str-1');
  expect(s.logs.weights['goblet-squat'][0]).toMatchObject({ value: 25, unit: 'lb', date: '2026-11-16' });

  // Undo the finish
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: 'Finish workout', exact: true })).toBeVisible();

  // Weights are remembered on the next session of the same exercise
  await page.getByRole('button', { name: /^Thursday/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Strength B' })).toBeVisible();
  await page.getByRole('button', { name: /^Tuesday/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Easy run + walk' })).toBeVisible();
  // Tuesday is still to come, so it can't be marked done yet. Once it's Tuesday, it can.
  await expect(page.getByRole('button', { name: 'Mark easy run done' })).toHaveCount(0);
  await page.clock.setSystemTime(new Date('2026-11-17T09:00:00'));
  await page.clock.runFor(61_000);
  await page.getByRole('button', { name: 'Mark easy run done' }).click();
  await expect(page.getByText(/1 of 4 sessions this week/).first()).toBeVisible();
  con.expectClean();
});

test('days still to come can be looked at but not logged', async ({ page }) => {
  await page.clock.install({ time: MONDAY });
  await seed(page);
  await page.goto('/train');
  await page.getByRole('button', { name: /^Thursday/ }).click();
  await expect(page.getByText(/Coming up Thursday, Nov 19/)).toBeVisible();
  await expect(page.getByRole('button', { name: /set 1$/ }).first()).toBeDisabled();
  await expect(page.getByRole('button', { name: /Finish workout/ })).toHaveCount(0);
});

test('a 30-minute session for a woman uses supersets, with rest after each round', async ({ page }) => {
  const con = watchConsole(page);
  await page.clock.install({ time: MONDAY });
  const { PROTOTYPE_USER } = await import('../lib/engine/fixtures');
  await seed(page, { ...PROTOTYPE_USER, sessionMinutes: 30 });
  await page.goto('/train');
  await expect(page.getByText('Supersets and circuits · the rest timer starts after each round')).toBeVisible();
  const a = page.getByRole('group', { name: /^(Superset|Circuit) A$/ });
  await expect(a.getByText(/One set of each, back to back, then rest/)).toBeVisible();
  // Each group ends with a 30-second cardio finisher.
  await expect(a.getByText('Finisher · 30 sec')).toBeVisible();
  const bubbles = a.locator('.bubble');
  const cards = a.locator('.ex-card');
  const size = await cards.count();
  expect(size).toBeGreaterThanOrEqual(2);
  // A1 set 1: straight on to A2, no timer yet.
  await cards.nth(0).locator('.bubble').first().click();
  await expect(page.locator('.rest-timer')).toHaveCount(0);
  for (let i = 1; i < size - 1; i++) await cards.nth(i).locator('.bubble').first().click();
  await expect(page.locator('.rest-timer')).toHaveCount(0);
  // The last of the round starts the rest.
  await cards.nth(size - 1).locator('.bubble').first().click();
  await expect(page.locator('.rest-timer')).toHaveCount(1);
  expect(await bubbles.count()).toBeGreaterThan(size);
  con.expectClean();
});
