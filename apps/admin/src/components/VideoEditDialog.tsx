import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import type { LessonVideo, VideoKind } from '@shuoba/lesson-view';
import { useApi } from '../auth/AuthProvider.tsx';
import { vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { Field, inputClass, Modal, primaryButtonClass, secondaryButtonClass, selectClass } from './Modal.tsx';

/** E02-REQ-32: title and type apply at once. The file and the position have their own buttons. */
export function VideoEditDialog({ video, onClose, onSaved }: { video: LessonVideo; onClose: () => void; onSaved: () => void }) {
  const api = useApi();
  const [title, setTitle] = useState(video.title);
  const [kind, setKind] = useState<VideoKind>(video.kind);
  const [titleError, setTitleError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const save = useMutation({
    mutationFn: () => api.updateVideo(video.id, { title: title.trim(), kind }),
    onSuccess: onSaved,
    onError: (error) => setFormError(errorText(error)),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    if (!title.trim()) {
      setTitleError(vi.video.form.titleRequired);
      return;
    }
    save.mutate();
  }

  return (
    <Modal title={vi.video.form.editTitle} onClose={onClose} dirty={title !== video.title || kind !== video.kind}>
      <form onSubmit={submit} noValidate>
        <div className="grid gap-4 md:grid-cols-[220px_1fr]">
          <Field id="edit-video-kind" label={vi.video.form.kind}>
            <select id="edit-video-kind" className={selectClass} value={kind} onChange={(e) => setKind(e.target.value as VideoKind)}>
              <option value="lecture">{vi.video.kind.lecture}</option>
              <option value="situation">{vi.video.kind.situation}</option>
            </select>
          </Field>
          <Field id="edit-video-title" label={vi.video.form.title} error={titleError}>
            <input id="edit-video-title" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
        </div>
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
            {save.isPending ? vi.common.saving : vi.video.form.save}
          </button>
        </div>
      </form>
    </Modal>
  );
}
