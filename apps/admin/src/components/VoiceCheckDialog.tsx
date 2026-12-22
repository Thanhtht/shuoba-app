import { useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useApi } from '../auth/AuthProvider.tsx';
import { fill, vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import type { VoiceSample } from '../lib/api.ts';
import { VOICE_CHECK_WORDS } from '../lib/voiceCheckWords.ts';
import { Field, Modal, primaryButtonClass, secondaryButtonClass, selectClass } from './Modal.tsx';

type Verdict = 'right' | 'wrong';

/**
 * E02-REQ-52: a person who reads Chinese listens to about 30 Simplified sample words in the chosen voice and marks each
 * one right or wrong. The result can be copied and sent to whoever decides the voice (design "Voice check").
 */
export function VoiceCheckDialog({ onClose }: { onClose: () => void }) {
  const api = useApi();
  const voices = useQuery({ queryKey: ['tts-voices'], queryFn: () => api.listVoices(), staleTime: Infinity, retry: false });
  const [voice, setVoice] = useState<string>();
  const [convert, setConvert] = useState<boolean>();
  const [samples, setSamples] = useState<VoiceSample[]>();
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>({});
  const [copied, setCopied] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);

  const chosenVoice = voice ?? voices.data?.currentVoice ?? '';
  const chosenConvert = convert ?? voices.data?.convertToTraditional ?? false;
  const make = useMutation({
    mutationFn: () => api.makeVoiceSamples(VOICE_CHECK_WORDS.map((w) => w.hanzi), chosenVoice, chosenConvert),
    onSuccess: (result) => {
      setSamples(result);
      setVerdicts({});
    },
  });

  function play(sample: VoiceSample) {
    if (!sample.audioBase64) return;
    player.current?.pause();
    const audio = new Audio(`data:audio/mpeg;base64,${sample.audioBase64}`);
    player.current = audio;
    void audio.play().catch(() => undefined);
  }

  const right = Object.values(verdicts).filter((v) => v === 'right').length;
  const wrongWords = VOICE_CHECK_WORDS.filter((w) => verdicts[w.hanzi] === 'wrong').map((w) => w.hanzi);
  const total = samples?.length ?? 0;
  const report = fill(vi.vocab.check.reportLine, {
    voice: chosenVoice,
    convert: chosenConvert ? vi.vocab.check.yes : vi.vocab.check.no,
    right: String(right),
    total: String(total),
    wrong: wrongWords.length > 0 ? wrongWords.join(', ') : vi.vocab.check.none,
  });

  return (
    <Modal title={vi.vocab.check.title} onClose={onClose}>
      <p className="mb-4 text-admin-ink-secondary">{vi.vocab.check.intro}</p>

      {voices.isPending && <p className="text-admin-ink-secondary">{vi.vocab.check.voiceLoading}</p>}
      {voices.isError && (
        <p role="alert" className="mb-4 rounded-sm bg-error-tint p-3 text-error-ink">
          {vi.vocab.check.voiceFailed}
        </p>
      )}
      {voices.isSuccess && (
        <div className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
          <Field id="voice-name" label={vi.vocab.check.voice}>
            <select id="voice-name" className={selectClass} value={chosenVoice} onChange={(e) => setVoice(e.target.value)}>
              {voices.data.voices.map((v) => (
                <option key={v.name} value={v.name}>
                  {v.name} ({v.kind}, {v.gender.toLowerCase()}){v.name === voices.data.currentVoice ? ` · ${vi.vocab.check.current}` : ''}
                </option>
              ))}
            </select>
          </Field>
          <button type="button" className={primaryButtonClass} disabled={make.isPending || !chosenVoice} onClick={() => make.mutate()}>
            {make.isPending ? vi.vocab.check.making : vi.vocab.check.makeSamples}
          </button>
          <label className="flex items-start gap-2 text-sm md:col-span-2">
            <input type="checkbox" className="mt-1" checked={chosenConvert} onChange={(e) => setConvert(e.target.checked)} />
            <span>{vi.vocab.check.convert}</span>
          </label>
        </div>
      )}
      {make.isError && (
        <p role="alert" className="mt-4 rounded-sm bg-error-tint p-3 text-error-ink">
          {vi.vocab.check.makeFailed} {errorText(make.error)}
        </p>
      )}

      {samples && (
        <div className="mt-6">
          <ul className="max-h-[44vh] overflow-y-auto rounded-sm border border-admin-divider">
            {VOICE_CHECK_WORDS.map((word, index) => {
              const sample = samples[index];
              const verdict = verdicts[word.hanzi];
              return (
                <li key={word.hanzi} className="flex flex-wrap items-center gap-3 border-b border-admin-divider px-4 py-2 last:border-b-0">
                  <span className="w-24 text-xl font-medium" lang="zh-Hans">
                    {word.hanzi}
                  </span>
                  <span className="flex-1 text-sm text-admin-ink-secondary">
                    {vi.vocab.check.reading} <span className="font-medium text-brand-red">{word.reading}</span>
                  </span>
                  {sample?.audioBase64 ? (
                    <button
                      type="button"
                      className="inline-flex size-9 items-center justify-center rounded-full border border-admin-divider bg-surface"
                      aria-label={fill(vi.vocab.check.listen, { word: word.hanzi })}
                      onClick={() => play(sample)}
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M11 5 6 9H3v6h3l5 4V5z" />
                        <path d="M15.5 8.5a5 5 0 0 1 0 7" />
                      </svg>
                    </button>
                  ) : (
                    <span className="text-xs text-error-ink">{vi.vocab.check.noAudio}</span>
                  )}
                  <span role="group" aria-label={word.hanzi} className="inline-flex gap-2">
                    {(['right', 'wrong'] as const).map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        aria-pressed={verdict === choice}
                        aria-label={`${word.hanzi}: ${choice === 'right' ? vi.vocab.check.right : vi.vocab.check.wrong}`}
                        onClick={() => setVerdicts((current) => ({ ...current, [word.hanzi]: choice }))}
                        className={`h-9 rounded-xs border px-3 text-sm font-medium ${
                          verdict === choice
                            ? choice === 'right'
                              ? 'border-status-ok-ink bg-status-ok-bg text-status-ok-ink'
                              : 'border-error-ink bg-error-tint text-error-ink'
                            : 'border-admin-divider bg-surface text-admin-ink-table'
                        }`}
                      >
                        {choice === 'right' ? vi.vocab.check.right : vi.vocab.check.wrong}
                      </button>
                    ))}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 font-medium" aria-live="polite">
            {fill(vi.vocab.check.result, { right: String(right), wrong: String(wrongWords.length), todo: String(total - right - wrongWords.length) })}
          </p>
          <p className="mt-1 text-sm text-admin-ink-secondary">{vi.vocab.check.sendHint}</p>
          <div className="mt-3 flex items-center gap-3">
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => {
                void navigator.clipboard?.writeText(report).then(() => setCopied(true));
              }}
            >
              {vi.vocab.check.copy}
            </button>
            {copied && <span role="status" className="text-sm text-status-ok-ink">{vi.vocab.check.copied}</span>}
          </div>
        </div>
      )}

      <div className="mt-8 flex justify-end">
        <button type="button" className={secondaryButtonClass} onClick={onClose}>
          {vi.common.close}
        </button>
      </div>
    </Modal>
  );
}
