import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import type { LessonWord } from '@shuoba/lesson-view';
import { useApi } from '../auth/AuthProvider.tsx';
import { vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { hasHan } from '../lib/vocabulary.ts';
import { Field, inputClass, Modal, primaryButtonClass, secondaryButtonClass } from './Modal.tsx';

/** E02-REQ-45, 47: edits one word. The same characters keep the audio; new characters make new audio. */
export function WordEditDialog({ word, onClose, onSaved }: { word: LessonWord; onClose: () => void; onSaved: () => void }) {
  const api = useApi();
  const [hanzi, setHanzi] = useState(word.hanzi);
  const [pinyin, setPinyin] = useState(word.pinyin);
  const [meaning, setMeaning] = useState(word.meaning);
  const [errors, setErrors] = useState<{ hanzi?: string; pinyin?: string; meaning?: string }>({});
  const [formError, setFormError] = useState<string>();
  const save = useMutation({
    mutationFn: () => api.updateWord(word.id, { hanzi: hanzi.trim(), pinyin: pinyin.trim(), meaning: meaning.trim() }),
    onSuccess: onSaved,
    onError: (error) => setFormError(errorText(error)),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    const next: typeof errors = {};
    if (!hanzi.trim()) next.hanzi = vi.vocab.paste.reasons.missingHanzi;
    else if (!hasHan(hanzi)) next.hanzi = vi.vocab.paste.reasons.noHan;
    if (!pinyin.trim()) next.pinyin = vi.vocab.paste.reasons.missingPinyin;
    if (!meaning.trim()) next.meaning = vi.vocab.paste.reasons.missingMeaning;
    setErrors(next);
    if (Object.keys(next).length === 0) save.mutate();
  }

  const hanziChanged = hanzi.trim() !== word.hanzi;
  return (
    <Modal title={vi.vocab.editTitle} onClose={onClose} dirty={hanziChanged || pinyin !== word.pinyin || meaning !== word.meaning}>
      <form onSubmit={submit} noValidate>
        <div className="grid gap-4 md:grid-cols-2">
          <Field id="word-hanzi" label={vi.vocab.paste.fieldHanzi} error={errors.hanzi}>
            <input id="word-hanzi" lang="zh-Hans" className={inputClass} value={hanzi} onChange={(e) => setHanzi(e.target.value)} />
          </Field>
          <Field id="word-pinyin" label={vi.vocab.paste.fieldPinyin} error={errors.pinyin}>
            <input id="word-pinyin" className={inputClass} value={pinyin} onChange={(e) => setPinyin(e.target.value)} />
          </Field>
        </div>
        <div className="mt-4">
          <Field id="word-meaning" label={vi.vocab.paste.fieldMeaning} error={errors.meaning}>
            <input id="word-meaning" className={inputClass} value={meaning} onChange={(e) => setMeaning(e.target.value)} />
          </Field>
        </div>
        {hanziChanged && word.audio_status !== 'pending' && <p className="mt-3 text-sm text-admin-ink-secondary">{vi.vocab.editChangedHanzi}</p>}
        {formError && (
          <p role="alert" className="mt-4 rounded-sm bg-error-tint p-3 text-error-ink">
            {formError}
          </p>
        )}
        <div className="mt-8 flex justify-end gap-3">
          <button type="button" className={secondaryButtonClass} onClick={onClose}>
            {vi.common.cancel}
          </button>
          <button type="submit" className={primaryButtonClass} disabled={save.isPending}>
            {save.isPending ? vi.common.saving : vi.vocab.save}
          </button>
        </div>
      </form>
    </Modal>
  );
}
