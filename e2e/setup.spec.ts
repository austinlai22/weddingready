import { expect, test, type Page } from '@playwright/test';
import { PROTOTYPE_USER } from '../lib/engine/fixtures';
import { encodePlan, handoffFromProfile } from '../lib/handoff';
import { SATURDAY, stored, watchConsole } from './helpers';

async function basicsAndBody(page: Page, goalWeight?: string) {
  await page.getByLabel('First name or nickname (optional)').fill('Sam');
  await page.getByLabel('Wedding date').fill('2027-10-17');
  await page.getByRole('button', { name: /I don’t know yet/ }).click();
  await page.getByRole('button', { name: 'Next' }).click();

  await page.getByRole('radio', { name: 'lb, ft/in' }).click();
  await page.getByLabel('Age', { exact: true }).fill('26');
  await page.getByRole('radio', { name: 'Female' }).click();
  await page.getByLabel('Feet').fill('5');
  await page.getByLabel('Inches').fill('4');
  await page.getByLabel('Current weight (lb)').fill('135');
  await page.getByRole('button', { name: 'Next' }).click();

  await page.getByRole('radio', { name: 'Dress' }).click();
  await page.getByRole('button', { name: /Tone and sculpt/ }).click();
  await page.getByRole('button', { name: /^Lose fat/ }).click();
  await expect(page.getByRole('button', { name: /Maintain and feel energized/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Shoulders', exact: true })).toHaveAttribute('aria-pressed', 'true');
  if (goalWeight) await page.getByLabel('Goal weight by your fitting (lb, optional)').fill(goalWeight);
  await page.getByRole('button', { name: 'Next' }).click();
}

async function addActivity(page: Page, type: string, label: string, days: string[]) {
  await page.getByRole('button', { name: `+ ${type}` }).click();
  for (const d of days) await page.getByRole('group', { name: `Days for ${label}` }).getByRole('button', { name: d }).click();
}

async function foodAndHealth(page: Page) {
  await expect(page.getByRole('radio', { name: /Habits \+ numbers/ })).toHaveAttribute('aria-checked', 'true');
  await page.getByLabel('A treat you want to keep (optional)').fill('ice cream');
  await page.getByRole('button', { name: 'None of these' }).click();
  await page.getByRole('button', { name: 'See my plan' }).click();
}

test('complete setup in 5 screens and see the plan', async ({ page }) => {
  const con = watchConsole(page);
  await page.clock.install({ time: SATURDAY });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Fit your outfit on the day, not just at the fitting.' })).toBeVisible();
  await page.getByRole('link', { name: 'Start my plan' }).first().click();
  await expect(page).toHaveURL(/\/setup$/);
  await expect(page.getByText('Step 1 of 6')).toBeVisible();
  await basicsAndBody(page);

  await page.getByRole('radio', { name: '2', exact: true }).click();
  await page.getByRole('radio', { name: '60 min' }).click();
  await addActivity(page, 'Run', 'Run', ['Tuesday']);
  await addActivity(page, 'Pilates', 'Pilates', ['Saturday']);
  await page.getByRole('button', { name: '+ Walk' }).click();
  await page.getByLabel('Minutes per walk').fill('60');
  await page.getByRole('radio', { name: /Mostly sitting/ }).click();
  await page.getByRole('button', { name: 'Next' }).click();

  await foodAndHealth(page);

  await expect(page.getByRole('heading', { name: 'Your plan' })).toBeVisible();
  await expect(page.getByText('Foundation · Nov 16 – Jan 10 · 8 weeks')).toBeVisible();
  await expect(page.getByText('Protein 98–122 g a day')).toBeVisible();
  await expect(page.getByText(/~1,580–1,830 kcal a day/)).toBeVisible();
  await expect(page.getByText(/What to expect/)).toBeVisible();
  await expect(page.getByText('Heads up.')).toHaveCount(0);
  await page.getByRole('button', { name: /Start my plan on Monday, Nov 16/ }).click();

  await expect(page).toHaveURL(/\/train$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Strength A' })).toBeVisible();
  await expect(page.getByText('Day 1 is Monday, Nov 16.')).toBeVisible();
  await expect(page.getByText('Week 1 of 48 · Foundation')).toBeVisible();
  const s = await stored(page);
  expect(s.profile?.goals).toEqual(['tone', 'lose_fat']);
  expect(s.profile?.startDate).toBe('2026-11-16');
  expect(s.profile?.dailyWalkMinutes).toBe(60);
  con.expectClean();
});

test('a packed week gets full-body days apart, and a one-tap fix', async ({ page }) => {
  await page.clock.install({ time: SATURDAY });
  await page.goto('/setup');
  await basicsAndBody(page);
  await page.getByRole('radio', { name: '3', exact: true }).click();
  await page.getByRole('button', { name: '+ Walk' }).click();
  await addActivity(page, 'Run', 'Run', ['Thursday']);
  await addActivity(page, 'Workout classes', 'Workout class', ['Monday', 'Tuesday', 'Wednesday', 'Thursday']);
  await addActivity(page, 'Sports', 'Sports', ['Monday']);
  await page.getByRole('radio', { name: /Mostly sitting/ }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await foodAndHealth(page);

  const week = page.locator('.card').filter({ hasText: 'Your week' });
  const strengthDays = async () => (await week.locator('p').allTextContents()).filter((t) => /Strength/.test(t)).map((t) => t.slice(0, 3));
  const before = await strengthDays();
  expect(before).toHaveLength(3);
  expect(before).not.toEqual(['Fri', 'Sat', 'Sun']);
  await expect(page.getByText(/2 full-body strength days fit around them better than 3/)).toBeVisible();
  await page.getByRole('button', { name: 'Switch to 2 days' }).click();
  await expect(page.getByText('Heads up.')).toHaveCount(0);
  expect(await strengthDays()).toHaveLength(2);
});

test('blocks under-18s with a friendly message', async ({ page }) => {
  await page.clock.install({ time: SATURDAY });
  await page.goto('/setup');
  await page.getByLabel('Wedding date').fill('2027-06-01');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByLabel('Age', { exact: true }).fill('16');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('heading', { name: 'This plan is for adults' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next' })).toHaveCount(0);
});

test('a plan link from an AI assistant fills in setup', async ({ page }) => {
  await page.clock.install({ time: SATURDAY });
  const code = encodePlan(handoffFromProfile({ ...PROTOTYPE_USER, strengthDays: 3, fittingDate: '2027-09-04' }));
  await page.goto(`/setup#plan=${code}`);
  await expect(page.getByText('Your plan from your assistant is filled in.')).toBeVisible();
  await expect(page.getByText('Step 2 of 6')).toBeVisible();
  // The code is gone from the address bar once read.
  expect(page.url()).not.toContain('#plan=');
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByLabel('Wedding date')).toHaveValue(PROTOTYPE_USER.weddingDate);
});

test('a goal weight sizes the calories, and Choose for me picks the week', async ({ page }) => {
  const con = watchConsole(page);
  await page.clock.install({ time: SATURDAY });
  await page.goto('/setup');
  // A goal above the current weight is caught before moving on.
  await basicsAndBody(page, '140');
  await expect(page.getByText('Your goal weight needs to be below your current weight, or leave it blank.')).toBeVisible();
  await page.getByLabel('Goal weight by your fitting (lb, optional)').fill('128');
  await page.getByRole('button', { name: 'Next' }).click();

  // Before choosing, the women's default is already set: 30-minute sessions.
  await expect(page.getByText(/Set for you:/)).toBeVisible();
  await expect(page.getByRole('radio', { name: '30 min' })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('radio', { name: 'New to it' }).click();
  await page.getByRole('button', { name: 'Choose for me' }).click();
  // A new lifter keeps 3 full-body days; easy cardio makes 5 workout days with 2 rest days.
  await expect(page.getByText(/5 workout days a week with 2 rest days/)).toBeVisible();
  await expect(page.getByText(/2 easy cardio sessions of 30 minutes/)).toBeVisible();
  await expect(page.getByRole('radio', { name: '3', exact: true })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('radio', { name: '30 min' })).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('radio', { name: /Mostly sitting/ }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await foodAndHealth(page);

  await expect(page.getByText(/Your goal:/)).toBeVisible();
  await expect(page.getByText(/7 lb by/)).toBeVisible();
  await page.getByRole('button', { name: /Start my plan on Monday/ }).click();
  const s = await stored(page);
  expect(s.profile?.goalWeightKg).toBeCloseTo(58.1, 1);
  expect(s.profile?.strengthDays).toBe(3);
  expect(s.profile?.sessionMinutes).toBe(30);
  expect(s.profile?.activities.find((a: { id: string }) => a.id === 'easy-cardio')?.days).toHaveLength(2);
  con.expectClean();
});

test('describe your plans fills in setup and says what it filled', async ({ page }) => {
  const con = watchConsole(page);
  await page.clock.install({ time: SATURDAY });
  let sent: Record<string, unknown> = {};
  await page.route('**/api/describe-setup', async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({
      json: {
        weddingDate: '2027-10-16',
        fittingDate: '2027-10-02',
        outfit: 'dress',
        goals: ['tone'],
        strengthDays: 3,
        equipment: 'home_db',
        activities: [{ type: 'run', label: 'Run', days: [1] }, { type: 'pilates', label: 'Pilates', days: [5], minutes: 45 }],
        diet: 'vegetarian',
        skipped: ['Maintain (it can’t be on with Lose fat)'],
      },
    });
  });
  await page.goto('/setup');
  await page.getByLabel('Describe your plans', { exact: true }).fill('Wedding Oct 16 next year, fitting Oct 2. I run Tuesdays and do Pilates Saturdays. Dumbbells at home, 3 days. Vegetarian.');
  await page.getByRole('button', { name: 'Fill in for me' }).click();
  await expect(page.getByText('Filled in.')).toBeVisible();
  await expect(page.getByText('Pilates: Sat, 45 min')).toBeVisible();
  await expect(page.getByText(/Couldn’t use: Maintain/)).toBeVisible();
  // Only the sentence and today's date go to the server.
  expect(Object.keys(sent).sort()).toEqual(['deviceId', 'text', 'today']);
  await expect(page.getByLabel('Wedding date')).toHaveValue('2027-10-16');
  await expect(page.getByLabel('Outfit fitting date')).toHaveValue('2027-10-02');
  await page.getByRole('button', { name: 'Next' }).click();

  // Body details are never filled in: the person adds them.
  await expect(page.getByLabel('Age', { exact: true })).toHaveValue('');
  await page.getByRole('radio', { name: 'lb, ft/in' }).click();
  await page.getByLabel('Age', { exact: true }).fill('29');
  await page.getByRole('radio', { name: 'Female' }).click();
  await page.getByLabel('Feet').fill('5');
  await page.getByLabel('Inches').fill('6');
  await page.getByLabel('Current weight (lb)').fill('140');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('radio', { name: 'Dress' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('button', { name: /Tone and sculpt/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('group', { name: 'Days for Pilates' }).getByRole('button', { name: 'Saturday' })).toHaveAttribute('aria-pressed', 'true');
  con.expectClean();
});
