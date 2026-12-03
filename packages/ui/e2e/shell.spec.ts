import { expect, test } from '@playwright/test';

test.describe('smoke', () => {
  test('opens account creation from the cover', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('tab', { name: 'Create Account' }).click();

    await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Nickname' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Create Account' })
    ).toBeVisible();
  });
});

test.describe('regression', () => {
  test('an empty sign-in stays on the form', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Sign in' }).click();

    const email = page.getByRole('textbox', { name: 'Email' });
    await expect(page.getByRole('tab', { name: 'Sign In' })).toBeVisible();
    await expect(email).toBeVisible();
    await expect
      .poll(() =>
        email.evaluate((field: HTMLInputElement) => field.validity.valid)
      )
      .toBe(false);
  });

  test('a deep link still shows the sign-in shell', async ({ page }) => {
    for (const path of ['/world', '/encounter', '/building', '/missing']) {
      await page.goto(path);

      await expect(page).toHaveTitle('New Order Game');
      await expect(page.getByRole('tab', { name: 'Sign In' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    }
  });
});
