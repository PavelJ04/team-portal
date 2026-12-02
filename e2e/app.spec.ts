import { expect, test } from '@playwright/test';

test.describe('Týmový portál', () => {
  test('nepřihlášenému uživateli zobrazí přihlášení', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Týmový portál' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Přihlásit se' })).toBeVisible();
  });

  test('přepne na registraci s volbou trenéra', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Chci vytvořit účet' }).click();

    await expect(page.getByRole('button', { name: 'Vytvořit účet' })).toBeVisible();
    await expect(page.getByText('Jsem trenér')).toBeVisible();
  });
});
