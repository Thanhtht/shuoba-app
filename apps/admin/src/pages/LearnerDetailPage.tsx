import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { useApi } from '../auth/AuthProvider.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { inputClass, secondaryButtonClass, selectClass } from '../components/Modal.tsx';
import { OneTimePasswordDialog } from '../components/OneTimePasswordDialog.tsx';
import { PageHeader, StatusPill, TableCard } from '../components/page.tsx';
import { fill, formatDate, formatDateTime, formatPhone, vi } from '../i18n/vi.ts';
import type { LearnerEnrollment, ResetResult } from '../lib/api.ts';
import { todayInVietnam } from '../lib/dates.ts';
import { errorText } from '../lib/errorText.ts';

type Dialog =
  | { kind: 'date'; enrollment: LearnerEnrollment }
  | { kind: 'remove'; enrollment: LearnerEnrollment }
  | { kind: 'name' }
  | { kind: 'reset' }
  | { kind: 'device' }
  | { kind: 'lock' }
  | { kind: 'unlock' }
  | { kind: 'anonymize' }
  | null;

/** A07 learner detail: enrollments with access end dates and the account actions (E01-REQ-27 to E01-REQ-35). */
export function LearnerDetailPage() {
  const { id = '' } = useParams();
  const api = useApi();
  const queryClient = useQueryClient();
  const detail = useQuery({ queryKey: ['learner', id], queryFn: () => api.getLearner(id) });
  const cohorts = useQuery({ queryKey: ['cohorts'], queryFn: () => api.listCohorts() });
  const courseProgress = useQuery({ queryKey: ['learner-progress', id], queryFn: () => api.getLearnerProgress(id) });
  const [dialog, setDialog] = useState<Dialog>(null);
  const [reset, setReset] = useState<ResetResult | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [pickedCohort, setPickedCohort] = useState('');
  const [enrollError, setEnrollError] = useState<string>();
  const [newDate, setNewDate] = useState('');
  const [fullName, setFullName] = useState('');
  const [deviceLimit, setDeviceLimit] = useState('1');
  const [typedUsername, setTypedUsername] = useState('');

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['learner', id] }),
      queryClient.invalidateQueries({ queryKey: ['learner-progress', id] }),
      queryClient.invalidateQueries({ queryKey: ['cohort-progress'] }),
      queryClient.invalidateQueries({ queryKey: ['learners'] }),
      queryClient.invalidateQueries({ queryKey: ['cohorts'] }),
      queryClient.invalidateQueries({ queryKey: ['audit'] }),
    ]);
  }

  /** Runs an API call, refreshes the screens, closes the dialog and shows the "saved" toast. */
  async function done(action: () => Promise<unknown>) {
    await action();
    await refresh();
    setDialog(null);
    setToast(vi.learnerDetail.toastDone);
  }

  if (detail.isPending) return <p className="mt-8 text-admin-ink-secondary">{vi.common.loading}</p>;
  if (detail.isError) {
    return (
      <div role="alert" className="mt-8 rounded-sm bg-error-tint p-4 text-error-ink">
        {errorText(detail.error) === vi.common.loadFailed ? vi.common.loadFailed : vi.learnerDetail.notFound}{' '}
        <Link to="/learners" className="font-medium underline">
          {vi.learnerDetail.back}
        </Link>
      </div>
    );
  }

  const { learner, enrollments } = detail.data;
  const today = todayInVietnam();
  const anonymized = learner.status === 'anonymized';
  const enrolledCohortIds = new Set(enrollments.filter((e) => e.status === 'active').map((e) => e.cohort_id));
  const availableCohorts = (cohorts.data ?? []).filter(({ cohort }) => cohort.status === 'active' && !enrolledCohortIds.has(cohort.id));

  function stateOf(e: LearnerEnrollment): string {
    if (e.status === 'removed') return vi.learnerDetail.stateRemoved;
    return e.access_end_date < today ? vi.learnerDetail.stateExpired : vi.learnerDetail.stateActive;
  }

  async function enroll() {
    setEnrollError(undefined);
    try {
      await api.enrollLearner(learner.id, pickedCohort);
      setPickedCohort('');
      await refresh();
      setToast(vi.learnerDetail.toastDone);
    } catch (e) {
      setEnrollError(errorText(e));
    }
  }

  return (
    <div>
      <PageHeader
        title={learner.full_name}
        back={
          <Link to="/learners" className="text-sm text-brand-red">
            {vi.learnerDetail.back}
          </Link>
        }
      />

      <section className="mb-8 rounded-xs bg-surface p-6 shadow-[0_1px_4px_rgba(25,42,62,0.08)]">
        <h2 className="mb-4 text-lg font-semibold">{vi.learnerDetail.info}</h2>
        <dl className="grid grid-cols-[260px_1fr] gap-y-3">
          <dt className="text-admin-ink-secondary">{vi.learnerDetail.username}</dt>
          <dd className="font-medium">{learner.username}</dd>
          <dt className="text-admin-ink-secondary">{vi.learnerDetail.phone}</dt>
          <dd className="font-medium">{formatPhone(learner.phone)}</dd>
          <dt className="text-admin-ink-secondary">{vi.learnerDetail.status}</dt>
          <dd>
            <StatusPill tone={learner.status === 'active' ? 'ok' : learner.status === 'locked' ? 'warn' : 'muted'}>
              {vi.learners.status[learner.status]}
            </StatusPill>
          </dd>
          <dt className="text-admin-ink-secondary">{vi.learnerDetail.deviceLimit}</dt>
          <dd className="font-medium">{learner.device_limit}</dd>
        </dl>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold">{vi.learnerDetail.enrollments}</h2>
        {enrollments.length === 0 ? (
          <p className="rounded-sm bg-surface p-6">{vi.learnerDetail.noEnrollments}</p>
        ) : (
          <TableCard>
            <table className="w-full text-left">
              <thead>
                <tr className="text-[13px] font-normal text-admin-ink-table-head">
                  <th className="px-5 py-4 font-normal">{vi.learnerDetail.columns.course}</th>
                  <th className="px-5 py-4 font-normal">{vi.learnerDetail.columns.cohort}</th>
                  <th className="px-5 py-4 font-normal">{vi.learnerDetail.columns.endDate}</th>
                  <th className="px-5 py-4 font-normal">{vi.learnerDetail.columns.state}</th>
                  <th className="px-5 py-4" />
                </tr>
              </thead>
              <tbody className="text-admin-ink-table">
                {enrollments.map((e) => (
                  <tr key={e.id} className="border-t border-admin-divider">
                    <td className="px-5 py-4 font-medium text-admin-ink">{e.course_name}</td>
                    <td className="px-5 py-4">{e.cohort_name}</td>
                    <td className="px-5 py-4">{formatDate(e.access_end_date)}</td>
                    <td className="px-5 py-4">{stateOf(e)}</td>
                    <td className="px-5 py-4 text-right">
                      {e.status === 'active' && !anonymized && (
                        <span className="flex justify-end gap-4">
                          <button
                            type="button"
                            className="text-brand-red"
                            onClick={() => {
                              setNewDate(e.access_end_date);
                              setDialog({ kind: 'date', enrollment: e });
                            }}
                          >
                            {vi.learnerDetail.changeDate}
                          </button>
                          <button type="button" className="text-brand-red" onClick={() => setDialog({ kind: 'remove', enrollment: e })}>
                            {vi.learnerDetail.remove}
                          </button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        )}

        {!anonymized && (
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="enroll-cohort" className="mb-1 block text-xs font-medium text-admin-ink-secondary">
                {vi.learnerDetail.addToCohort}
              </label>
              <select
                id="enroll-cohort"
                value={pickedCohort}
                onChange={(e) => setPickedCohort(e.target.value)}
                className={`${selectClass} min-w-[260px]`}
              >
                <option value="">{vi.learnerDetail.pickCohort}</option>
                {availableCohorts.map(({ cohort, course_name }) => (
                  <option key={cohort.id} value={cohort.id}>
                    {cohort.name} · {course_name}
                  </option>
                ))}
              </select>
            </div>
            <button type="button" className={secondaryButtonClass} disabled={!pickedCohort} onClick={() => void enroll()}>
              {vi.learnerDetail.add}
            </button>
            {enrollError && (
              <p role="alert" className="text-error-ink">
                {enrollError}
              </p>
            )}
          </div>
        )}
      </section>

      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold">{vi.learnerProgress.title}</h2>
        {courseProgress.isPending && <p className="text-admin-ink-secondary">{vi.common.loading}</p>}
        {courseProgress.isError && (
          <p role="alert" className="rounded-sm bg-error-tint p-4 text-error-ink">
            {vi.learnerProgress.loadFailed}{' '}
            <button type="button" className="font-medium underline" onClick={() => void courseProgress.refetch()}>
              {vi.common.retry}
            </button>
          </p>
        )}
        {courseProgress.isSuccess && courseProgress.data.length === 0 && <p className="rounded-sm bg-surface p-6">{vi.learnerProgress.empty}</p>}
        {courseProgress.isSuccess &&
          courseProgress.data.map((course) => (
            <div key={course.enrollment_id} className="mb-6">
              <h3 className="mb-2 font-medium">{fill(vi.learnerProgress.course, { course: course.course_name, cohort: course.cohort_name ?? '' })}</h3>
              {course.lessons.length === 0 ? (
                <p className="rounded-sm bg-surface p-6">{vi.learnerProgress.noLessons}</p>
              ) : (
                <TableCard>
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-[13px] font-normal text-admin-ink-table-head">
                        <th className="px-5 py-4 font-normal">{vi.learnerProgress.columns.lesson}</th>
                        <th className="px-5 py-4 font-normal">{vi.learnerProgress.columns.state}</th>
                        <th className="px-5 py-4 font-normal">{vi.learnerProgress.columns.doneAt}</th>
                        <th className="px-5 py-4 font-normal">{vi.learnerProgress.columns.best}</th>
                        <th className="px-5 py-4 font-normal">{vi.learnerProgress.columns.attempts}</th>
                      </tr>
                    </thead>
                    <tbody className="text-admin-ink-table">
                      {course.lessons.map((lesson) => (
                        <tr key={lesson.lesson_id} className="border-t border-admin-divider">
                          <td className="px-5 py-4 font-medium text-admin-ink">
                            {lesson.lesson_number}. {lesson.name}
                          </td>
                          <td className="px-5 py-4">
                            <StatusPill tone={lesson.completed_at ? 'ok' : 'muted'}>{lesson.completed_at ? vi.learnerProgress.done : vi.learnerProgress.notDone}</StatusPill>
                          </td>
                          <td className="px-5 py-4">{lesson.completed_at ? formatDateTime(lesson.completed_at).slice(0, 10) : vi.learnerProgress.none}</td>
                          <td className="px-5 py-4">{lesson.best_score_percent === null ? vi.learnerProgress.none : `${lesson.best_score_percent}%`}</td>
                          <td className="px-5 py-4">{lesson.attempt_count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableCard>
              )}
            </div>
          ))}
      </section>

      {!anonymized && (
        <section>
          <h2 className="mb-3 text-lg font-semibold">{vi.learnerDetail.actions}</h2>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => {
                setFullName(learner.full_name);
                setDialog({ kind: 'name' });
              }}
            >
              {vi.learnerDetail.editName}
            </button>
            <button type="button" className={secondaryButtonClass} onClick={() => setDialog({ kind: 'reset' })}>
              {vi.learnerDetail.resetPassword}
            </button>
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => {
                setDeviceLimit(String(learner.device_limit));
                setDialog({ kind: 'device' });
              }}
            >
              {vi.learnerDetail.changeDeviceLimit}
            </button>
            {learner.status === 'locked' ? (
              <button type="button" className={secondaryButtonClass} onClick={() => setDialog({ kind: 'unlock' })}>
                {vi.learnerDetail.unlock}
              </button>
            ) : (
              <button type="button" className={secondaryButtonClass} onClick={() => setDialog({ kind: 'lock' })}>
                {vi.learnerDetail.lock}
              </button>
            )}
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => {
                setTypedUsername('');
                setDialog({ kind: 'anonymize' });
              }}
            >
              {vi.learnerDetail.anonymize}
            </button>
          </div>
        </section>
      )}

      {dialog?.kind === 'date' && (
        <ConfirmDialog
          title={vi.confirm.dateTitle}
          body={fill(vi.confirm.dateBody, { date: newDate ? formatDate(newDate) : '—' })}
          confirmDisabled={!newDate}
          onCancel={() => setDialog(null)}
          onConfirm={() => done(() => api.setAccessEndDate(dialog.enrollment.id, newDate))}
        >
          <label htmlFor="new-end-date" className="mb-1 block text-xs font-medium text-admin-ink-secondary">
            {vi.learnerDetail.newEndDate}
          </label>
          <input id="new-end-date" type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} className={inputClass} />
        </ConfirmDialog>
      )}
      {dialog?.kind === 'remove' && (
        <ConfirmDialog
          title={vi.confirm.removeTitle}
          body={fill(vi.confirm.removeBody, { course: dialog.enrollment.course_name })}
          onCancel={() => setDialog(null)}
          onConfirm={() => done(() => api.removeEnrollment(dialog.enrollment.id))}
        />
      )}
      {dialog?.kind === 'name' && (
        <ConfirmDialog
          title={vi.confirm.nameTitle}
          body={vi.confirm.nameBody}
          confirmDisabled={!fullName.trim()}
          onCancel={() => setDialog(null)}
          onConfirm={() => done(() => api.setFullName(learner.id, fullName))}
        >
          <label htmlFor="full-name" className="mb-1 block text-xs font-medium text-admin-ink-secondary">
            {vi.confirm.nameField}
          </label>
          <input
            id="full-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="off"
            aria-invalid={!fullName.trim() ? true : undefined}
            aria-describedby={!fullName.trim() ? 'full-name-error' : undefined}
            className={inputClass}
          />
          {!fullName.trim() && (
            <p id="full-name-error" role="alert" className="mt-1 text-[13px] text-error-ink">
              {vi.confirm.nameRequired}
            </p>
          )}
        </ConfirmDialog>
      )}
      {dialog?.kind === 'reset' && (
        <ConfirmDialog
          title={vi.confirm.resetTitle}
          body={vi.confirm.resetBody}
          onCancel={() => setDialog(null)}
          onConfirm={async () => {
            const result = await api.resetPassword(learner.id);
            await refresh();
            setDialog(null);
            setReset(result);
          }}
        />
      )}
      {dialog?.kind === 'device' && (
        <ConfirmDialog
          title={vi.confirm.deviceTitle}
          body={
            Number.isInteger(Number(deviceLimit)) && Number(deviceLimit) >= 1
              ? fill(vi.confirm.deviceBody, { count: deviceLimit })
              : vi.confirm.deviceInvalid
          }
          confirmDisabled={!(Number.isInteger(Number(deviceLimit)) && Number(deviceLimit) >= 1)}
          onCancel={() => setDialog(null)}
          onConfirm={() => done(() => api.setDeviceLimit(learner.id, Number(deviceLimit)))}
        >
          <label htmlFor="device-limit" className="mb-1 block text-xs font-medium text-admin-ink-secondary">
            {vi.learnerDetail.deviceLimit}
          </label>
          <input
            id="device-limit"
            type="number"
            min={1}
            value={deviceLimit}
            onChange={(e) => setDeviceLimit(e.target.value)}
            className={inputClass}
          />
        </ConfirmDialog>
      )}
      {dialog?.kind === 'lock' && (
        <ConfirmDialog
          title={vi.confirm.lockTitle}
          body={vi.confirm.lockBody}
          onCancel={() => setDialog(null)}
          onConfirm={() => done(() => api.setAccountStatus(learner.id, 'locked'))}
        />
      )}
      {dialog?.kind === 'unlock' && (
        <ConfirmDialog
          title={vi.confirm.unlockTitle}
          body={vi.confirm.unlockBody}
          onCancel={() => setDialog(null)}
          onConfirm={() => done(() => api.setAccountStatus(learner.id, 'active'))}
        />
      )}
      {dialog?.kind === 'anonymize' && (
        <ConfirmDialog
          title={vi.confirm.anonymizeTitle}
          body={fill(vi.confirm.anonymizeBody, { username: learner.username })}
          confirmDisabled={typedUsername.trim().toLowerCase() !== learner.username.toLowerCase()}
          onCancel={() => setDialog(null)}
          onConfirm={() => done(() => api.anonymizeAccount(learner.id, typedUsername))}
        >
          <label htmlFor="confirm-username" className="mb-1 block text-xs font-medium text-admin-ink-secondary">
            {vi.confirm.anonymizeField}
          </label>
          <input
            id="confirm-username"
            value={typedUsername}
            onChange={(e) => setTypedUsername(e.target.value)}
            autoComplete="off"
            className={inputClass}
          />
        </ConfirmDialog>
      )}
      {reset && (
        <OneTimePasswordDialog
          account={reset}
          title={vi.resetDialog.title}
          intro={vi.resetDialog.intro}
          onClose={() => setReset(null)}
        />
      )}
      {toast && (
        <div role="status" className="fixed right-6 top-6 z-50 rounded-sm bg-admin-ink px-4 py-3 text-white">
          {toast}
        </div>
      )}
    </div>
  );
}

