import { useMemo, useState } from 'react';
import type { LessonWord } from '@shuoba/lesson-view';
import { useApi } from '../auth/AuthProvider.tsx';
import { fill, vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import type { WordInput } from '../lib/api.ts';
import { checkRows, parseWordList, useTraditionalTest, type RedReason, type RowCheck, type YellowReason } from '../lib/vocabulary.ts';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { inputClass, Modal, primaryButtonClass, secondaryButtonClass } from './Modal.tsx';

type Mode = 'append' | 'replace_all';

function reasonText(reason: RedReason | YellowReason, check: RowCheck): string {
  return fill(vi.vocab.paste.reasons[reason], { chars: check.traditional.join('') });
}

/**
 * Paste a word list, check it row by row, then save (E02-REQ-38..44). Red rows block saving, yellow rows only remind.
 * With words already in the lesson the teacher picks "Thêm vào cuối" or "Thay toàn bộ"; replacing asks first.
 */
export function WordPasteDialog({
  lessonId,
  existing,
  onClose,
  onSaved,
}: {
  lessonId: string;
  existing: LessonWord[];
  onClose: () => void;
  onSaved: (count: number) => void;
}) {
  const api = useApi();
  const isTraditionalOnly = useTraditionalTest();
  const [text, setText] = useState('');
  const [rows, setRows] = useState<WordInput[] | null>(null);
  const [pasteError, setPasteError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [confirmReplace, setConfirmReplace] = useState(false);

  const existingHanzi = useMemo(() => new Set(existing.map((w) => w.hanzi)), [existing]);
  const checks = useMemo(() => (rows ? checkRows(rows, existingHanzi, isTraditionalOnly) : []), [rows, existingHanzi, isTraditionalOnly]);
  const redCount = checks.filter((c) => c.red.length > 0).length;

  function check() {
    const parsed = parseWordList(text);
    if (parsed.length === 0) {
      setPasteError(vi.vocab.paste.nothing);
      return;
    }
    setPasteError(undefined);
    setRows(parsed);
  }

  function setField(index: number, field: keyof WordInput, value: string) {
    setRows((current) => (current ? current.map((row, i) => (i === index ? { ...row, [field]: value } : row)) : current));
  }

  async function save(mode: Mode) {
    if (!rows) return;
    setSaving(true);
    setFormError(undefined);
    try {
      await api.saveVocabulary(
        lessonId,
        rows.map((r) => ({ hanzi: r.hanzi.trim(), pinyin: r.pinyin.trim(), meaning: r.meaning.trim() })),
        mode,
      );
      onSaved(rows.length);
    } catch (error) {
      setFormError(errorText(error));
      setSaving(false);
      throw error;
    }
  }

  const blocked = redCount > 0 || !rows || rows.length === 0;

  return (
    <Modal title={vi.vocab.paste.title} onClose={onClose} dirty={text !== '' && !saving}>
      {!rows && (
        <div>
          <label htmlFor="paste-words" className="mb-1 block font-medium">
            {vi.vocab.paste.step1}
          </label>
          <p className="mb-3 text-admin-ink-secondary">{vi.vocab.paste.hint}</p>
          <textarea
            id="paste-words"
            aria-label={vi.vocab.paste.label}
            lang="zh-Hans"
            rows={10}
            className={`${inputClass} h-auto py-2 font-mono`}
            placeholder={vi.vocab.paste.placeholder}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {pasteError && (
            <p role="alert" className="mt-2 text-sm text-error-ink">
              {pasteError}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" className={secondaryButtonClass} onClick={onClose}>
              {vi.common.cancel}
            </button>
            <button type="button" className={primaryButtonClass} onClick={check}>
              {vi.vocab.paste.check}
            </button>
          </div>
        </div>
      )}

      {rows && (
        <div>
          <div className="mb-2 flex items-center justify-between gap-4">
            <h3 className="text-lg font-semibold">{vi.vocab.paste.step2}</h3>
            <button type="button" className="text-brand-red" onClick={() => setRows(null)} disabled={saving}>
              {vi.vocab.paste.back}
            </button>
          </div>
          <p className="mb-3 text-admin-ink-secondary">{fill(vi.vocab.paste.summary, { n: String(rows.length) })}</p>
          <div className="max-h-[48vh] overflow-y-auto rounded-sm border border-admin-divider">
            <ul>
              {rows.map((row, index) => {
                const result = checks[index];
                const red = (result?.red.length ?? 0) > 0;
                const yellow = !red && (result?.yellow.length ?? 0) > 0;
                const tint = red ? 'bg-error-tint' : yellow ? 'bg-status-warn-bg' : 'bg-surface';
                return (
                  <li key={index} data-row-status={red ? 'red' : yellow ? 'yellow' : 'ok'} className={`border-b border-admin-divider p-3 last:border-b-0 ${tint}`}>
                    <div className="grid grid-cols-[1fr_1fr_1.4fr_auto] items-center gap-2">
                      <input aria-label={`${vi.vocab.paste.fieldHanzi} ${index + 1}`} lang="zh-Hans" className={inputClass} value={row.hanzi} onChange={(e) => setField(index, 'hanzi', e.target.value)} />
                      <input aria-label={`${vi.vocab.paste.fieldPinyin} ${index + 1}`} className={inputClass} value={row.pinyin} onChange={(e) => setField(index, 'pinyin', e.target.value)} />
                      <input aria-label={`${vi.vocab.paste.fieldMeaning} ${index + 1}`} className={inputClass} value={row.meaning} onChange={(e) => setField(index, 'meaning', e.target.value)} />
                      <button
                        type="button"
                        className="px-2 text-brand-red"
                        aria-label={`${vi.vocab.paste.removeRow} ${index + 1}`}
                        onClick={() => setRows((current) => (current ? current.filter((_, i) => i !== index) : current))}
                      >
                        ×
                      </button>
                    </div>
                    {result && (result.red.length > 0 || result.yellow.length > 0) && (
                      <ul className="mt-2 space-y-1 text-sm">
                        {result.red.map((reason) => (
                          <li key={reason} className="text-error-ink">
                            <span className="mr-2 rounded-sm bg-error-ink px-1.5 py-0.5 text-xs font-medium text-white">{vi.vocab.paste.tag.red}</span>
                            {reasonText(reason, result)}
                          </li>
                        ))}
                        {result.yellow.map((reason) => (
                          <li key={reason} className="text-status-warn-ink">
                            <span className="mr-2 rounded-sm bg-status-warn-ink px-1.5 py-0.5 text-xs font-medium text-white">{vi.vocab.paste.tag.yellow}</span>
                            {reasonText(reason, result)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          {redCount > 0 && (
            <p role="alert" className="mt-3 text-sm font-medium text-error-ink">
              {fill(vi.vocab.paste.blocked, { n: String(redCount) })}
            </p>
          )}
          {formError && (
            <p role="alert" className="mt-3 rounded-sm bg-error-tint p-3 text-error-ink">
              {formError}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" className={secondaryButtonClass} onClick={onClose} disabled={saving}>
              {vi.common.cancel}
            </button>
            {existing.length > 0 ? (
              <>
                <button type="button" className={secondaryButtonClass} disabled={blocked || saving} onClick={() => setConfirmReplace(true)}>
                  {vi.vocab.paste.replaceAll}
                </button>
                <button type="button" className={primaryButtonClass} disabled={blocked || saving} onClick={() => void save('append').catch(() => undefined)}>
                  {saving ? vi.vocab.paste.saving : vi.vocab.paste.append}
                </button>
              </>
            ) : (
              <button type="button" className={primaryButtonClass} disabled={blocked || saving} onClick={() => void save('append').catch(() => undefined)}>
                {saving ? vi.vocab.paste.saving : vi.vocab.paste.save}
              </button>
            )}
          </div>
        </div>
      )}

      {confirmReplace && (
        <ConfirmDialog
          title={vi.vocab.paste.replaceTitle}
          body={fill(vi.vocab.paste.replaceBody, { n: String(existing.length) })}
          confirmLabel={vi.vocab.paste.replaceConfirm}
          onCancel={() => setConfirmReplace(false)}
          onConfirm={async () => {
            await save('replace_all');
          }}
        />
      )}
    </Modal>
  );
}
