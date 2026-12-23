import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router';
import { useApi } from '../auth/AuthProvider.tsx';
import { ConfirmDialog } from '../components/ConfirmDialog.tsx';
import { LessonPreviewDialog } from '../components/LessonPreviewDialog.tsx';
import { primaryButtonClass, secondaryButtonClass } from '../components/Modal.tsx';
import { NotesEditor } from '../components/NotesEditor.tsx';
import { VideosPanel } from '../components/VideosPanel.tsx';
import { VocabularyPanel } from '../components/VocabularyPanel.tsx';
import { QuestionsPanel, ALL_CORRECT_BELOW } from '../components/QuestionsPanel.tsx';
import { PageHeader, StatusPill } from '../components/page.tsx';
import { useToast } from '../components/Toast.tsx';
import { fill, vi } from '../i18n/vi.ts';

type Dialog = 'preview' | 'publish' | 'hide' | 'show' | null;
const TONE = { draft: 'info', published: 'ok', hidden: 'muted' } as const;

/** A03 lesson detail. Tabs: Video, Từ vựng, Câu hỏi and Ghi chú. */
export function LessonDetailPage() {
  const { courseId = '', lessonId = '' } = useParams();
  const api = useApi();
  const queryClient = useQueryClient();
  const lesson = useQuery({ queryKey: ['lesson', lessonId], queryFn: () => api.getLessonContent(lessonId) });
  const courses = useQuery({ queryKey: ['courses'], queryFn: () => api.listCourses() });
  const lessons = useQuery({ queryKey: ['lessons', courseId], queryFn: () => api.listLessons(courseId) });
  const [dialog, setDialog] = useState<Dialog>(null);
  const [tab, setTab] = useState<'video' | 'vocabulary' | 'questions' | 'notes'>('video');
  const { show, toast } = useToast();

  const course = courses.data?.find((c) => c.id === courseId);
  const backLink = (
    <Link to={`/courses/${courseId}`} className="text-sm text-brand-red">
      {course ? fill(vi.lessonDetail.back, { course: course.name }) : vi.lessonDetail.backFallback}
    </Link>
  );

  if (lesson.isPending) return <p className="pt-8 text-admin-ink-secondary">{vi.common.loading}</p>;
  if (lesson.isError) {
    return (
      <div>
        <PageHeader title={vi.lessonDetail.notFound} back={backLink} />
        <div role="alert" className="rounded-sm bg-error-tint p-4 text-error-ink">
          {vi.common.loadFailed}{' '}
          <button type="button" className="font-medium underline" onClick={() => void lesson.refetch()}>
            {vi.common.retry}
          </button>
        </div>
      </div>
    );
  }

  const { lesson: info, notes, videos, vocabulary, questions } = lesson.data;
  const wordsWithoutAudio = vocabulary.filter((w) => w.audio_status !== 'ready').length;
  const index = lessons.data?.findIndex((l) => l.id === lessonId) ?? -1;
  const lessonNumber = index >= 0 ? index + 1 : undefined;
  const note = info.status === 'published' ? vi.lessonDetail.publishedNote : info.status === 'hidden' ? vi.lessonDetail.hiddenNote : vi.lessonDetail.draftNote;

  // E02-REQ-57, 58: the dialog says what the quiz means for learners before the lesson goes live.
  const publishBody =
    vi.courseDetail.publishBody +
    (wordsWithoutAudio > 0 ? fill(vi.lessonDetail.publishNoAudio, { n: String(wordsWithoutAudio) }) : '') +
    (questions.length === 0
      ? vi.lessonDetail.publishNoQuiz
      : questions.length < ALL_CORRECT_BELOW
        ? fill(vi.lessonDetail.publishFewQuestions, { n: String(questions.length) })
        : '');

  async function changeStatus(status: 'published' | 'hidden', toastText: string) {
    await api.setLessonStatus(lessonId, status);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['lesson', lessonId] }),
      queryClient.invalidateQueries({ queryKey: ['lessons', courseId] }),
      queryClient.invalidateQueries({ queryKey: ['audit'] }),
    ]);
    setDialog(null);
    show(toastText);
  }

  return (
    <div>
      <PageHeader
        title={info.name}
        subtitle={note}
        back={backLink}
        actions={
          <>
            <span className="self-center">
              <StatusPill tone={TONE[info.status]}>{vi.courseDetail.status[info.status]}</StatusPill>
            </span>
            <button type="button" className={secondaryButtonClass} onClick={() => setDialog('preview')}>
              {vi.lessonDetail.preview}
            </button>
            {info.status === 'draft' && (
              <button type="button" className={primaryButtonClass} onClick={() => setDialog('publish')}>
                {vi.courseDetail.publish}
              </button>
            )}
            {info.status === 'published' && (
              <button type="button" className={secondaryButtonClass} onClick={() => setDialog('hide')}>
                {vi.courseDetail.hide}
              </button>
            )}
            {info.status === 'hidden' && (
              <button type="button" className={secondaryButtonClass} onClick={() => setDialog('show')}>
                {vi.courseDetail.show}
              </button>
            )}
          </>
        }
      />

      <div role="tablist" className="mb-6 flex gap-6 border-b border-admin-divider">
        {(['video', 'vocabulary', 'questions', 'notes'] as const).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`-mb-px border-b-2 pb-3 ${tab === id ? 'border-brand-red font-medium text-brand-red' : 'border-transparent text-admin-ink-secondary'}`}
          >
            {vi.lessonDetail.tabs[id]}
          </button>
        ))}
      </div>

      {tab === 'video' && <VideosPanel key={lessonId} lessonId={lessonId} courseId={courseId} videos={videos} onToast={show} />}

      {tab === 'vocabulary' && <VocabularyPanel key={lessonId} lessonId={lessonId} courseId={courseId} words={vocabulary} onToast={show} />}

      {tab === 'questions' && (
        <QuestionsPanel key={lessonId} lessonId={lessonId} courseId={courseId} lessonStatus={info.status} questions={questions} onToast={show} />
      )}

      {tab === 'notes' && (
        <section aria-label={vi.notes.title}>
          <h2 className="mb-1 text-lg font-semibold">{vi.notes.title}</h2>
          <p className="mb-4 text-admin-ink-secondary">{vi.notes.hint}</p>
          <NotesEditor
            key={lessonId}
            lessonId={lessonId}
            notes={notes}
            onSaved={() => {
              show(vi.notes.saved);
              void queryClient.invalidateQueries({ queryKey: ['lessons', courseId] });
            }}
          />
        </section>
      )}

      {dialog === 'preview' && (
        <LessonPreviewDialog lessonId={lessonId} {...(lessonNumber !== undefined ? { lessonNumber } : {})} onClose={() => setDialog(null)} />
      )}
      {dialog === 'publish' && (
        <ConfirmDialog
          title={fill(vi.courseDetail.publishTitle, { name: info.name })}
          body={publishBody}
          confirmLabel={vi.courseDetail.publishConfirm}
          onCancel={() => setDialog(null)}
          onConfirm={() => changeStatus('published', vi.courseDetail.toastPublished)}
        />
      )}
      {dialog === 'hide' && (
        <ConfirmDialog
          title={fill(vi.courseDetail.hideTitle, { name: info.name })}
          body={vi.courseDetail.hideBody}
          confirmLabel={vi.courseDetail.hideConfirm}
          onCancel={() => setDialog(null)}
          onConfirm={() => changeStatus('hidden', vi.courseDetail.toastHidden)}
        />
      )}
      {dialog === 'show' && (
        <ConfirmDialog
          title={fill(vi.courseDetail.showTitle, { name: info.name })}
          body={vi.courseDetail.showBody}
          confirmLabel={vi.courseDetail.showConfirm}
          onCancel={() => setDialog(null)}
          onConfirm={() => changeStatus('published', vi.courseDetail.toastShown)}
        />
      )}
      {toast}
    </div>
  );
}
