import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { useApi } from '../auth/AuthProvider.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { LearnerFormDialog } from '../components/LearnerFormDialog.tsx';
import { inputClass, primaryButtonClass, secondaryButtonClass } from '../components/Modal.tsx';
import { OneTimePasswordDialog } from '../components/OneTimePasswordDialog.tsx';
import { PageHeader, StatusPill, TableCard } from '../components/page.tsx';
import { fill, formatDate, vi } from '../i18n/vi.ts';
import type { CohortLearnerRow, CohortProgress, CreatedAccount } from '../lib/api.ts';
import { downloadCohortExcel } from '../lib/cohortExcel.ts';
import { todayInVietnam } from '../lib/dates.ts';
import { errorText } from '../lib/errorText.ts';

const PAGE_SIZE = 10;
const t = vi.cohortOverview;

type Tone = 'ok' | 'warn' | 'info' | 'muted';
const STATUS_TONE: Record<CohortLearnerRow['status'], Tone> = {
  studying: 'ok',
  behind: 'warn',
  password_not_set: 'info',
  finished: 'ok',
  locked: 'muted',
  expired: 'muted',
};

function currentLessonText(learner: CohortLearnerRow, lessons: CohortProgress['lessons']): string {
  if (!learner.started) return t.notStarted;
  if (learner.current_lesson_number === null) return t.allDone;
  const lesson = lessons.find((l) => l.number === learner.current_lesson_number);
  return fill(t.lessonLabel, { number: String(learner.current_lesson_number), name: lesson?.name ?? '' });
}

function lastStudyText(days: number | null): string {
  if (days === null) return t.neverStudied;
  if (days <= 0) return t.today;
  if (days === 1) return t.yesterday;
  return fill(t.daysAgo, { days: String(days) });
}

function scoreText(learner: CohortLearnerRow): string {
  if (learner.latest_score_percent === null) return t.noScore;
  // E04-REQ-38: a failed latest score carries "chưa đạt".
  return learner.latest_passed === false ? `${learner.latest_score_percent}% ${t.failedMark}` : `${learner.latest_score_percent}%`;
}

function SummaryCard({ label, value, hint, tone }: { label: string; value: number; hint?: string; tone?: 'ok' | 'warn' }) {
  const color = tone === 'ok' ? 'text-status-ok-ink' : tone === 'warn' ? 'text-status-warn-ink' : 'text-admin-ink';
  return (
    <div className="rounded-xs bg-surface p-5 shadow-[0_1px_4px_rgba(25,42,62,0.08)]">
      <div className="text-admin-ink-secondary">{label}</div>
      <div className={`mt-1 text-[32px] font-semibold leading-10 ${color}`}>{value}</div>
      <div className="min-h-5 text-[13px] text-admin-ink-secondary">{hint}</div>
    </div>
  );
}

/** A09 Lớp overview: who is falling behind, one row per learner, Excel export (E04-REQ-35 to E04-REQ-49, E04-REQ-54 to E04-REQ-60). */
export function CohortOverviewPage() {
  const { cohortId = '' } = useParams();
  const api = useApi();
  const queryClient = useQueryClient();
  const queryKey = ['cohort-progress', cohortId];
  const progress = useQuery({ queryKey, queryFn: () => api.getCohortProgress(cohortId) });
  const [page, setPage] = useState(1);
  const [extending, setExtending] = useState<CohortLearnerRow | null>(null);
  const [newDate, setNewDate] = useState('');
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState<CreatedAccount | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  if (progress.isPending) return <p className="mt-8 text-admin-ink-secondary">{vi.common.loading}</p>;
  if (progress.isError) {
    return (
      <div role="alert" className="mt-8 rounded-sm bg-error-tint p-4 text-error-ink">
        {errorText(progress.error) === vi.common.loadFailed ? vi.common.loadFailed : t.notFound}{' '}
        <button type="button" className="font-medium underline" onClick={() => void progress.refetch()}>
          {vi.common.retry}
        </button>{' '}
        <Link to="/" className="font-medium underline">
          {t.back}
        </Link>
      </div>
    );
  }

  const data = progress.data;
  const { learners } = data;
  const count = (status: CohortLearnerRow['status']) => learners.filter((l) => l.status === status).length;
  const pages = Math.max(1, Math.ceil(learners.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const shown = learners.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey }),
      queryClient.invalidateQueries({ queryKey: ['cohorts'] }),
      queryClient.invalidateQueries({ queryKey: ['learners'] }),
      queryClient.invalidateQueries({ queryKey: ['learner'] }),
      queryClient.invalidateQueries({ queryKey: ['audit'] }),
    ]);
  }

  /** E04-REQ-59, E04-REQ-60: loads the numbers again, shows them, and writes the file from that same reply. */
  async function exportExcel() {
    setExporting(true);
    setExportError(false);
    try {
      const fresh = await api.getCohortProgress(cohortId);
      queryClient.setQueryData(queryKey, fresh);
      await downloadCohortExcel(fresh, todayInVietnam());
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={`Lớp ${data.cohort.name}`}
        subtitle={fill(t.subtitle, { course: data.cohort.course_name, end: formatDate(data.cohort.end_date) })}
        back={
          <Link to="/" className="text-sm text-brand-red">
            {t.back}
          </Link>
        }
      />

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label={t.cards.learners} value={learners.length} />
        <SummaryCard label={t.cards.studying} value={count('studying')} hint={t.cards.studyingHint} tone="ok" />
        <SummaryCard label={t.cards.behind} value={count('behind')} hint={t.cards.behindHint} tone="warn" />
        <SummaryCard label={t.cards.noPassword} value={count('password_not_set')} hint={t.cards.noPasswordHint} />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          {t.tableTitle} <span className="text-sm font-normal text-admin-ink-secondary">· {t.tableHint}</span>
        </h2>
        <div className="flex gap-3">
          <button type="button" className={secondaryButtonClass} onClick={() => void exportExcel()} disabled={exporting || learners.length === 0}>
            {exporting ? t.exporting : t.export}
          </button>
          <button type="button" className={primaryButtonClass} onClick={() => setAdding(true)}>
            {t.addLearner}
          </button>
        </div>
      </div>
      {exportError && (
        <p role="alert" className="mb-4 rounded-sm bg-error-tint p-3 text-error-ink">
          {t.exportFailed}
        </p>
      )}

      {learners.length === 0 ? (
        <div className="rounded-sm bg-surface p-12 text-center">
          <p className="mb-4 text-lg">{t.emptyTitle}</p>
          <button type="button" className={primaryButtonClass} onClick={() => setAdding(true)}>
            {t.addLearner}
          </button>
        </div>
      ) : (
        <TableCard
          footer={
            <div className="flex items-center justify-between gap-4">
              <span>{fill(t.range, { shown: String(shown.length), total: String(learners.length) })}</span>
              <span className="flex items-center gap-3">
                <button type="button" aria-label={t.previous} disabled={current <= 1} onClick={() => setPage(current - 1)} className="px-1 text-lg leading-none disabled:opacity-30">
                  ‹
                </button>
                <span>{fill(t.page, { page: String(current), pages: String(pages) })}</span>
                <button type="button" aria-label={t.next} disabled={current >= pages} onClick={() => setPage(current + 1)} className="px-1 text-lg leading-none disabled:opacity-30">
                  ›
                </button>
              </span>
            </div>
          }
        >
          <table className="w-full text-left">
            <thead>
              <tr className="text-[13px] font-normal text-admin-ink-table-head">
                <th className="px-5 py-4 font-normal">{t.columns.learner}</th>
                <th className="px-5 py-4 font-normal">{t.columns.current}</th>
                <th className="px-5 py-4 font-normal">{t.columns.progress}</th>
                <th className="px-5 py-4 font-normal">{t.columns.score}</th>
                <th className="px-5 py-4 font-normal">{t.columns.lastStudy}</th>
                <th className="px-5 py-4 font-normal">{t.columns.status}</th>
                <th className="px-5 py-4" />
              </tr>
            </thead>
            <tbody className="text-admin-ink-table">
              {shown.map((learner) => {
                const percent = learner.lessons_total > 0 ? Math.round((learner.lessons_done / learner.lessons_total) * 100) : 0;
                const slow = learner.status === 'behind' || !learner.started;
                return (
                  <tr key={learner.enrollment_id} className="border-t border-admin-divider">
                    <td className="px-5 py-4">
                      <Link to={`/learners/${learner.account_id}`} className="font-medium text-admin-ink hover:text-brand-red hover:underline">
                        {learner.full_name}
                      </Link>
                      <div className="text-[13px] text-admin-ink-secondary">{learner.username}</div>
                    </td>
                    <td className="px-5 py-4">{currentLessonText(learner, data.lessons)}</td>
                    <td className="px-5 py-4">
                      <span className="flex items-center gap-3 whitespace-nowrap">
                        <span aria-hidden="true" className="h-1.5 w-20 overflow-hidden rounded-full bg-admin-divider">
                          <span className="block h-full rounded-full bg-status-ok-ink" style={{ width: `${percent}%` }} />
                        </span>
                        {learner.lessons_done}/{learner.lessons_total}
                      </span>
                    </td>
                    <td className="px-5 py-4">{scoreText(learner)}</td>
                    <td className={`px-5 py-4 ${slow && learner.status !== 'finished' ? 'font-semibold text-status-warn-ink' : ''}`}>{lastStudyText(learner.days_since_study)}</td>
                    <td className="px-5 py-4">
                      <StatusPill tone={STATUS_TONE[learner.status]}>{t.status[learner.status]}</StatusPill>
                      {learner.ends_soon && <div className="mt-1 text-xs text-status-warn-ink">{fill(t.endsSoon, { date: formatDate(learner.access_end_date) })}</div>}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        className="text-brand-red"
                        aria-label={`${t.extend} ${learner.full_name}`}
                        onClick={() => {
                          setNewDate(learner.access_end_date);
                          setExtending(learner);
                        }}
                      >
                        {t.extend}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </TableCard>
      )}

      {extending && (
        <ConfirmDialog
          title={fill(t.extendTitle, { name: extending.full_name })}
          body={fill(t.extendBody, { date: newDate ? formatDate(newDate) : '—' })}
          confirmDisabled={!newDate}
          onCancel={() => setExtending(null)}
          onConfirm={async () => {
            await api.setAccessEndDate(extending.enrollment_id, newDate);
            await refresh();
            setExtending(null);
            setToast(t.toastExtended);
          }}
        >
          <label htmlFor="extend-end-date" className="mb-1 block text-xs font-medium text-admin-ink-secondary">
            {t.extendField}
          </label>
          <input id="extend-end-date" type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className={inputClass} />
        </ConfirmDialog>
      )}
      {adding && (
        <LearnerFormDialog
          defaultCohortId={cohortId}
          onClose={() => setAdding(false)}
          onCreated={(account) => {
            setAdding(false);
            setCreated(account);
            void refresh();
          }}
        />
      )}
      {created && <OneTimePasswordDialog account={created} onClose={() => setCreated(null)} />}
      {toast && (
        <div role="status" className="fixed right-6 top-6 z-50 rounded-sm bg-admin-ink px-4 py-3 text-white">
          {toast}
        </div>
      )}
    </div>
  );
}
