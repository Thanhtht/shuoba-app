import type { Row } from 'write-excel-file/browser';
import { fill, vi } from '../i18n/vi.ts';
import type { CohortLearnerRow, CohortProgress } from './api.ts';

const PERCENT = '0"%"';
const DATE = 'dd/mm/yyyy';

/** `2027-06-30` becomes a date cell at that day (Excel dates carry no time zone). */
function dateCell(isoDate: string | null): Row[number] {
  if (!isoDate) return null;
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return null;
  return { value: new Date(Date.UTC(y, m - 1, d)), format: DATE };
}

/** A moment becomes the calendar day it falls on in Vietnam time (the same day the page shows). */
function vietnamDay(isoTimestamp: string | null): string | null {
  if (!isoTimestamp) return null;
  const date = new Date(isoTimestamp);
  return Number.isNaN(date.getTime()) ? null : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(date);
}

/** `+84912345678` becomes the text `0912345678`; a text cell, so Excel keeps the leading zero. */
function phoneText(phone: string | null): string | null {
  if (!phone) return null;
  return phone.startsWith('+84') ? `0${phone.slice(3)}` : phone;
}

function currentLesson(learner: CohortLearnerRow, lessons: CohortProgress['lessons']): string {
  if (!learner.started) return vi.cohortOverview.notStarted;
  if (learner.current_lesson_number === null) return vi.cohortOverview.allDone;
  const lesson = lessons.find((l) => l.number === learner.current_lesson_number);
  return fill(vi.cohortOverview.lessonLabel, { number: String(learner.current_lesson_number), name: lesson?.name ?? '' });
}

const header = (value: string) => ({ value, fontWeight: 'bold' as const });

/** Sheet 1 (E04-REQ-55): one row per learner. Scores and progress are numbers, the phone number is text. */
export function buildSummaryRows(progress: CohortProgress): Row[] {
  const h = vi.excel.summary;
  const rows: Row[] = [[h.name, h.username, h.phone, h.current, h.done, h.total, h.score, h.lastStudy, h.endDate, h.status].map(header)];
  for (const l of progress.learners) {
    rows.push([
      l.full_name,
      l.username,
      phoneText(l.phone),
      currentLesson(l, progress.lessons),
      l.lessons_done,
      l.lessons_total,
      l.latest_score_percent === null ? null : { value: l.latest_score_percent, format: PERCENT },
      dateCell(vietnamDay(l.last_study_at)),
      dateCell(l.access_end_date),
      vi.cohortOverview.status[l.status] ?? l.status,
    ]);
  }
  return rows;
}

/** Sheet 2 (E04-REQ-56, E04-REQ-57): learners x lessons. Best score, "Đã học" for a completed lesson without an attempt, else empty. */
export function buildScoreRows(progress: CohortProgress): Row[] {
  const rows: Row[] = [
    [vi.excel.scoreColumns.name, vi.excel.scoreColumns.username, ...progress.lessons.map((l) => fill(vi.cohortOverview.lessonLabel, { number: String(l.number), name: l.name }))].map(header),
  ];
  for (const l of progress.learners) {
    const byLesson = new Map(l.cells.map((c) => [c.lesson_id, c]));
    rows.push([
      l.full_name,
      l.username,
      ...progress.lessons.map((lesson): Row[number] => {
        const cell = byLesson.get(lesson.id);
        if (cell?.best_score_percent != null) return { value: cell.best_score_percent, format: PERCENT };
        if (cell?.completed) return vi.excel.studiedNoQuiz;
        return null;
      }),
    ]);
  }
  return rows;
}

function asciiName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function excelFileName(progress: CohortProgress, today: string): string {
  return `${fill(vi.excel.fileName, { name: asciiName(progress.cohort.name) || 'lop', date: today })}.xlsx`;
}

/**
 * E04-REQ-54, E04-REQ-60: builds both sheets from the data the page shows, then starts the download. The library loads
 * only now (AD-50). A failure before the download leaves no partial file.
 */
export async function downloadCohortExcel(progress: CohortProgress, today: string): Promise<void> {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  await writeExcelFile([
    {
      sheet: vi.excel.summarySheet,
      data: buildSummaryRows(progress),
      columns: [{ width: 26 }, { width: 18 }, { width: 16 }, { width: 34 }, { width: 14 }, { width: 12 }, { width: 18 }, { width: 14 }, { width: 14 }, { width: 20 }],
    },
    {
      sheet: vi.excel.scoreSheet,
      data: buildScoreRows(progress),
      columns: [{ width: 26 }, { width: 18 }, ...progress.lessons.map(() => ({ width: 24 }))],
    },
  ]).toFile(excelFileName(progress, today));
}
