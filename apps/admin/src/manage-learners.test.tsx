import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { lan, lanDetail, makeApi, makeCohortItem, renderApp } from './test-utils.tsx';

describe('A05 learner list (E01-REQ-28)', () => {
  it('lists name, username, phone, Lớp and status', async () => {
    renderApp(makeApi(), '/learners');
    const row = (await screen.findByRole('link', { name: 'Nguyễn Thị Lan' })).closest('tr')!;
    expect(within(row).getByText('lan.nguyen')).toBeInTheDocument();
    expect(within(row).getByText('0912 345 678')).toBeInTheDocument();
    expect(within(row).getByText('K1')).toBeInTheDocument();
    expect(within(row).getByText('Đang học')).toBeInTheDocument();
  });

  it('searches without accents and filters by Lớp and status', async () => {
    renderApp(makeApi({ listCohorts: vitest.fn().mockResolvedValue([makeCohortItem({ id: 'cohort-1', name: 'K1' }), makeCohortItem({ id: 'cohort-2', name: 'K2' })]) }), '/learners');
    const user = userEvent.setup();
    await screen.findByRole('link', { name: 'Nguyễn Thị Lan' });
    await user.type(screen.getByLabelText('Tên, tên đăng nhập hoặc số điện thoại'), 'tran van');
    expect(screen.queryByRole('link', { name: 'Nguyễn Thị Lan' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Trần Văn Minh' })).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Tên, tên đăng nhập hoặc số điện thoại'));
    await user.selectOptions(screen.getByLabelText('Lớp'), 'cohort-1');
    expect(screen.getByRole('link', { name: 'Nguyễn Thị Lan' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Trần Văn Minh' })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Trạng thái'), 'locked');
    expect(await screen.findByText('Không có học viên nào khớp.')).toBeInTheDocument();
  });
});

describe('A07 learner detail', () => {
  async function open(api = makeApi()) {
    renderApp(api, `/learners/${lan.id}`);
    await screen.findByRole('heading', { name: 'Nguyễn Thị Lan' });
    return { api, user: userEvent.setup() };
  }

  it('shows each enrollment with course, Lớp and end date (E01-REQ-29)', async () => {
    await open();
    const row = screen.getByRole('cell', { name: 'Tiếng Trung nhà máy' }).closest('tr')!;
    expect(within(row).getByText('K1')).toBeInTheDocument();
    expect(within(row).getByText('30/06/2099')).toBeInTheDocument();
    expect(within(row).getByText('Đang học')).toBeInTheDocument();
  });

  it('marks an enrollment whose end date has passed as expired', async () => {
    const detail = { ...lanDetail, enrollments: [{ ...lanDetail.enrollments[0]!, access_end_date: '2020-01-01' }] };
    await open(makeApi({ getLearner: vitest.fn().mockResolvedValue(detail) }));
    expect(screen.getByText('Hết hạn')).toBeInTheDocument();
  });

  it('changes the access end date only after the teacher confirms (E01-REQ-30)', async () => {
    const { api, user } = await open();
    await user.click(screen.getByRole('button', { name: 'Đổi ngày hết hạn' }));
    const dialog = screen.getByRole('alertdialog');
    const input = within(dialog).getByLabelText('Ngày hết hạn mới');
    await user.clear(input);
    await user.type(input, '2099-12-31');
    expect(within(dialog).getByText(/31\/12\/2099/)).toBeInTheDocument();
    expect(api.setAccessEndDate).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));
    expect(api.setAccessEndDate).toHaveBeenCalledWith('enr-1', '2099-12-31');
    expect(await screen.findByText('Đã lưu.')).toBeInTheDocument();
  });

  it('removes an enrollment after confirmation naming the course (E01-REQ-31)', async () => {
    const { api, user } = await open();
    await user.click(screen.getByRole('button', { name: 'Gỡ khỏi lớp' }));
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText(/mất quyền vào khoá học Tiếng Trung nhà máy/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));
    expect(api.removeEnrollment).toHaveBeenCalledWith('enr-1');
  });

  it('adds the learner to another Lớp without a confirmation (E01-REQ-27)', async () => {
    const api = makeApi({ listCohorts: vitest.fn().mockResolvedValue([makeCohortItem({ id: 'cohort-1', name: 'K1' }), makeCohortItem({ id: 'cohort-2', name: 'K2' })]) });
    const { user } = await open(api);
    const select = screen.getByLabelText('Thêm vào lớp khác');
    expect(within(select).queryByRole('option', { name: /K1/ })).not.toBeInTheDocument(); // already in K1
    await user.selectOptions(select, 'cohort-2');
    await user.click(screen.getByRole('button', { name: 'Thêm' }));
    expect(api.enrollLearner).toHaveBeenCalledWith('acc-lan', 'cohort-2');
  });

  it('resets the password after confirmation and shows the one-time password once (E01-REQ-32)', async () => {
    const { api, user } = await open();
    await user.click(screen.getByRole('button', { name: 'Cấp lại mật khẩu' }));
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText(/đăng xuất khỏi mọi điện thoại/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));
    expect(api.resetPassword).toHaveBeenCalledWith('acc-lan');
    expect(await screen.findByTestId('one-time-password')).toHaveTextContent('Zq8wT4nB');
    await user.click(screen.getByRole('button', { name: /đóng/ }));
    expect(screen.queryByText('Zq8wT4nB')).not.toBeInTheDocument();
  });

  it('edits the full name after confirmation (QT-10)', async () => {
    const { api, user } = await open();
    await user.click(screen.getByRole('button', { name: 'Sửa họ tên' }));
    const dialog = screen.getByRole('alertdialog');
    const input = within(dialog).getByLabelText('Họ và tên');
    expect(input).toHaveValue('Nguyễn Thị Lan');
    await user.clear(input);
    expect(within(dialog).getByRole('button', { name: 'Xác nhận' })).toBeDisabled();
    await user.type(input, '  Nguyễn Lan ');
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));
    expect(api.setFullName).toHaveBeenCalledWith('acc-lan', '  Nguyễn Lan ');
  });

  it('changes the device limit (E01-REQ-33) and refuses 0', async () => {
    const { api, user } = await open();
    await user.click(screen.getByRole('button', { name: 'Đổi số điện thoại' }));
    const dialog = screen.getByRole('alertdialog');
    const input = within(dialog).getByLabelText('Số điện thoại được dùng cùng lúc');
    await user.clear(input);
    await user.type(input, '0');
    expect(within(dialog).getByRole('button', { name: 'Xác nhận' })).toBeDisabled();
    await user.clear(input);
    await user.type(input, '2');
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));
    expect(api.setDeviceLimit).toHaveBeenCalledWith('acc-lan', 2);
  });

  it('locks the account after confirmation (E01-REQ-34)', async () => {
    const { api, user } = await open();
    await user.click(screen.getByRole('button', { name: 'Khoá tài khoản' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xác nhận' }));
    expect(api.setAccountStatus).toHaveBeenCalledWith('acc-lan', 'locked');
  });

  it('offers unlock for a locked account', async () => {
    const detail = { ...lanDetail, learner: { ...lan, status: 'locked' as const } };
    const { api, user } = await open(makeApi({ getLearner: vitest.fn().mockResolvedValue(detail) }));
    await user.click(screen.getByRole('button', { name: 'Mở khoá tài khoản' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xác nhận' }));
    expect(api.setAccountStatus).toHaveBeenCalledWith('acc-lan', 'active');
  });

  it('anonymizes only after the username is typed (E01-REQ-35)', async () => {
    const { api, user } = await open();
    await user.click(screen.getByRole('button', { name: 'Xoá tài khoản' }));
    const dialog = screen.getByRole('alertdialog');
    const confirm = within(dialog).getByRole('button', { name: 'Xác nhận' });
    expect(confirm).toBeDisabled();
    await user.type(within(dialog).getByLabelText('Tên đăng nhập'), 'lan.nguyen');
    await user.click(confirm);
    expect(api.anonymizeAccount).toHaveBeenCalledWith('acc-lan', 'lan.nguyen');
  });

  it('shows the error text inside the dialog when the action fails', async () => {
    const api = makeApi({ setAccountStatus: vitest.fn().mockRejectedValue(new ApiError('FORBIDDEN')) });
    const { user } = await open(api);
    await user.click(screen.getByRole('button', { name: 'Khoá tài khoản' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Xác nhận' }));
    expect(await within(screen.getByRole('alertdialog')).findByRole('alert')).toHaveTextContent('Bạn không có quyền');
  });

  it('shows no actions for an anonymized learner', async () => {
    const detail = { ...lanDetail, learner: { ...lan, status: 'anonymized' as const } };
    await open(makeApi({ getLearner: vitest.fn().mockResolvedValue(detail) }));
    expect(screen.queryByRole('button', { name: 'Cấp lại mật khẩu' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Gỡ khỏi lớp' })).not.toBeInTheDocument();
  });
});

describe('hide a Lớp (E01-REQ-34)', () => {
  it('hides after confirmation; delete is never offered (BR-13)', async () => {
    const api = makeApi();
    renderApp(api, '/');
    const user = userEvent.setup();
    expect(screen.queryByRole('button', { name: /xoá lớp/i })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Ẩn lớp K1' }));
    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText(/dữ liệu học vẫn được giữ nguyên/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Ẩn lớp' }));
    expect(api.hideCohort).toHaveBeenCalledWith('cohort-1');
  });

  it('does not list a hidden Lớp', async () => {
    const hidden = makeCohortItem({ name: 'K0' });
    hidden.cohort.status = 'hidden' as never;
    renderApp(makeApi({ listCohorts: vitest.fn().mockResolvedValue([hidden, makeCohortItem({ id: 'c2', name: 'K9' })]) }));
    expect(await screen.findByRole('cell', { name: 'K9' })).toBeInTheDocument();
    expect(screen.queryByRole('cell', { name: 'K0' })).not.toBeInTheDocument();
  });
});

describe('audit page (E01-REQ-37)', () => {
  it('lists who did what to whom', async () => {
    const api = makeApi({
      listAuditLog: vitest.fn().mockResolvedValue([
        { id: 'a1', created_at: '2026-12-21T08:15:00Z', action: 'password_reset', actor_name: 'Cô Hà', target_name: 'Nguyễn Thị Lan', details: {} },
        { id: 'a2', created_at: '2026-12-21T08:10:00Z', action: 'access_end_date_changed', actor_name: 'Cô Hà', target_name: 'Trần Văn Minh', details: {} },
      ]),
    });
    renderApp(api, '/audit');
    const row = (await screen.findByText('Cấp lại mật khẩu')).closest('tr')!;
    expect(within(row).getByText('21/12/2026 15:15')).toBeInTheDocument();
    expect(within(row).getByText('Cô Hà')).toBeInTheDocument();
    expect(within(row).getByText('Nguyễn Thị Lan')).toBeInTheDocument();
    expect(screen.getByText('Đổi ngày hết hạn')).toBeInTheDocument();
  });

  it('shows an empty message', async () => {
    renderApp(makeApi(), '/audit');
    expect(await screen.findByText('Chưa có thao tác nào.')).toBeInTheDocument();
  });
});

describe('learner progress on A07 (E04-REQ-50, 51)', () => {
  it('lists each lesson with done state, date, best score and attempts', async () => {
    const api = makeApi({
      getLearnerProgress: vitest.fn().mockResolvedValue([
        {
          enrollment_id: 'enr-1',
          course_id: 'course-1',
          course_name: 'Tiếng Trung nhà máy',
          cohort_name: 'K1',
          lessons: [
            { lesson_id: 'l1', lesson_number: 1, name: 'Chào hỏi', completed_at: '2026-12-20T03:00:00Z', best_score_percent: 90, attempt_count: 3 },
            { lesson_id: 'l2', lesson_number: 2, name: 'Giới thiệu', completed_at: null, best_score_percent: null, attempt_count: 0 },
          ],
        },
      ]),
    });
    renderApp(api, '/learners/acc-lan');
    const first = (await screen.findByText('1. Chào hỏi')).closest('tr')!;
    expect(within(first).getByText('Đã xong')).toBeInTheDocument();
    expect(within(first).getByText('20/12/2026')).toBeInTheDocument();
    expect(within(first).getByText('90%')).toBeInTheDocument();
    expect(within(first).getByText('3')).toBeInTheDocument();
    const second = screen.getByText('2. Giới thiệu').closest('tr')!;
    expect(within(second).getByText('Chưa xong')).toBeInTheDocument();
    expect(within(second).getAllByText('—')).toHaveLength(2);
    expect(api.getLearnerProgress).toHaveBeenCalledWith('acc-lan');
  });

  it('refuses an empty full name with a field error (E04-REQ-53)', async () => {
    const api = makeApi();
    renderApp(api, '/learners/acc-lan');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Sửa họ tên' }));
    const dialog = screen.getByRole('alertdialog');
    await user.clear(within(dialog).getByLabelText('Họ và tên'));
    expect(within(dialog).getByText('Hãy nhập họ và tên.')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Xác nhận' })).toBeDisabled();
    expect(api.setFullName).not.toHaveBeenCalled();
  });
});
