import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { track, type ReviewWordRow } from '@shuoba/shared';
import { useApi, useAuth } from '../auth/AuthProvider.tsx';
import type { LearnerApi } from '../lib/api.ts';
import { buildRound, dedupeWords } from '../lib/review.ts';
import { fill, vi } from '../i18n/vi.ts';
import { getLastCourseId } from '../platform/storage.ts';
import { primaryButtonClass } from '../components/ui.tsx';
import { pickCourse } from './CoursePage.tsx';

const secondaryButtonClass =
  'inline-flex h-[52px] w-full items-center justify-center rounded-md border-2 border-brand-red bg-surface px-5 text-[17px] font-bold text-brand-red';

function SpeakerIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" aria-label={vi.review.close} onClick={onClick} className="-ml-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
  );
}

/** S12 word review: flip cards from the open lessons of the current course (E03-REQ-48..59). Nothing is saved (E03-REQ-57). */
export function ReviewPage() {
  const api = useApi();
  const { account } = useAuth();
  const navigate = useNavigate();
  const accountId = account?.id ?? '';
  const courses = useQuery({ queryKey: ['my-courses'], queryFn: () => api.getMyCourses() });
  const course = courses.data ? pickCourse(courses.data, getLastCourseId(accountId)) : undefined;
  const usable = !!course && !course.is_expired;
  // The words load once per visit; the screen builds its rounds from this one copy (AD-40).
  const words = useQuery({
    queryKey: ['review-words', course?.course_id],
    queryFn: () => api.getReviewWords(course!.course_id),
    enabled: usable,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
  const back = () => void navigate('/');

  if (courses.isPending || (usable && words.isPending)) {
    return (
      <main className="px-4 pt-6" aria-label={vi.common.loading}>
        <div role="status" aria-label={vi.common.loading} className="space-y-3">
          <div className="h-8 animate-pulse rounded-md bg-surface-muted" />
          <div className="h-64 animate-pulse rounded-lg bg-surface-muted" />
        </div>
      </main>
    );
  }
  if (courses.isError || words.isError) {
    return (
      <main className="px-4 pt-6">
        <div role="alert" className="rounded-md bg-error-tint p-4 text-error-ink">
          <p>{vi.review.loadFailed}</p>
          <button
            type="button"
            onClick={() => {
              void courses.refetch();
              void words.refetch();
            }}
            className="mt-2 min-h-11 font-semibold underline"
          >
            {vi.common.retry}
          </button>
        </div>
      </main>
    );
  }
  const list = dedupeWords(words.data ?? []);
  if (!course || list.length === 0) {
    return (
      <main className="px-4 pt-6">
        <h1 className="text-[20px] font-bold leading-7">{vi.review.title}</h1>
        <p className="mt-4 rounded-md bg-surface-muted p-4">{!course || course.is_expired ? vi.review.noCourse : vi.review.empty}</p>
        <button type="button" onClick={back} className={`${primaryButtonClass} mt-4`}>
          {vi.review.toCourse}
        </button>
      </main>
    );
  }
  return <ReviewSession words={list} courseId={course.course_id} accountId={accountId} getFileUrl={api.getFileUrl} onClose={back} />;
}

function ReviewSession({
  words,
  courseId,
  accountId,
  getFileUrl,
  onClose,
}: {
  words: ReviewWordRow[];
  courseId: string;
  accountId: string;
  getFileUrl: LearnerApi['getFileUrl'];
  onClose: () => void;
}) {
  // E03-REQ-49, AD-40: the words shown in this visit, so the next round starts with others.
  const seen = useRef(new Set<string>());
  const [round, setRound] = useState(() => buildRound(words, seen.current));
  const [queue, setQueue] = useState<ReviewWordRow[]>(round);
  const [flipped, setFlipped] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const finished = queue.length === 0;
  const current = queue[0];

  function stopAudio() {
    audio.current?.pause();
    audio.current = null;
    setPlaying(false);
    setAudioFailed(false);
  }
  useEffect(() => () => audio.current?.pause(), []);

  // E03-REQ-59: one event when the end of a round appears.
  useEffect(() => {
    if (finished && accountId) track('review_round_finished', { account_id: accountId, course_id: courseId });
  }, [finished, accountId, courseId]);

  async function play(word: ReviewWordRow) {
    if (word.audio_status !== 'ready' || !word.audio_path) return;
    audio.current?.pause();
    setAudioFailed(false);
    setPlaying(true);
    try {
      const element = new Audio(await getFileUrl('lesson-audio', word.audio_path));
      audio.current = element;
      element.onended = () => setPlaying(false);
      element.onerror = () => {
        setPlaying(false);
        setAudioFailed(true);
      };
      await element.play();
    } catch {
      setPlaying(false);
      setAudioFailed(true);
    }
  }

  function answer(remembered: boolean) {
    if (!current) return;
    stopAudio();
    setFlipped(false);
    // E03-REQ-53, E03-REQ-54: a remembered word leaves the round; the others come back at the end.
    setQueue((q) => (remembered ? q.slice(1) : [...q.slice(1), q[0]!]));
  }

  function again() {
    stopAudio();
    setFlipped(false);
    const next = buildRound(words, seen.current);
    setRound(next);
    setQueue(next);
  }

  const remembered = round.length - new Set(queue.map((w) => w.id)).size;
  const percent = round.length === 0 ? 0 : Math.round((remembered / round.length) * 100);
  const status = useMemo(() => {
    if (!current) return undefined;
    if (current.audio_status === 'pending') return vi.review.audioPending;
    if (current.audio_status === 'failed') return vi.review.audioMissing;
    return undefined;
  }, [current]);

  return (
    <main className="flex min-h-full flex-col px-4 pb-6 pt-2">
      <div className="flex items-center gap-3 border-b border-divider pb-2">
        <CloseButton onClick={onClose} />
        <div
          className="h-3 flex-1 overflow-hidden rounded-full bg-divider"
          role="progressbar"
          aria-label={vi.review.progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div className="h-full rounded-full bg-brand-red" style={{ width: `${percent}%` }} />
        </div>
      </div>

      {finished ? (
        <section className="mt-8 flex flex-1 flex-col" aria-live="polite">
          <div className="rounded-lg bg-tint-yellow p-6 text-center">
            <h1 className="text-[22px] font-bold leading-8">{vi.review.roundDone}</h1>
            <p className="mt-2 text-ink-secondary">{fill(vi.review.roundSummary, { n: String(round.length) })}</p>
          </div>
          <div className="mt-6 space-y-3">
            <button type="button" onClick={again} className={primaryButtonClass}>
              {vi.review.again}
            </button>
            <button type="button" onClick={onClose} className={secondaryButtonClass}>
              {vi.review.toCourse}
            </button>
          </div>
        </section>
      ) : (
        current && (
          <section className="flex flex-1 flex-col" aria-label={vi.review.title}>
            <p className="mb-3 mt-4 text-[15px] text-ink-secondary">{fill(vi.review.left, { n: String(new Set(queue.map((w) => w.id)).size) })}</p>
            <div
              className={`flex min-h-[320px] flex-1 flex-col rounded-lg border-2 bg-surface-muted ${playing ? 'border-brand-red bg-tint-yellow' : 'border-transparent'}`}
              data-testid="flash-card"
            >
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                aria-label={flipped ? vi.review.flipBack : vi.review.flip}
                className="flex flex-1 flex-col items-center justify-center gap-2 px-5 py-8 text-center"
              >
                <span lang="zh-Hans" className={`font-bold ${flipped ? 'text-[38px] leading-[48px]' : 'text-[56px] leading-[68px]'}`}>
                  {current.hanzi}
                </span>
                {flipped ? (
                  <>
                    <span className="text-[20px] font-semibold leading-7 text-brand-red">{current.pinyin}</span>
                    <span className="text-[17px] leading-6 text-ink-secondary">{current.meaning}</span>
                  </>
                ) : (
                  <span className="mt-2 text-[15px] text-ink-secondary">{vi.review.flipHint}</span>
                )}
              </button>
              {flipped && (
                <div className="flex flex-col items-center gap-1 pb-5">
                  <button
                    type="button"
                    aria-label={fill(vi.review.playWord, { word: current.hanzi })}
                    disabled={current.audio_status !== 'ready'}
                    onClick={() => void play(current)}
                    className={`inline-flex h-14 w-14 items-center justify-center rounded-full disabled:opacity-45 ${playing ? 'bg-brand-red text-white' : 'bg-surface text-ink'}`}
                  >
                    <SpeakerIcon />
                  </button>
                  {status && <span className="text-[13px] italic text-ink-secondary">{status}</span>}
                  {audioFailed && (
                    <span role="alert" className="text-[13px] italic text-ink-secondary">
                      {vi.review.audioFailed}
                    </span>
                  )}
                </div>
              )}
            </div>
            {flipped && (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button type="button" onClick={() => answer(false)} className={secondaryButtonClass}>
                  {vi.review.notRemembered}
                </button>
                <button type="button" onClick={() => answer(true)} className={primaryButtonClass}>
                  {vi.review.remembered}
                </button>
              </div>
            )}
          </section>
        )
      )}
    </main>
  );
}
