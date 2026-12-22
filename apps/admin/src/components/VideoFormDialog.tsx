import { useRef, useState, type FormEvent } from 'react';
import type { LessonVideo, VideoKind } from '@shuoba/lesson-view';
import { useApi } from '../auth/AuthProvider.tsx';
import { fill, vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { inspectVideoFile, type VideoRefusal } from '../lib/videoCheck.ts';
import { Field, inputClass, Modal, primaryButtonClass, secondaryButtonClass, selectClass } from './Modal.tsx';
import { useLessonUploads } from './UploadsProvider.tsx';

const MB = 1024 * 1024;

type Check = { state: 'none' } | { state: 'checking' } | { state: 'ok'; durationSeconds: number | null } | { state: 'refused'; text: string };

/** Turns a refusal into the sentence that names the reason and the fix (E02-REQ-29, E02-REQ-30, BR-08). */
export function refusalText(reason: VideoRefusal, file: { size: number }, limitBytes: number): string {
  const text = vi.video.refusal[reason];
  return fill(text, { size: String(Math.ceil(file.size / MB)), limit: String(Math.floor(limitBytes / MB)) });
}

/** Link to the Vietnamese HandBrake guide with the ready preset (E02-REQ-31). */
export function HandBrakeLink() {
  return (
    <a href={vi.video.guideUrl} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand-red underline">
      {vi.video.guide}
    </a>
  );
}

/**
 * Adds a video (E02-REQ-25), or with `replace` swaps the file of an existing one (E02-REQ-33). The file is checked on
 * this computer first; the upload itself then runs in the background and the dialog closes.
 */
export function VideoFormDialog({
  lessonId,
  courseId,
  replace,
  onClose,
}: {
  lessonId: string;
  courseId: string;
  replace?: LessonVideo;
  onClose: () => void;
}) {
  const api = useApi();
  const { manager } = useLessonUploads(lessonId);
  const [kind, setKind] = useState<VideoKind>('lecture');
  const [title, setTitle] = useState('');
  const [titleError, setTitleError] = useState<string>();
  const [file, setFile] = useState<File>();
  const [check, setCheck] = useState<Check>({ state: 'none' });
  const [limitMb, setLimitMb] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string>();
  const latest = useRef(0);

  async function pick(chosen: File | undefined) {
    const mine = ++latest.current;
    setFile(chosen);
    setFormError(undefined);
    if (!chosen) {
      setCheck({ state: 'none' });
      return;
    }
    setCheck({ state: 'checking' });
    try {
      const limit = await api.getVideoSizeLimit();
      setLimitMb(Math.floor(limit / MB));
      const result = await inspectVideoFile(chosen, limit);
      if (mine !== latest.current) return;
      setCheck(result.ok ? { state: 'ok', durationSeconds: result.durationSeconds } : { state: 'refused', text: refusalText(result.reason, chosen, limit) });
    } catch (error) {
      if (mine === latest.current) setCheck({ state: 'refused', text: errorText(error) });
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    const name = replace ? replace.title : title.trim();
    if (!name) {
      setTitleError(vi.video.form.titleRequired);
      return;
    }
    if (!file) {
      setFormError(vi.video.form.fileRequired);
      return;
    }
    if (check.state !== 'ok') return;
    setBusy(true);
    try {
      const started = await api.startVideoUpload({
        lessonId,
        title: name,
        kind: replace ? replace.kind : kind,
        sizeBytes: file.size,
        ...(replace ? { videoId: replace.id } : {}),
      });
      manager.start({
        uploadId: started.uploadId,
        lessonId,
        courseId,
        title: name,
        kind: replace ? replace.kind : kind,
        replacing: replace !== undefined,
        file,
        filePath: started.filePath,
        durationSeconds: check.durationSeconds,
      });
      onClose();
    } catch (error) {
      setFormError(errorText(error));
      setBusy(false);
    }
  }

  const dirty = replace ? file !== undefined : title.trim() !== '' || file !== undefined;

  return (
    <Modal title={replace ? vi.video.form.replaceTitle : vi.video.form.addTitle} onClose={onClose} dirty={dirty}>
      <form onSubmit={(e) => void submit(e)} noValidate>
        {replace ? (
          <p className="mb-4 text-admin-ink-secondary">
            <span className="font-medium text-admin-ink">{replace.title}</span>
            <br />
            {vi.video.form.replaceHint}
          </p>
        ) : (
          <div className="mb-4 grid gap-4 md:grid-cols-[220px_1fr]">
            <Field id="video-kind" label={vi.video.form.kind}>
              <select id="video-kind" className={selectClass} value={kind} onChange={(e) => setKind(e.target.value as VideoKind)}>
                <option value="lecture">{vi.video.kind.lecture}</option>
                <option value="situation">{vi.video.kind.situation}</option>
              </select>
            </Field>
            <Field id="video-title" label={vi.video.form.title} error={titleError}>
              <input
                id="video-title"
                className={inputClass}
                value={title}
                placeholder={vi.video.form.titlePlaceholder}
                aria-invalid={titleError ? true : undefined}
                aria-describedby={titleError ? 'video-title-error' : undefined}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (e.target.value.trim()) setTitleError(undefined);
                }}
                onBlur={() => setTitleError(title.trim() ? undefined : vi.video.form.titleRequired)}
              />
            </Field>
          </div>
        )}
        <Field
          id="video-file"
          label={vi.video.form.file}
          hint={limitMb !== undefined ? fill(vi.video.form.limitHint, { limit: String(limitMb) }) : undefined}
        >
          <input
            id="video-file"
            type="file"
            accept="video/mp4,.mp4"
            className="block w-full text-[15px] file:mr-3 file:h-11 file:rounded-md file:border file:border-admin-field-border file:bg-surface file:px-4"
            onChange={(e) => void pick(e.target.files?.[0])}
          />
        </Field>
        {check.state === 'checking' && <p className="mt-2 text-admin-ink-secondary">{vi.video.form.checking}</p>}
        {check.state === 'ok' && file && <p className="mt-2 text-status-ok-ink">{fill(vi.video.form.fileOk, { size: String(Math.ceil(file.size / MB)) })}</p>}
        {check.state === 'refused' && (
          <p role="alert" className="mt-2 rounded-sm bg-error-tint p-3 text-error-ink">
            {check.text}
          </p>
        )}
        <p className="mt-3">
          <HandBrakeLink />
        </p>
        {formError && (
          <p role="alert" className="mt-4 rounded-sm bg-error-tint p-3 text-error-ink">
            {formError}
          </p>
        )}
        <div className="mt-8 flex justify-end gap-3">
          <button type="button" className={secondaryButtonClass} onClick={onClose}>
            {vi.common.cancel}
          </button>
          <button type="submit" className={primaryButtonClass} disabled={busy || check.state !== 'ok'}>
            {busy ? vi.video.form.starting : vi.video.form.submit}
          </button>
        </div>
      </form>
    </Modal>
  );
}
