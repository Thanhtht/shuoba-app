import { useEffect, useRef, useState } from 'react';
import type { GetFileUrl } from './NotesView.tsx';
import type { LessonWord } from './types.ts';
import { lessonViewText } from './vi.ts';

function SpeakerIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

/**
 * The word list (mockup S1-vocab): one card per word with a round audio button. Audio plays only when the learner taps
 * (EXPERIENCE.md "No autoplay sound"); tapping again replays from the start; the playing card has a yellow tint and a
 * red border. The audio file is private: the view asks for a link that works for 3 hours (BR-07).
 */
export function VocabularyView({ words, getFileUrl }: { words: LessonWord[]; getFileUrl: GetFileUrl }) {
  const [playingId, setPlayingId] = useState<string>();
  const [failedId, setFailedId] = useState<string>();
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(
    () => () => {
      audio.current?.pause();
      audio.current = null;
    },
    [],
  );

  async function play(word: LessonWord) {
    if (word.audio_status !== 'ready' || !word.audio_path) return;
    audio.current?.pause();
    setFailedId(undefined);
    setPlayingId(word.id);
    try {
      const url = await getFileUrl('lesson-audio', word.audio_path);
      const element = new Audio(url);
      audio.current = element;
      element.onended = () => setPlayingId((id) => (id === word.id ? undefined : id));
      element.onerror = () => {
        setPlayingId((id) => (id === word.id ? undefined : id));
        setFailedId(word.id);
      };
      await element.play();
    } catch {
      setPlayingId((id) => (id === word.id ? undefined : id));
      setFailedId(word.id);
    }
  }

  return (
    <div className="lv-vocab">
      <p className="lv-vocab-hint">{lessonViewText.vocabularyHint.replace('{n}', String(words.length))}</p>
      <ul className="lv-words">
        {words.map((word) => {
          const ready = word.audio_status === 'ready' && word.audio_path !== null;
          const playing = playingId === word.id;
          const status = word.audio_status === 'pending' ? lessonViewText.audioPending : word.audio_status === 'failed' ? lessonViewText.audioMissing : undefined;
          return (
            <li key={word.id}>
              <div
                className={`lv-word${playing ? ' lv-word-playing' : ''}`}
                onClick={() => void play(word)}
                data-playing={playing ? 'true' : undefined}
              >
                <div className="lv-word-text">
                  <span className="lv-word-hanzi" lang="zh-Hans">
                    {word.hanzi}
                  </span>
                  <span className="lv-word-pinyin">{word.pinyin}</span>
                  <span className="lv-word-meaning">{word.meaning}</span>
                  {status && <span className="lv-word-status">{status}</span>}
                  {failedId === word.id && (
                    <span className="lv-word-status" role="alert">
                      {lessonViewText.audioFailed}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  className="lv-word-audio"
                  aria-label={lessonViewText.playWord.replace('{word}', word.hanzi)}
                  disabled={!ready}
                  onClick={(e) => {
                    e.stopPropagation();
                    void play(word);
                  }}
                >
                  <SpeakerIcon />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
