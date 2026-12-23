import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { LessonWord } from '@shuoba/lesson-view';
import { useApi } from '../auth/AuthProvider.tsx';
import { fill, vi } from '../i18n/vi.ts';
import { ApiError } from '../lib/api.ts';
import { errorText } from '../lib/errorText.ts';
import { moveId } from '../lib/order.ts';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { primaryButtonClass, secondaryButtonClass } from './Modal.tsx';
import { OrderButtons } from './OrderButtons.tsx';
import { StatusPill, TableCard } from './page.tsx';
import { VoiceCheckDialog } from './VoiceCheckDialog.tsx';
import { WordAudioButton } from './WordAudioButton.tsx';
import { WordEditDialog } from './WordEditDialog.tsx';
import { WordPasteDialog } from './WordPasteDialog.tsx';

const BATCH = 20;
const MB = 1024 * 1024;

type Dialog = { kind: 'paste' | 'voice' } | { kind: 'edit' | 'delete'; word: LessonWord } | null;

/**
 * The Từ vựng tab of a lesson (A03): word list, paste, edit, order, audio (E02-REQ-38..52, 65).
 * Words are saved first and audio follows: the tab asks the server to make the audio of every pending word, 20 words
 * at a time, and carries on after a closed tab because the pending words are still there when it opens again.
 */
export function VocabularyPanel({ lessonId, courseId, words, onToast }: { lessonId: string; courseId: string; words: LessonWord[]; onToast: (text: string) => void }) {
  const api = useApi();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<Dialog>(null);
  const [problem, setProblem] = useState<string>();
  const [limitHit, setLimitHit] = useState(false);
  const [generateProblem, setGenerateProblem] = useState(false);
  const attempted = useRef(new Set<string>());
  const inFlight = useRef(false);
  /** Counts finished rounds, so words saved while one ran are picked up right after it. */
  const [round, setRound] = useState(0);
  const recordInput = useRef<HTMLInputElement>(null);
  const recordFor = useRef<LessonWord | null>(null);

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['lesson', lessonId] }),
      queryClient.invalidateQueries({ queryKey: ['lessons', courseId] }),
    ]);
  }

  /** E02-REQ-46, 48, 65: asks the server for audio, 20 words per call; stops at the monthly limit or at an error. */
  async function generate(ids: string[]) {
    for (let start = 0; start < ids.length; start += BATCH) {
      const chunk = ids.slice(start, start + BATCH);
      try {
        await api.generateWordAudio(chunk);
      } catch (error) {
        if (error instanceof ApiError && error.code === 'TTS_LIMIT_REACHED') setLimitHit(true);
        else setGenerateProblem(true);
        return;
      } finally {
        await refresh();
      }
    }
  }

  function endRound() {
    inFlight.current = false;
    setRound((n) => n + 1);
  }

  useEffect(() => {
    if (inFlight.current || limitHit || generateProblem) return;
    const todo = words.filter((w) => w.audio_status === 'pending' && !attempted.current.has(w.id)).map((w) => w.id);
    if (todo.length === 0) return;
    inFlight.current = true;
    todo.forEach((id) => attempted.current.add(id));
    void generate(todo).finally(endRound);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, limitHit, generateProblem, round]);

  function retry(ids: string[]) {
    setLimitHit(false);
    setGenerateProblem(false);
    for (const id of ids) attempted.current.add(id);
    inFlight.current = true;
    void generate(ids).finally(endRound);
  }

  async function move(index: number, delta: -1 | 1) {
    setProblem(undefined);
    try {
      await api.reorderWords(lessonId, moveId(words.map((w) => w.id), index, delta));
      await refresh();
      onToast(vi.vocab.orderSaved);
    } catch (error) {
      setProblem(errorText(error));
      await refresh();
    }
  }

  async function useRecording(word: LessonWord, file: File) {
    setProblem(undefined);
    if (!/\.(mp3|m4a)$/i.test(file.name)) {
      setProblem(vi.vocab.recordNotAllowed);
      return;
    }
    if (file.size > 2 * MB) {
      setProblem(vi.vocab.recordTooLarge);
      return;
    }
    try {
      await api.setWordRecording(lessonId, word.id, file);
      await refresh();
      onToast(vi.vocab.recordedToast);
    } catch (error) {
      setProblem(errorText(error));
    }
  }

  const missingIds = words.filter((w) => w.audio_status !== 'ready').map((w) => w.id);

  function audioCell(word: LessonWord) {
    if (word.audio_status === 'ready') {
      return (
        <span className="inline-flex items-center gap-3">
          <WordAudioButton word={word} />
          <span className="text-xs text-admin-ink-secondary">{word.audio_source === 'recorded' ? vi.vocab.sourceRecorded : vi.vocab.sourceGenerated}</span>
        </span>
      );
    }
    if (word.audio_status === 'failed') {
      return (
        <span className="inline-flex items-center gap-3">
          <StatusPill tone="warn">{vi.vocab.failed}</StatusPill>
          <button type="button" className="text-brand-red" aria-label={`${vi.vocab.retryWord} ${word.hanzi}`} onClick={() => retry([word.id])}>
            {vi.vocab.retryWord}
          </button>
        </span>
      );
    }
    return <StatusPill tone="info">{limitHit || generateProblem ? vi.vocab.waitingLimit : vi.vocab.pending}</StatusPill>;
  }

  return (
    <section aria-label={vi.vocab.title}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold">{vi.vocab.title}</h2>
        </div>
        <div className="flex items-center gap-4">
          <button type="button" className="text-brand-red" onClick={() => setDialog({ kind: 'voice' })}>
            {vi.vocab.voiceCheck}
          </button>
          <button type="button" className={primaryButtonClass} onClick={() => setDialog({ kind: 'paste' })}>
            {vi.vocab.add}
          </button>
        </div>
      </div>

      {problem && (
        <p role="alert" className="mb-4 rounded-sm bg-error-tint p-3 text-error-ink">
          {problem}
        </p>
      )}

      {limitHit && (
        <div role="alert" className="mb-4 rounded-sm bg-status-warn-bg p-4 text-status-warn-ink">
          <p className="font-medium">{vi.vocab.limitTitle}</p>
          <p>{vi.vocab.limitBody}</p>
        </div>
      )}
      {generateProblem && !limitHit && (
        <p role="alert" className="mb-4 rounded-sm bg-status-warn-bg p-3 text-status-warn-ink">
          {vi.vocab.generateFailed}
        </p>
      )}
      {(limitHit || generateProblem) && missingIds.length > 0 && (
        <div className="mb-4">
          <button type="button" className={secondaryButtonClass} onClick={() => retry(missingIds)}>
            {vi.vocab.retryAll}
          </button>
        </div>
      )}

      {words.length === 0 && (
        <div className="rounded-sm bg-surface p-12 text-center">
          <button type="button" className={primaryButtonClass} onClick={() => setDialog({ kind: 'paste' })}>
            {vi.vocab.empty}
          </button>
        </div>
      )}

      {words.length > 0 && (
        <TableCard>
          <table className="w-full text-left">
            <thead>
              <tr className="text-[13px] font-normal text-admin-ink-table-head">
                <th className="px-5 py-4 font-normal">{vi.vocab.columns.order}</th>
                <th className="whitespace-nowrap px-5 py-4 font-normal">{vi.vocab.columns.hanzi}</th>
                <th className="px-5 py-4 font-normal">{vi.vocab.columns.pinyin}</th>
                <th className="px-5 py-4 font-normal">{vi.vocab.columns.meaning}</th>
                <th className="px-5 py-4 font-normal">{vi.vocab.columns.audio}</th>
                <th className="px-5 py-4" />
              </tr>
            </thead>
            <tbody className="text-admin-ink-table">
              {words.map((word, index) => (
                <tr key={word.id} className="border-t border-admin-divider">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="w-5 text-admin-ink-secondary">{index + 1}</span>
                      <OrderButtons
                        name={word.hanzi}
                        upLabel={vi.vocab.moveUp}
                        downLabel={vi.vocab.moveDown}
                        canMoveUp={index > 0}
                        canMoveDown={index < words.length - 1}
                        onMove={(delta) => void move(index, delta)}
                      />
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-xl font-medium text-admin-ink" lang="zh-Hans">
                    {word.hanzi}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-brand-red">{word.pinyin}</td>
                  <td className="px-5 py-3">{word.meaning}</td>
                  <td className="whitespace-nowrap px-5 py-3">{audioCell(word)}</td>
                  <td className="px-5 py-3 text-right">
                    <span className="flex justify-end gap-4 whitespace-nowrap">
                      <button type="button" className="text-brand-red" aria-label={`${vi.vocab.edit} ${word.hanzi}`} onClick={() => setDialog({ kind: 'edit', word })}>
                        {vi.vocab.edit}
                      </button>
                      <button
                        type="button"
                        className="text-brand-red"
                        aria-label={`${vi.vocab.record} ${word.hanzi}`}
                        onClick={() => {
                          recordFor.current = word;
                          recordInput.current?.click();
                        }}
                      >
                        {vi.vocab.record}
                      </button>
                      <button type="button" className="text-brand-red" aria-label={`${vi.vocab.remove} ${word.hanzi}`} onClick={() => setDialog({ kind: 'delete', word })}>
                        {vi.vocab.remove}
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}

      <input
        ref={recordInput}
        type="file"
        accept="audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a"
        className="hidden"
        aria-label={vi.vocab.record}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          const word = recordFor.current;
          if (file && word) void useRecording(word, file);
        }}
      />

      {dialog?.kind === 'paste' && (
        <WordPasteDialog
          lessonId={lessonId}
          existing={words}
          onClose={() => setDialog(null)}
          onSaved={(count) => {
            setDialog(null);
            setLimitHit(false);
            setGenerateProblem(false);
            void refresh();
            onToast(fill(vi.vocab.paste.savedToast, { n: String(count) }));
          }}
        />
      )}
      {dialog?.kind === 'voice' && <VoiceCheckDialog onClose={() => setDialog(null)} />}
      {dialog?.kind === 'edit' && (
        <WordEditDialog
          word={dialog.word}
          onClose={() => setDialog(null)}
          onSaved={() => {
            // New characters reset the audio of the same word: it may be asked for again (E02-REQ-46).
            attempted.current.delete(dialog.word.id);
            setDialog(null);
            setLimitHit(false);
            setGenerateProblem(false);
            void refresh();
            onToast(vi.vocab.savedToast);
          }}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={fill(vi.vocab.deleteTitle, { word: dialog.word.hanzi })}
          body={vi.vocab.deleteBody}
          confirmLabel={vi.vocab.deleteConfirm}
          onCancel={() => setDialog(null)}
          onConfirm={async () => {
            await api.deleteWord(dialog.word.id);
            await refresh();
            setDialog(null);
            onToast(vi.vocab.deletedToast);
          }}
        />
      )}
    </section>
  );
}
