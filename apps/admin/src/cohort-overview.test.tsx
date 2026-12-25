import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError } from './lib/api.ts';
import { makeApi, makeCohortItem, makeCohortLearner, makeCohortProgress, renderApp } from './test-utils.tsx';

vitest.mock('./lib/cohortExcel.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./lib/cohortExcel.ts')>()),
  downloadCohortExcel: vitest.fn().mockResolvedValue(undefined),
}));
import { downloadCohortExcel } from './lib/cohortExcel.ts';

const mixed = makeCohortProgress({
  learners: [
    makeCohortLearner({ account_id: 'a1', enrollment_id: 'e1', full_name: 'Lê Văn Cường', username: 'cuong.le', status: 'behind', days_since_study: 12, idle_days: 12, latest_score_percent: null, latest_passed: null, lessons_done: 1 }),
    makeCohortLearner({ account_id: 'a2', enrollment_id: 'e2', full_name: 'Phạm Thị Dung', username: 'dung.pham', status: 'password_not_set', started: false, days_since_study: null, last_study_at: null, current_lesson_number: 1, latest_score_percent: null, latest_passed: null, lessons_done: 0 }),
    makeCohortLearner({ account_id: 'a3', enrollment_id: 'e3', full_name: 'Ngô Thị Mai', username: 'mai.ngo', status: 'behind', days_since_study: 9, latest_score_percent: 60, latest_passed: false }),
    makeCohortLearner({ account_id: 'a4', enrollment_id: 'e4', full_name: 'Nguyễn Văn An', username: 'an.nguyen', status: 'studying', ends_soon: true, access_end_date: '2026-12-28' }),
    makeCohortLearner({ account_id: 'a5', enrollment_id: 'e5', full_name: 'Đỗ Minh Khang', username: 'khang.do', status: 'finished', current_lesson_number: null, lessons_done: 3, days_since_study: 1 }),
  ],
});

function rowOf(name: string) {
  return screen.getByRole('link', { name }).closest('tr')!;
}

async function open(progress = mixed, overrides = {}) {
  const api = makeApi({ getCohortProgress: vitest.fn().mockResolvedValue(progress), ...overrides });
  renderApp(api, '/cohorts/cohort-1');
  await screen.findByRole('heading', { name: 'Lớp K1' });
  return { api, user: userEvent.setup() };
}

describe('Lớp overview A09', () => {
  it('opens from the Lớp list (E04-REQ-35)', async () => {
    const api = makeApi({ listCohorts: vitest.fn().mockResolvedValue([makeCohortItem({ name: 'K1', learner_count: 5 })]), getCohortProgress: vitest.fn().mockResolvedValue(mixed) });
    renderApp(api);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('link', { name: 'K1' }));
    expect(await screen.findByRole('heading', { name: 'Lớp K1' })).toBeInTheDocument();
    expect(api.getCohortProgress).toHaveBeenCalledWith('cohort-1');
  });

  it('shows the summary numbers that match the rows (E04-REQ-36)', async () => {
    await open();
    const card = (label: string) => screen.getByText(label, { selector: 'div.text-admin-ink-secondary' }).parentElement!;
    expect(within(card('Học viên')).getByText('5')).toBeInTheDocument();
    expect(within(card('Đang học đều')).getByText('1')).toBeInTheDocument();
    expect(within(card('Chậm tiến độ')).getByText('2')).toBeInTheDocument();
    expect(within(card('Chưa đổi mật khẩu')).getByText('1')).toBeInTheDocument();
  });

  it('shows current lesson, progress, score, last study and status per learner (E04-REQ-37, 38, 42)', async () => {
    await open();
    const cuong = rowOf('Lê Văn Cường');
    expect(within(cuong).getByText('cuong.le')).toBeInTheDocument();
    expect(within(cuong).getByText('Bài 2 · Giới thiệu bản thân')).toBeInTheDocument();
    expect(within(cuong).getByText('1/3')).toBeInTheDocument();
    expect(within(cuong).getByText('12 ngày trước')).toBeInTheDocument();
    expect(within(cuong).getByText('Chậm tiến độ')).toBeInTheDocument();
    expect(within(rowOf('Ngô Thị Mai')).getByText('60% (chưa đạt)')).toBeInTheDocument();
    expect(within(rowOf('Nguyễn Văn An')).getByText('90%')).toBeInTheDocument();
    expect(within(rowOf('Nguyễn Văn An')).getByText('Hôm nay')).toBeInTheDocument();
    expect(within(rowOf('Đỗ Minh Khang')).getByText('Hôm qua')).toBeInTheDocument();
  });

  it('shows a learner who never studied as "Chưa bắt đầu" and "Chưa học" (E04-REQ-43, 44)', async () => {
    await open();
    const dung = rowOf('Phạm Thị Dung');
    expect(within(dung).getByText('Chưa bắt đầu')).toBeInTheDocument();
    expect(within(dung).getByText('Chưa học')).toBeInTheDocument();
    expect(within(dung).getByText('0/3')).toBeInTheDocument();
    expect(within(dung).getByText('Chưa đổi mật khẩu')).toBeInTheDocument();
  });

  it('marks the end date of a learner whose access ends within 7 days (E04-REQ-47)', async () => {
    await open();
    expect(within(rowOf('Nguyễn Văn An')).getByText('Hết hạn 28/12/2026')).toBeInTheDocument();
    expect(within(rowOf('Lê Văn Cường')).queryByText(/Hết hạn \d/)).not.toBeInTheDocument();
  });

  it('shows the finished learner as done with no current lesson (E04-REQ-45)', async () => {
    await open();
    const khang = rowOf('Đỗ Minh Khang');
    expect(within(khang).getByText('Đã học xong')).toBeInTheDocument();
    expect(within(khang).getByText('Đã học hết các bài')).toBeInTheDocument();
  });

  it('extends access from the row for that learner only (E04-REQ-48)', async () => {
    const { api, user } = await open();
    await user.click(within(rowOf('Nguyễn Văn An')).getByRole('button', { name: 'Gia hạn Nguyễn Văn An' }));
    const dialog = screen.getByRole('alertdialog');
    const date = within(dialog).getByLabelText('Ngày hết hạn mới');
    await user.clear(date);
    await user.type(date, '2027-01-15');
    expect(within(dialog).getByText(/15\/01\/2027/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Xác nhận' }));
    expect(api.setAccessEndDate).toHaveBeenCalledWith('e4', '2027-01-15');
    expect(await screen.findByText('Đã gia hạn.')).toBeInTheDocument();
    await waitFor(() => expect(api.getCohortProgress).toHaveBeenCalledTimes(2));
  });

  it('says so and offers to add a learner when the Lớp is empty (E04-REQ-49)', async () => {
    const { user } = await open(makeCohortProgress({ learners: [] }));
    expect(screen.getByText('Lớp này chưa có học viên.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Xuất Excel' })).toBeDisabled();
    await user.click(screen.getAllByRole('button', { name: 'Thêm học viên vào lớp' })[1]!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('pages the table but counts every learner (E04-REQ-58)', async () => {
    const many = Array.from({ length: 24 }, (_, i) =>
      makeCohortLearner({ account_id: `a${i}`, enrollment_id: `e${i}`, full_name: `Học viên ${String(i).padStart(2, '0')}`, username: `hv${i}` }),
    );
    const { user } = await open(makeCohortProgress({ learners: many }));
    expect(screen.getByText('10 trên 24 học viên')).toBeInTheDocument();
    expect(screen.getByText('Trang 1 / 3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Trang sau' }));
    expect(screen.getByText('Trang 2 / 3')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Học viên 10' })).toBeInTheDocument();
  });

  it('loads the numbers again and exports them from the same reply (E04-REQ-54, 59)', async () => {
    const { api, user } = await open();
    await user.click(screen.getByRole('button', { name: 'Xuất Excel' }));
    await waitFor(() => expect(downloadCohortExcel).toHaveBeenCalledTimes(1));
    expect(api.getCohortProgress).toHaveBeenCalledTimes(2);
    expect(vitest.mocked(downloadCohortExcel).mock.calls[0]![0].learners).toHaveLength(5);
  });

  it('says the export failed and downloads nothing (E04-REQ-60)', async () => {
    vitest.mocked(downloadCohortExcel).mockClear();
    const { api, user } = await open();
    vitest.mocked(api.getCohortProgress).mockRejectedValueOnce(new Error('boom'));
    await user.click(screen.getByRole('button', { name: 'Xuất Excel' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Không xuất được file Excel');
    expect(downloadCohortExcel).not.toHaveBeenCalled();
  });

  it('shows "not found" for a Lớp of another center (E04-REQ-61)', async () => {
    const api = makeApi({ getCohortProgress: vitest.fn().mockRejectedValue(new ApiError('NOT_FOUND')) });
    renderApp(api, '/cohorts/other');
    expect(await screen.findByRole('alert')).toHaveTextContent('Không tìm thấy lớp này.');
  });
});
