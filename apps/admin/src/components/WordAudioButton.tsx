import { useEffect, useRef, useState } from 'react';
import type { LessonWord } from '@shuoba/lesson-view';
import { useApi } from '../auth/AuthProvider.tsx';
import { fill, vi } from '../i18n/vi.ts';

let current: HTMLAudioElement | null = null;

/** E02-REQ-50: plays the word's audio file. Plays only when tapped; one word at a time. */
export function WordAudioButton({ word }: { word: LessonWord }) {
  const api = useApi();
  const [state, setState] = useState<'idle' | 'playing' | 'failed'>('idle');
  const mine = useRef<HTMLAudioElement | null>(null);

  useEffect(
    () => () => {
      mine.current?.pause();
      if (current === mine.current) current = null;
    },
    [],
  );

  async function play() {
    if (!word.audio_path) return;
    current?.pause();
    setState('playing');
    try {
      const url = await api.getFileUrl('lesson-audio', word.audio_path);
      const audio = new Audio(url);
      mine.current = audio;
      current = audio;
      audio.onended = () => setState('idle');
      audio.onerror = () => setState('failed');
      await audio.play();
    } catch {
      setState('failed');
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        aria-label={fill(vi.vocab.listen, { word: word.hanzi })}
        disabled={word.audio_status !== 'ready'}
        onClick={() => void play()}
        className={`inline-flex size-9 items-center justify-center rounded-full border disabled:opacity-40 ${
          state === 'playing' ? 'border-brand-red bg-brand-red text-white' : 'border-admin-divider bg-surface text-admin-ink-table'
        }`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M11 5 6 9H3v6h3l5 4V5z" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
        </svg>
      </button>
      {state === 'failed' && (
        <span role="alert" className="text-xs text-error-ink">
          {vi.vocab.playFailed}
        </span>
      )}
    </span>
  );
}
