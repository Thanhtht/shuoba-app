// A-login against a real project (E01-REQ-20, E01-REQ-06): a teacher lands on the Lớp list; a wrong password is refused.
import { expect, test } from '@playwright/test';
import { SKIP_REASON, adminBaseUrl, e2eConfigured } from './env.ts';

test.skip(!e2eConfigured(), SKIP_REASON);

async function login(page: import('@playwright/test').Page, username: string, password: string) {
  await page.goto(`${adminBaseUrl}/login`);
  await page.getByLabel('Tên đăng nhập').fill(username);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

test('an admin signs in and lands on the Lớp list', async ({ page }) => {
  await login(page, process.env.E2E_ADMIN_USERNAME!, process.env.E2E_ADMIN_PASSWORD!);
  await expect(page.getByRole('heading', { name: 'Lớp', exact: true })).toBeVisible();
});

test('a wrong password shows the shared refusal message', async ({ page }) => {
  await login(page, process.env.E2E_ADMIN_USERNAME!, 'definitely-not-the-password');
  await expect(page.getByRole('alert')).toHaveText('Sai tên đăng nhập hoặc mật khẩu');
});
