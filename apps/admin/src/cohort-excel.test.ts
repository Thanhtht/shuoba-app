import { describe, expect, it } from 'vitest';
import { buildScoreRows, buildSummaryRows, excelFileName } from './lib/cohortExcel.ts';
import { makeCohortLearner, makeCohortProgress } from './test-utils.tsx';

const progress = makeCohortProgress({
  learners: [
    makeCohortLearner({
      full_name: 'Nguyễn Thị Lan',
      username: 'lan.nguyen',
      cells: [
        { lesson_id: 'l1', completed: true, best_score_percent: 90 },
        { lesson_id: 'l2', completed: true, best_score_percent: null },
        { lesson_id: 'l3', completed: false, best_score_percent: null },
      ],
    }),
    makeCohortLearner({ account_id: 'b', enrollment_id: 'eb', full_name: 'Phạm Thị Dung', username: 'dung.pham', phone: null, started: false, last_study_at: null, latest_score_percent: null, latest_passed: null, lessons_done: 0, cells: [] }),
  ],
});

describe('Excel rows', () => {
  it('writes best score, "Đã học" and an empty cell on the score sheet (E04-REQ-56, 57)', () => {
    const rows = buildScoreRows(progress);
    expect(rows).toHaveLength(3);
    expect((rows[0] as { value: string }[]).map((c) => c.value)).toEqual(['Họ và tên', 'Tên đăng nhập', 'Bài 1 · Chào hỏi', 'Bài 2 · Giới thiệu bản thân', 'Bài 3 · An toàn lao động']);
    expect(rows[1]!.slice(0, 2)).toEqual(['Nguyễn Thị Lan', 'lan.nguyen']);
    expect(rows[1]![2]).toMatchObject({ value: 90 });
    expect(rows[1]![3]).toBe('Đã học');
    expect(rows[1]![4]).toBeNull();
    expect(rows[2]!.slice(2)).toEqual([null, null, null]);
  });

  it('writes one summary row per learner with numbers as numbers and the phone as text (E04-REQ-55)', () => {
    const rows = buildSummaryRows(progress);
    expect(rows).toHaveLength(3);
    const lan = rows[1]!;
    expect(lan[2]).toBe('0912345678');
    expect(lan[3]).toBe('Bài 2 · Giới thiệu bản thân');
    expect(lan[4]).toBe(1);
    expect(lan[5]).toBe(3);
    expect(lan[6]).toMatchObject({ value: 90 });
    expect(lan[7]).toMatchObject({ value: new Date(Date.UTC(2026, 11, 25)) });
    expect(lan[8]).toMatchObject({ value: new Date(Date.UTC(2027, 5, 30)) });
    expect(lan[9]).toBe('Đang học');
    const dung = rows[2]!;
    expect(dung[2]).toBeNull();
    expect(dung[3]).toBe('Chưa bắt đầu');
    expect(dung[6]).toBeNull();
    expect(dung[7]).toBeNull();
  });

  it('names the file without accents', () => {
    expect(excelFileName(makeCohortProgress({ cohort: { id: 'c', name: 'Lớp Đêm K12', end_date: '2027-06-30', course_name: 'x' } }), '2026-12-25')).toBe('Lop-Lop-Dem-K12-tien-do-2026-12-25.xlsx');
  });
});
