import { test, expect } from '@playwright/test';

test('keyboard play, hold, hard drop, instructions and pause work together', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/?seed=DEMO');
  await page.getByRole('button', { name: 'Let’s play' }).click();
  await expect(page.locator('#overlay')).toBeHidden();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Space');
  await expect(page.locator('#piece-count')).toHaveText('1');
  await expect(page.locator('#score')).not.toHaveText('0');
  await page.keyboard.press('KeyC');
  await expect(page.locator('#hold')).toHaveAttribute('aria-label', /Held piece:/);
  await expect(page.locator('#hold-button')).toBeDisabled();
  await page.keyboard.press('Space');
  await expect(page.locator('#hold-button')).toBeEnabled();
  await page.keyboard.press('KeyP');
  await expect(page.getByRole('heading', { name: 'No rush.' })).toBeVisible();
  const count = await page.locator('#piece-count').innerText();
  await page.keyboard.press('Space');
  await expect(page.locator('#piece-count')).toHaveText(count);
  await page.getByRole('button', { name: 'Keep going' }).click();
  await page.getByRole('button', { name: 'How to play' }).click();
  await expect(page.locator('#help-dialog')).toBeVisible();
  await expect(page.locator('#status-label')).toHaveText('A MOMENT TO BREATHE');
  await page.getByRole('button', { name: 'Got it' }).click();
  await expect(page.locator('#overlay')).toBeHidden();
  expect(errors).toEqual([]);
});

test('personal best survives reload, and new run resets the game', async ({ page }) => {
  await page.goto('/?seed=BEST');
  await page.getByRole('button', { name: 'Let’s play' }).click();
  await page.keyboard.press('Space');
  await expect(page.locator('#best')).not.toHaveText('0');
  const best = await page.locator('#best').innerText();
  await page.getByRole('button', { name: 'New run' }).click();
  await expect(page.locator('#score')).toHaveText('0');
  await expect(page.locator('#piece-count')).toHaveText('0');
  await expect(page).not.toHaveURL(/seed=/);
  await page.reload();
  await expect(page.locator('#best')).toHaveText(best);
});

test('same challenge seed generates identical previews after reload', async ({ page }) => {
  await page.goto('/?seed=SAME-RUN');
  const first = await page.locator('#next').getAttribute('aria-label');
  await page.reload();
  await expect(page.locator('#next')).toHaveAttribute('aria-label', first!);
  await expect(page.locator('#seed-label')).toHaveText('RUN SAME-RUN');
});

test('mobile touch controls work and the layout has no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?seed=MOBILE');
  await page.getByRole('button', { name: 'Let’s play' }).click();
  await expect(page.locator('.touch-controls')).toBeVisible();
  await expect(page.locator('#share-mobile')).toBeVisible();
  await page.locator('[data-action="rotate"]').tap();
  await page.locator('[data-action="left"]').tap();
  await page.locator('[data-action="drop"]').tap();
  await expect(page.locator('#piece-count')).toHaveText('1');
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('restricted browser storage does not break gameplay', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
  });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('button', { name: 'Let’s play' }).click();
  await page.keyboard.press('Space');
  await expect(page.locator('#piece-count')).toHaveText('1');
  await expect(page.locator('#best')).not.toHaveText('0');
  expect(errors).toEqual([]);
});

test('challenge sharing copies the seed and automatically pauses play', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/?seed=SHARE-ME');
  await page.getByRole('button', { name: 'Let’s play' }).click();
  await page.getByRole('button', { name: 'Share this challenge' }).click();
  await expect(page.locator('#status-label')).toHaveText('A MOMENT TO BREATHE');
  await expect(page.locator('#toast')).toHaveClass(/visible/);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('seed=SHARE-ME');
});
