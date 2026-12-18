import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi as vitest } from 'vitest';
import { makeApi, makeCohortItem, makeCourse, renderApp } from './test-utils.tsx';

describe('Lớp list A08', () => {
  it('lists cohorts with course, end date and learner count', async () => {
    const api = makeApi({
      listCohorts: vitest.fn().mockResolvedValue([makeCohortItem({ name: 'K1', end_date: '2027-06-30', learner_count: 3 })]),
    });
    renderApp(api);
    const row = (await screen.findByRole('cell', { name: 'K1' })).closest('tr')!;
    expect(within(row).getByText('Tiếng Trung nhà máy')).toBeInTheDocument();
    expect(within(row).getByText('30/06/2027')).toBeInTheDocument();
    expect(within(row).getByText('3')).toBeInTheDocument();
  });

  it('shows the empty state with a button to create the first cohort', async () => {
    renderApp(makeApi({ listCohorts: vitest.fn().mockResolvedValue([]) }));
    expect(await screen.findByText('Chưa có lớp nào. Tạo lớp đầu tiên')).toBeInTheDocument();
  });

  it('asks for a course first when no course exists', async () => {
    renderApp(makeApi({ listCohorts: vitest.fn().mockResolvedValue([]), listCourses: vitest.fn().mockResolvedValue([]) }));
    expect(await screen.findByText(/Hãy tạo khoá học trước/)).toBeInTheDocument();
  });

  it('shows a retry box when loading fails', async () => {
    renderApp(makeApi({ listCohorts: vitest.fn().mockRejectedValue(new Error('boom')) }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Không tải được dữ liệu');
  });
});

describe('course-name form (E01-REQ-41)', () => {
  it('creates a course from its name only', async () => {
    const api = makeApi();
    renderApp(api);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Tạo khoá học' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Tên khoá học'), '  Tiếng Trung giao tiếp ');
    await user.click(within(dialog).getByRole('button', { name: 'Tạo khoá học' }));
    expect(api.createCourse).toHaveBeenCalledWith('Tiếng Trung giao tiếp');
    expect(await screen.findByText('Đã tạo khoá học.')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('refuses an empty name with a field error', async () => {
    const api = makeApi();
    renderApp(api);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Tạo khoá học' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Tạo khoá học' }));
    expect(await screen.findByText('Hãy nhập tên khoá học.')).toBeInTheDocument();
    expect(api.createCourse).not.toHaveBeenCalled();
  });
});

describe('cohort form (E01-REQ-23)', () => {
  it('creates a cohort with name, course and end date', async () => {
    const api = makeApi({ listCourses: vitest.fn().mockResolvedValue([makeCourse({ id: 'course-9', name: 'Cơ bản' })]) });
    renderApp(api);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Tạo lớp' }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText('Tên lớp'), 'K2');
    await user.selectOptions(await within(dialog).findByLabelText('Khoá học'), 'course-9');
    await user.type(within(dialog).getByLabelText('Học đến ngày'), '2027-06-30');
    await user.click(within(dialog).getByRole('button', { name: 'Tạo lớp' }));
    expect(api.createCohort).toHaveBeenCalledWith({ name: 'K2', course_id: 'course-9', end_date: '2027-06-30' });
    expect(await screen.findByText('Đã tạo lớp.')).toBeInTheDocument();
  });

  it('refuses a save with missing fields', async () => {
    const api = makeApi();
    renderApp(api);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Tạo lớp' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Tạo lớp' }));
    expect(await screen.findByText('Hãy nhập tên lớp.')).toBeInTheDocument();
    expect(screen.getByText('Hãy chọn khoá học.')).toBeInTheDocument();
    expect(screen.getByText('Hãy chọn ngày kết thúc.')).toBeInTheDocument();
    expect(api.createCohort).not.toHaveBeenCalled();
  });

  it('asks for unsaved-change confirmation on Huỷ', async () => {
    renderApp(makeApi());
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Tạo lớp' }));
    await user.type(within(screen.getByRole('dialog')).getByLabelText('Tên lớp'), 'K2');
    await user.keyboard('{Escape}');
    expect(await screen.findByRole('alertdialog')).toHaveTextContent('Bỏ thay đổi?');
    await user.click(screen.getByRole('button', { name: 'Bỏ thay đổi' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
