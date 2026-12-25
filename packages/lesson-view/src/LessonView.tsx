import { useState } from 'react';
import { NotesView, type GetFileUrl } from './NotesView.tsx';
import { QuestionsView } from './QuestionsView.tsx';
import { QuizView, type LessonQuizLearner } from './QuizView.tsx';
import { VideoView } from './VideoView.tsx';
import type { PlayerFullscreen } from './fullscreen.ts';
import type { VideoEventType } from './VideoPlayer.tsx';
import { VocabularyView } from './VocabularyView.tsx';
import { notesHaveContent } from './notes.ts';
import type { LessonContent } from './types.ts';
import { lessonViewText } from './vi.ts';

export type StepId = 'video' | 'vocabulary' | 'notes' | 'questions';

/** What the learner app hands over to turn the teacher's preview into the learner's lesson screen (AD-40). */
export interface LessonLearner {
  /** The learner already completed this lesson (BR-11). */
  completed: boolean;
  /** A following lesson is open, so "Bài tiếp theo" is offered after completion (E03-REQ-21). */
  hasNextLesson: boolean;
  /** Steps ticked on this phone (E03-REQ-26); not part of course progress. */
  finishedSteps: readonly string[];
  onStepFinished(step: StepId): void;
  /** Called once the learner confirmed. `ok: false` carries the message to show; the button stays (E03-REQ-23). */
  onMarkDone(): Promise<{ ok: true } | { ok: false; message: string }>;
  onNextLesson(): void;
  onClose(): void;
  /** The learner's username: shown over every video, fixed and moving (E03-REQ-39, 40). */
  username: string;
  /** Where the learner stopped in a video on this phone; 0 when nothing is saved (E03-REQ-38). */
  getPosition(videoId: string): number;
  /** Saves the position on this phone; 0 clears it. */
  savePosition(videoId: string, seconds: number): void;
  /** Full screen of the device, so the player container (not the phone's video player) goes full screen (AD-39). */
  fullscreen: PlayerFullscreen;
  /** One analytics event per start, end and failure of a video (E03-REQ-47). */
  onVideoEvent(type: VideoEventType, videoId: string): void;
  /** The quiz of the lesson: taking it, grading and the result (epic 4). Without it the Kiểm tra step stays empty. */
  quiz?: LessonQuizLearner;
  /** The lesson that a pass opens, for the celebration card. */
  nextLesson?: { number: number; name: string };
}

export interface LessonViewProps {
  content: LessonContent;
  getFileUrl: GetFileUrl;
  /** "Bài {n}" above the title; the number of the lesson in its course. */
  lessonNumber?: number;
  /** Absent for the teacher's preview: no tick marks, no done button, no close button (AD-40). */
  learner?: LessonLearner;
}

interface Step {
  id: StepId;
  label: string;
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

/**
 * The one lesson screen (AD-26). The admin website shows it in a phone frame; the learner app reuses it. It draws and
 * plays only: it never reads or writes the database. Steps in the order Video, Từ vựng, Ghi chú, Kiểm tra; a step with
 * no content has no chip (EXPERIENCE.md, Empty state).
 */
export function LessonView({ content, getFileUrl, lessonNumber, learner }: LessonViewProps) {
  const steps: Step[] = [];
  // One video step in the order the teacher set in the CMS; the type (lecture / situation) stays as a label per part.
  const videos = [...content.videos].sort((a, b) => a.position - b.position);
  if (videos.length > 0) steps.push({ id: 'video', label: lessonViewText.steps.video });
  if (content.vocabulary.length > 0) steps.push({ id: 'vocabulary', label: lessonViewText.steps.vocabulary });
  if (content.notes && notesHaveContent(content.notes.content)) steps.push({ id: 'notes', label: lessonViewText.steps.notes });
  if (content.questions.length > 0) steps.push({ id: 'questions', label: lessonViewText.steps.questions });
  const [active, setActive] = useState<StepId | undefined>(undefined);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<string>();
  const current = steps.find((s) => s.id === active) ?? steps[0];
  const currentIndex = current ? steps.indexOf(current) : -1;
  const isLast = currentIndex === steps.length - 1;
  // E03-REQ-18, 22: a lesson with questions has no "Đã học xong"; the quiz epic completes it.
  const hasQuiz = content.questions.length > 0;
  const finished = (id: StepId) => learner?.finishedSteps.includes(id) ?? false;
  const progress = learner
    ? learner.completed
      ? 100
      : steps.length === 0
        ? 0
        : Math.round((steps.filter((s) => finished(s.id)).length / steps.length) * 100)
    : 0;

  function goOn() {
    if (!learner || !current) return;
    learner.onStepFinished(current.id);
    const next = steps[currentIndex + 1];
    if (next) setActive(next.id);
  }

  async function confirmDone() {
    if (!learner || saving) return;
    setSaving(true);
    setFailure(undefined);
    const result = await learner.onMarkDone();
    setSaving(false);
    if (result.ok) setConfirming(false);
    else setFailure(result.message);
  }

  let action: 'continue' | 'done' | 'next' | undefined;
  if (learner) {
    if (!isLast) action = 'continue';
    else if (current?.id === 'questions') action = undefined; // the quiz has its own buttons
    else if (learner.completed) action = learner.hasNextLesson ? 'next' : undefined;
    else if (!hasQuiz) action = 'done';
  }

  return (
    <div className="lesson-view">
      {learner && (
        <div className="lv-topbar">
          <button type="button" className="lv-close" aria-label={lessonViewText.closeLesson} onClick={learner.onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
          <div
            className="lv-progress"
            role="progressbar"
            aria-label={lessonViewText.lessonProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div className="lv-progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}
      <header className="lv-header">
        {lessonNumber !== undefined && <p className="lv-eyebrow">{lessonViewText.lesson.replace('{n}', String(lessonNumber))}</p>}
        <h2 className="lv-title">{content.lesson.name}</h2>
        {steps.length > 0 && (
          <div className="lv-chips" role="tablist" aria-label={lessonViewText.stepsLabel}>
            {steps.map((step) => {
              const isActive = step.id === current?.id;
              const ticked = !isActive && finished(step.id);
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`lv-chip${isActive ? ' lv-chip-active' : ''}${ticked ? ' lv-chip-done' : ''}`}
                  onClick={() => setActive(step.id)}
                >
                  {ticked && <CheckIcon />}
                  {ticked && <span className="lv-sr">{lessonViewText.stepDone}: </span>}
                  {step.label}
                </button>
              );
            })}
          </div>
        )}
      </header>
      <div className="lv-body">
        {!current && <p className="lv-empty">{lessonViewText.empty}</p>}
        {current?.id === 'video' && <VideoView key="video" videos={videos} getFileUrl={getFileUrl} learner={learner} />}
        {current?.id === 'vocabulary' && <VocabularyView key="vocabulary" words={content.vocabulary} getFileUrl={getFileUrl} />}
        {current?.id === 'notes' && content.notes && <NotesView doc={content.notes.content} getFileUrl={getFileUrl} />}
        {!learner && current?.id === 'questions' && <QuestionsView key="questions" questions={content.questions} />}
        {learner?.quiz && hasQuiz && (
          // Kept mounted while the learner looks at another step, so chosen answers stay until the lesson is left (E04-REQ-11).
          <div hidden={current?.id !== 'questions'}>
            <QuizView
              questions={content.questions}
              quiz={learner.quiz}
              completed={learner.completed}
              hasNextLesson={learner.hasNextLesson}
              nextLesson={learner.nextLesson}
              lessonNumber={lessonNumber}
              lessonName={content.lesson.name}
              onStepFinished={() => learner.onStepFinished('questions')}
              onNextLesson={learner.onNextLesson}
              onReviewLesson={() => {
                const first = steps[0];
                if (first) setActive(first.id);
              }}
              onClose={learner.onClose}
            />
          </div>
        )}
      </div>
      {learner && (action || !current) && (
        <div className="lv-action">
          {failure && !confirming && (
            <p role="alert" className="lv-action-error">
              {failure}
            </p>
          )}
          {action === 'continue' && (
            <button type="button" className="lv-primary" onClick={goOn}>
              {lessonViewText.continue}
            </button>
          )}
          {(action === 'done' || (!current && !learner.completed && !hasQuiz)) && (
            <button type="button" className="lv-primary" onClick={() => setConfirming(true)}>
              {lessonViewText.markDone}
            </button>
          )}
          {action === 'next' && (
            <button type="button" className="lv-primary" onClick={learner.onNextLesson}>
              {lessonViewText.nextLesson}
            </button>
          )}
        </div>
      )}
      {learner && confirming && (
        <div className="lv-sheet-backdrop">
          <div className="lv-sheet" role="dialog" aria-modal="true" aria-labelledby="lv-confirm-title">
            <h3 id="lv-confirm-title" className="lv-sheet-title">
              {lessonViewText.confirmTitle}
            </h3>
            <p className="lv-sheet-body">{lessonViewText.confirmBody}</p>
            {failure && (
              <p role="alert" className="lv-action-error">
                {failure}
              </p>
            )}
            <button type="button" className="lv-primary" disabled={saving} onClick={() => void confirmDone()}>
              {saving ? lessonViewText.markDoneSaving : lessonViewText.markDone}
            </button>
            <button
              type="button"
              className="lv-secondary"
              disabled={saving}
              onClick={() => {
                setConfirming(false);
                setFailure(undefined);
              }}
            >
              {lessonViewText.confirmCancel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
