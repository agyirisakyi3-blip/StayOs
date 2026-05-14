import { test, expect } from '@playwright/test';

test('should load the landing page', async ({ page }) => {
  await page.goto('/');
  // Basic check for application presence
  await expect(page).toHaveTitle(/StayOS|KingsHMS/i);
});

test('should display login form on load', async ({ page }) => {
  await page.goto('/');
  // The login form is the root page if not logged in
  const loginButton = page.getByRole('button', { name: /login|sign in|Sign In/i }).first();
  await expect(loginButton).toBeVisible();
});
