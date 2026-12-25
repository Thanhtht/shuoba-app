import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router';
import { LessonView, type LessonLearner, type StepId } from '@shuoba/lesson-view';
import { track } from '@shuoba/shared';
import { useApi, useAuth } from '../auth/AuthProvider.tsx';
import { ApiError } from '../lib/api.ts';
import { errorMessages, vi } from '../i18n/vi.ts';
import { playerFullscreen } from '../platform/fullscreen.ts';
import { getFinishedSteps, getVideoPosition, setFinishedSteps, setVideoPosition } from '../platform/storage.ts';

/** The lesson screen of a learner (S05–S09 merged): the shared lesson view plus completion (E03-REQ-18..28). */
export function LessonPage() {
  const { lessonId = '' } = useParams();
  const api = useApi();
  const { account, reportSessionEnded } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const accountId = account?.id ?? '';
  const content = useQuery({ queryKey: ['lesson', lessonId], queryFn: () => api.getLessonContent(lessonId), staleTime: 0, gcTime: 0 });
  const courseId = content.data?.lesson.course_id;
  const lessons = useQuery({
    queryKey: ['course-lessons', courseId],
    queryFn: () => api.getCourseLessons(courseId!),
    enabled: !!courseId,
  });
  const [finished, setFinished] = useState<string[]>(() => getFinishedSteps(accountId, lessonId));

  // E03-REQ-33: one event when the lesson content appears.
  const trackedLesson = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!content.isSuccess || !accountId || trackedLesson.current === lessonId) return;
    trackedLesson.current = lessonId;
    track('lesson_opened', { account_id: accountId, lesson_id: lessonId });
  }, [content.isSuccess, accountId, lessonId]);

  const row = lessons.data?.find((r) => r.lesson_id === lessonId);
  const following = row ? lessons.data?.find((r) => r.lesson_number === row.lesson_number + 1) : undefined;

  const learner: LessonLearner | undefined = useMemo(() => {
    if (!content.isSuccess || !row) return undefined;
    return {
      completed: row.state === 'done',
      hasNextLesson: !!following && following.state !== 'locked',
      finishedSteps: finished,
      onStepFinished(step: StepId) {
        setFinished((current) => {
          if (current.includes(step)) return current;
          const updated = [...current, step];
          setFinishedSteps(accountId, lessonId, updated);
          return updated;
        });
      },
      async onMarkDone() {
        try {
          await api.markLessonDone(lessonId);
        } catch (e) {
          const code = e instanceof ApiError ? e.code : 'INTERNAL_ERROR';
          if (code === 'SESSION_ENDED' || code === 'ACCOUNT_LOCKED') {
            reportSessionEnded(code === 'ACCOUNT_LOCKED' ? 'locked' : 'ended');
            return { ok: false as const, message: errorMessages[code] };
          }
          if (code === 'LESSON_LOCKED') {
            // A teacher added a lesson before this one: show the new order on the course page.
            await queryClient.invalidateQueries({ queryKey: ['course-lessons'] });
            void navigate('/', { replace: true, state: { notice: vi.courses.orderChanged } });
            return { ok: false as const, message: errorMessages.LESSON_LOCKED };
          }
          return { ok: false as const, message: errorMessages[code] };
        }
        // E03-REQ-33: the server confirmed the completion. Progress and the path follow it at once.
        track('lesson_completed', { account_id: accountId, lesson_id: lessonId });
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['my-courses'] }),
          queryClient.refetchQueries({ queryKey: ['course-lessons', courseId] }),
        ]);
        return { ok: true as const };
      },
      onNextLesson() {
        if (following) void navigate(`/lesson/${following.lesson_id}`);
      },
      onClose() {
        void navigate('/');
      },
      username: account?.username ?? '',
      getPosition: (videoId: string) => getVideoPosition(accountId, videoId),
      savePosition: (videoId: string, seconds: number) => setVideoPosition(accountId, videoId, seconds),
      fullscreen: playerFullscreen,
      // E03-REQ-47: the account id is the only data about the person.
      onVideoEvent(type, videoId) {
        track(`video_${type}`, { account_id: accountId, lesson_id: lessonId, video_id: videoId });
      },
    };
  }, [content.isSuccess, row, following, finished, account?.username, accountId, lessonId, courseId, api, queryClient, navigate, reportSessionEnded]);

  if (content.isPending || (content.isSuccess && lessons.isPending)) {
    return (
      <main className="px-4 pt-6" aria-label={vi.common.loading}>
        <div role="status" aria-label={vi.common.loading} className="space-y-3">
          <div className="h-8 w-2/3 animate-pulse rounded-md bg-surface-muted" />
          <div className="h-10 animate-pulse rounded-md bg-surface-muted" />
          <div className="h-40 animate-pulse rounded-lg bg-surface-muted" />
        </div>
      </main>
    );
  }
  if (content.isError || lessons.isError || !learner) {
    const error = content.error ?? lessons.error;
    const code = error instanceof ApiError ? error.code : undefined;
    const message = code === 'LESSON_LOCKED' ? vi.lesson.locked : code === 'NOT_FOUND' ? vi.lesson.notFound : vi.lesson.loadFailed;
    const retryable = code !== 'LESSON_LOCKED' && code !== 'NOT_FOUND';
    return (
      <main className="px-4 pt-6">
        <div role="alert" className="rounded-md bg-error-tint p-4 text-error-ink">
          <p>{message}</p>
          {retryable && (
            <button
              type="button"
              onClick={() => {
                void content.refetch();
                void lessons.refetch();
              }}
              className="mt-2 min-h-11 font-semibold underline"
            >
              {vi.common.retry}
            </button>
          )}
        </div>
        <Link to="/" className="mt-4 inline-flex min-h-11 items-center font-semibold text-brand-red">
          {vi.lesson.back}
        </Link>
      </main>
    );
  }
  return <LessonView content={content.data!} getFileUrl={api.getFileUrl} lessonNumber={row!.lesson_number} learner={learner} />;
}
