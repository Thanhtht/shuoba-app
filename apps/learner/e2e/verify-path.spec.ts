// The Verify path of story "A teacher enrolls a learner who then logs in and sees the course":
// a teacher creates a course, a Lớp and a learner; the learner logs in with the phone number and the one-time
// password, sets a personal password and sees the course. Also covers E01-REQ-06 and E01-REQ-21 end to end.
import { devices, expect, test, type Page } from '@playwright/test';
import { SKIP_REASON, e2eConfigured, e2eUrls, requireEnv } from './env.ts';

test.skip(!e2eConfigured(), SKIP_REASON);

const urls = e2eUrls();

function runId(): string {
  return Date.now().toString(36);
}

/** `+180 days` as `YYYY-MM-DD` and as the `DD/MM/YYYY` the apps show. */
function futureDate(days: number): { iso: string; shown: string } {
  const d = new Date(Date.now() + days * 86_400_000);
  const iso = d.toISOString().slice(0, 10);
  const [y, m, day] = iso.split('-');
  return { iso, shown: `${day}/${m}/${y}` };
}

async function adminLogin(page: Page, username: string, password: string) {
  await page.goto(`${urls.admin}/login`);
  await page.getByLabel('Tên đăng nhập').fill(username);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

async function learnerLogin(page: Page, identifier: string, password: string) {
  await page.goto(`${urls.learner}/login`);
  await page.getByLabel('Tên đăng nhập hoặc số điện thoại').fill(identifier);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

test('teacher enrolls a learner who logs in, sets a password and sees the course', async ({ browser }) => {
  const id = runId();
  const courseName = `E2E Khoá học ${id}`;
  const cohortName = `E2E-${id}`;
  const username = `e2e.${id}`;
  const phoneDigits = `09${Math.floor(Math.random() * 1e8).toString().padStart(8, '0')}`;
  const end = futureDate(180);
  const newPassword = `Own-${id}-pw`;

  // 1. The teacher (desktop) creates a course, a Lớp and a learner.
  const adminContext = await browser.newContext();
  const admin = await adminContext.newPage();
  await adminLogin(admin, requireEnv('E2E_ADMIN_USERNAME'), requireEnv('E2E_ADMIN_PASSWORD'));
  await expect(admin.getByRole('heading', { name: 'Lớp', exact: true })).toBeVisible();

  await admin.getByRole('button', { name: 'Tạo khoá học' }).first().click();
  let dialog = admin.getByRole('dialog');
  await dialog.getByLabel('Tên khoá học').fill(courseName);
  await dialog.getByRole('button', { name: 'Tạo khoá học' }).click();
  await expect(dialog).toBeHidden();

  await admin.getByRole('button', { name: 'Tạo lớp' }).first().click();
  dialog = admin.getByRole('dialog');
  await dialog.getByLabel('Tên lớp').fill(cohortName);
  await dialog.getByLabel('Khoá học').selectOption({ label: courseName });
  await dialog.getByLabel('Học đến ngày').fill(end.iso);
  await dialog.getByRole('button', { name: 'Tạo lớp' }).click();
  await expect(dialog).toBeHidden();
  await expect(admin.getByRole('cell', { name: cohortName })).toBeVisible();

  await admin.getByRole('button', { name: 'Thêm học viên' }).click();
  dialog = admin.getByRole('dialog');
  await dialog.getByLabel('Họ và tên').fill('Nguyễn Thị Lan');
  await dialog.getByLabel('Số điện thoại').fill(phoneDigits);
  await dialog.getByLabel('Tên đăng nhập').fill(username);
  await dialog.getByLabel('Lớp', { exact: true }).selectOption({ label: `${cohortName} · ${courseName}` });
  await dialog.getByRole('button', { name: 'Tạo tài khoản' }).click();

  // The one-time password appears once (E01-REQ-25).
  const oneTimePassword = (await admin.getByTestId('one-time-password').textContent())?.trim();
  expect(oneTimePassword).toBeTruthy();
  await admin.getByRole('button', { name: 'Đã gửi cho học viên, đóng' }).click();

  // 2. The learner (phone) logs in with the phone number and the one-time password: only S02 shows.
  const learnerContext = await browser.newContext({ ...devices['Pixel 7'] });
  const learner = await learnerContext.newPage();
  await learnerLogin(learner, phoneDigits, oneTimePassword!);
  await expect(learner.getByRole('heading', { name: 'Tạo mật khẩu của bạn' })).toBeVisible();
  await expect(learner.getByRole('heading', { name: courseName })).toHaveCount(0);

  // A weak password is refused (E01-REQ-09), then a personal one is accepted.
  await learner.getByLabel('Mật khẩu mới', { exact: true }).fill('12345');
  await learner.getByLabel('Nhập lại mật khẩu mới').fill('12345');
  await learner.getByRole('button', { name: 'Lưu mật khẩu' }).click();
  await expect(learner.getByRole('alert')).toContainText('Mật khẩu phải có ít nhất 6 ký tự.');
  await learner.getByLabel('Mật khẩu mới', { exact: true }).fill(newPassword);
  await learner.getByLabel('Nhập lại mật khẩu mới').fill(newPassword);
  await learner.getByRole('button', { name: 'Lưu mật khẩu' }).click();

  // 3. S04 opens on the only course; it has no lesson yet (E03-REQ-01, E03-REQ-10). The access end date appears
  // in the course switcher only when there are several enrollments, so `end.shown` is not checked here.
  await expect(learner.getByRole('heading', { name: courseName })).toBeVisible();
  await expect(learner.getByText('Khoá học này chưa có bài nào')).toBeVisible();

  // The session survives a reload and goes straight to the course list.
  await learner.reload();
  await expect(learner.getByRole('heading', { name: courseName })).toBeVisible();

  // 4. Log out; the username works as login with the personal password (BR-02: any letter case).
  await learner.getByRole('link', { name: 'Tài khoản' }).click();
  await learner.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(learner.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
  await learnerLogin(learner, username.toUpperCase(), newPassword);
  await expect(learner.getByRole('heading', { name: courseName })).toBeVisible();
  await learner.getByRole('link', { name: 'Tài khoản' }).click();
  await learner.getByRole('button', { name: 'Đăng xuất' }).click();

  // 5. A wrong password and an unknown name give the same message (E01-REQ-06); the old one-time password is dead.
  await learnerLogin(learner, username, oneTimePassword!);
  await expect(learner.getByRole('alert')).toHaveText('Sai tên đăng nhập hoặc mật khẩu');
  await learnerLogin(learner, `unknown.${id}`, 'whatever-1');
  await expect(learner.getByRole('alert')).toHaveText('Sai tên đăng nhập hoặc mật khẩu');

  // 6. The learner cannot use the admin website (E01-REQ-21, INV-3).
  await adminContext.close();
  const adminAsLearnerContext = await browser.newContext();
  const adminAsLearner = await adminAsLearnerContext.newPage();
  await adminLogin(adminAsLearner, username, newPassword);
  await expect(adminAsLearner.getByRole('alert')).toContainText('Tài khoản này không dùng được ở đây.');
  await expect(adminAsLearner.getByRole('heading', { name: 'Đăng nhập quản trị' })).toBeVisible();

  await adminAsLearnerContext.close();
  await learnerContext.close();
});
