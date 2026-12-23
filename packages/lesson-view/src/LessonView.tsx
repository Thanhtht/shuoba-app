import { useState } from 'react';
import { NotesView, type GetFileUrl } from './NotesView.tsx';
import { QuestionsView } from './QuestionsView.tsx';
import { VideoView } from './VideoView.tsx';
import { VocabularyView } from './VocabularyView.tsx';
import { notesHaveContent } from './notes.ts';
import type { LessonContent } from './types.ts';
import { lessonViewText } from './vi.ts';

export interface LessonViewProps {
  content: LessonContent;
  getFileUrl: GetFileUrl;
  /** "Bài {n}" above the title; the number of the lesson in its course. */
  lessonNumber?: number;
}

interface Step {
  id: 'lecture' | 'situation' | 'vocabulary' | 'questions' | 'notes';
  label: string;
}

/**
 * The one lesson screen (AD-26). The admin website shows it in a phone frame; the learner app reuses it. It draws and
 * plays only: it never reads or writes the database. A step with no content has no chip (EXPERIENCE.md, Empty state).
 */
export function LessonView({ content, getFileUrl, lessonNumber }: LessonViewProps) {
  const steps: Step[] = [];
  const lectures = content.videos.filter((v) => v.kind === 'lecture');
  const situations = content.videos.filter((v) => v.kind === 'situation');
  if (lectures.length > 0) steps.push({ id: 'lecture', label: lessonViewText.steps.lecture });
  if (situations.length > 0) steps.push({ id: 'situation', label: lessonViewText.steps.situation });
  if (content.vocabulary.length > 0) steps.push({ id: 'vocabulary', label: lessonViewText.steps.vocabulary });
  if (content.questions.length > 0) steps.push({ id: 'questions', label: lessonViewText.steps.questions });
  if (content.notes && notesHaveContent(content.notes.content)) steps.push({ id: 'notes', label: lessonViewText.steps.notes });
  const [active, setActive] = useState<Step['id'] | undefined>(undefined);
  const current = steps.find((s) => s.id === active) ?? steps[0];

  return (
    <div className="lesson-view">
      <header className="lv-header">
        {lessonNumber !== undefined && <p className="lv-eyebrow">{lessonViewText.lesson.replace('{n}', String(lessonNumber))}</p>}
        <h2 className="lv-title">{content.lesson.name}</h2>
        {steps.length > 0 && (
          <div className="lv-chips" role="tablist" aria-label={lessonViewText.stepsLabel}>
            {steps.map((step) => (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={step.id === current?.id}
                className={`lv-chip${step.id === current?.id ? ' lv-chip-active' : ''}`}
                onClick={() => setActive(step.id)}
              >
                {step.label}
              </button>
            ))}
          </div>
        )}
      </header>
      <div className="lv-body">
        {!current && <p className="lv-empty">{lessonViewText.empty}</p>}
        {current?.id === 'lecture' && <VideoView key="lecture" videos={lectures} getFileUrl={getFileUrl} />}
        {current?.id === 'situation' && <VideoView key="situation" videos={situations} getFileUrl={getFileUrl} />}
        {current?.id === 'vocabulary' && <VocabularyView key="vocabulary" words={content.vocabulary} getFileUrl={getFileUrl} />}
        {current?.id === 'questions' && <QuestionsView key="questions" questions={content.questions} />}
        {current?.id === 'notes' && content.notes && <NotesView doc={content.notes.content} getFileUrl={getFileUrl} />}
      </div>
    </div>
  );
}
