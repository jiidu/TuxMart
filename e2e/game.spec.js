import { expect, test } from '@playwright/test';

const STORES = ['Kulmakauppa', 'Pakkastukku', 'Yövarasto', 'Tivolitavaratalo', 'Juhannusostari'];
const GRAPHICS = { Kulmakauppa: 'Hieno', Juhannusostari: 'Vuosi 1999' };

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
    await page.locator('.choice', { hasText: name }).first().click();
  }
}

async function start(page) {
  await page.getByRole('button', { name: 'Kauppaan!' }).click();
  await expect(page.locator('.hud')).toBeVisible();
}

async function waitForGo(page) {
  await expect(page.locator('.countdown')).toHaveText('Kauppaan!', { timeout: 60_000 });
}

for (const store of STORES) {
  test(`${store}: a race runs from the menu to the receipt`, async ({ page }) => {
    await page.goto('/?demo&speed=12');
    // Two of the stores also cover the heavier graphics settings.
    await choose(page, 'Ostoskisa', store, GRAPHICS[store] ?? 'Kevyt');
    await start(page);
    await expect(page.getByRole('dialog', { name: 'Kuitti' })).toBeVisible({ timeout: 90_000 });
    await expect(page.locator('.result-lines li')).toHaveCount(4);
    await page.getByRole('button', { name: 'Valikkoon' }).click();
    await expect(page.locator('.menu')).toBeVisible();
  });
}

test('the cup adds up points and continues to the next store', async ({ page }) => {
  await page.goto('/?demo&speed=12');
  await choose(page, 'Kärrycup', 'Kevyt');
  await start(page);
  await expect(page.getByText('osakilpailu 1/5')).toBeVisible({ timeout: 90_000 });
  await page.getByRole('button', { name: 'Seuraava kauppa' }).click();
  await expect(page.getByText('osakilpailu 2/5')).toBeVisible({ timeout: 90_000 });
});

test('offers for two players use a split screen', async ({ page }) => {
  await page.goto('/');
  await choose(page, 'Tarjousryntäys', 'Kaksi', 'Kevyt');
  await start(page);
  await expect(page.locator('.panel')).toHaveCount(2);
  await waitForGo(page);
  await expect(page.locator('.offer .price').first()).toHaveText(/−\d+/, { timeout: 60_000 });
});

test('keys drive the cart, and Escape pauses and resumes', async ({ page }) => {
  await page.goto('/');
  await choose(page, 'Aikakoe', 'Kulmakauppa', 'Kevyt');
  await start(page);
  await waitForGo(page);
  await page.keyboard.down('KeyW');
  await page.keyboard.down('Space');
  const stamina = page.locator('.stamina-fill');
  await expect(stamina).not.toHaveAttribute('style', /scaleX\(1\)/, { timeout: 30_000 });
  await page.keyboard.up('Space');
  await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyE');
  await expect(page.getByText('Kärry jäi tähän')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Tauko' })).toBeVisible();
  const pausedAt = await page.locator('.clock').textContent();
  await page.waitForTimeout(500);
  await expect(page.locator('.clock')).toHaveText(pausedAt);
  await page.keyboard.press('Escape');
  await expect(page.locator('.clock')).not.toHaveText(pausedAt);
});
