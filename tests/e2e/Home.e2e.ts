import { expect, test } from '@playwright/test';

test('renders home page', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: '新乡高校周边今天吃什么' })).toBeVisible();
  await expect(page.getByRole('link', { name: '登录' })).toBeVisible();
});

test('renders auth page', async ({ page }) => {
  await page.goto('/auth');

  await expect(page.getByRole('heading', { name: '欢迎来到食友' })).toBeVisible();
  await expect(page.getByRole('button', { name: '手机号验证码登录' })).toBeVisible();
});
