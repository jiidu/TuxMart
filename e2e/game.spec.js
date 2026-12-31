import { expect, test } from '@playwright/test';

let problems;

test.beforeEach(({ page }) => {
  problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
});

test.afterEach(() => {
  expect(problems).toEqual([]);
});

async function choose(page, ...names) {
  for (const name of names) {
    await page.locator('.choice', { hasText: name }).locator('visible=true').first().click();
  }
}

async function openSettings(page) {
  await page.getByText('Settings').click();
}

async function start(page) {
  await page.getByRole('button', { name: 'Go shopping!' }).click();
  await expect(page.locator('.hud')).toBeVisible();
}

for (const graphics of ['Year 1999', 'Fancy', 'Light']) {
  test(`${graphics}: a match runs from the menu to the receipt and back`, async ({ page }) => {
    await page.goto('/?demo&speed=80');
    await openSettings(page);
    await choose(page, graphics);
    await start(page);
    await expect(page.locator('.banner')).toContainText('points!', { timeout: 60_000 });
    await expect(page.getByRole('dialog', { name: 'Receipt' })).toBeVisible({ timeout: 100_000 });
    await expect(page.locator('.result-lines li')).toHaveCount(4);
    await page.getByRole('button', { name: 'Back to menu' }).click();
    await expect(page.locator('.menu')).toBeVisible();
  });
}

test('two players get their own characters, screens and keys', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.player-1')).toBeHidden();
  await choose(page, 'Two');
  await openSettings(page);
  await choose(page, 'Light');
  await page.locator('.player-1 .choice', { hasText: 'Birgitta' }).click();
  await expect(page.locator('.player-1 .bio')).toContainText('Birgitta Book');
  await start(page);
  await expect(page.locator('.panel')).toHaveCount(2);
  await expect(page.locator('.panel').first().locator('.tip kbd')).toHaveText('W A S D');
  await expect(page.locator('.panel').last().locator('.tip kbd')).toHaveText('← ↑ ↓ →');
});

test('keys drive the cart, tips change, and Escape pauses and resumes', async ({ page }) => {
  await page.goto('/');
  await openSettings(page);
  await choose(page, 'Light');
  await start(page);
  await expect(page.locator('.countdown')).toHaveText('Go!', { timeout: 60_000 });
  await page.keyboard.down('KeyW');
  await expect(page.locator('.tip')).toContainText('Hold to sprint', { timeout: 60_000 });
  await page.keyboard.down('Space');
  const stamina = page.locator('.stamina-fill');
  await expect(stamina).not.toHaveAttribute('style', /scaleX\(1\)/, { timeout: 30_000 });
  await page.keyboard.up('Space');
  await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyE');
  await expect(page.getByText('You left your cart here')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
  const pausedAt = await page.locator('.clock').textContent();
  await page.waitForTimeout(500);
  await expect(page.locator('.clock')).toHaveText(pausedAt);
  await page.keyboard.press('Escape');
  await expect(page.locator('.clock')).not.toHaveText(pausedAt);
});

test('choices are remembered, and unknown ones do no harm', async ({ page }) => {
  await page.goto('/');
  await choose(page, 'Max');
  await openSettings(page);
  await choose(page, 'Fierce');
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Max' }).first()).toBeChecked();
  await expect(page.locator('input[value=hard]')).toBeChecked();
  await page.evaluate(() =>
    localStorage.setItem('tuxmart', JSON.stringify({ choices: { character0: 'raija' } })),
  );
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Tux' }).first()).toBeChecked();
  await expect(page.locator('input[value=low]')).toBeChecked();
});

test('arrow keys work in the menu, also after a game', async ({ page }) => {
  const checked = (name) => page.locator(`input[name="${name}"]:checked`);
  await page.goto('/');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await expect(checked('character0')).toHaveValue('ricky');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await expect(checked('players')).toHaveValue('2');
  await page.keyboard.press('ArrowRight');

  await openSettings(page);
  await page.keyboard.press('ArrowDown');
  await expect(checked('difficulty')).toBeFocused();
  await choose(page, 'Light');
  await start(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Resume' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('button', { name: 'Quit game' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.menu')).toBeVisible();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowLeft');
  await expect(checked('character0')).toHaveValue('tux');
});
