import { expect, test } from '@playwright/test';

test('review material and build a paper on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/');
  await page
    .locator('.upload input[type=file]')
    .first()
    .setInputFiles({
      name: 'chapter.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from(
        'Capital of Japan? | Tokyo\nCapital of India? | Delhi\nCapital of France? | Paris\nCapital of Spain? | Madrid'
      ),
    });
  await page.getByLabel('Question style').selectOption('Multiple choice');
  await page.getByRole('button', { name: 'Add 4 questions' }).click();
  await page.locator('.fields select').nth(2).selectOption({ label: 'Science' });
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(page.locator('.exam .problem')).toHaveCount(4);
  await expect(page.locator('.exam .choices span')).toHaveCount(16);
  await page.getByRole('button', { name: 'Answer key' }).click();
  await expect(page.locator('.exam')).toContainText('Tokyo');
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(360);
  await page.locator('.mobileBar .generate').click();
  await expect(page).toHaveURL(/\/app\/editor\//);
});
