import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDuration, type LessonVideo } from '@shuoba/lesson-view';
import { useApi } from '../auth/AuthProvider.tsx';
import { errorMessages, fill, vi } from '../i18n/vi.ts';
import { errorText } from '../lib/errorText.ts';
import { moveId } from '../lib/order.ts';
import { inspectVideoFile } from '../lib/videoCheck.ts';
import type { VideoUploadRow } from '../lib/api.ts';
import type { ActiveUpload } from '../lib/uploadManager.ts';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { primaryButtonClass } from './Modal.tsx';
import { OrderButtons } from './OrderButtons.tsx';
import { StatusPill, TableCard } from './page.tsx';
import { useLessonUploads } from './UploadsProvider.tsx';
import { HandBrakeLink, refusalText, VideoFormDialog } from './VideoFormDialog.tsx';
import { VideoEditDialog } from './VideoEditDialog.tsx';

const MB = 1024 * 1024;

type Dialog = { kind: 'add' } | { kind: 'replace' | 'edit' | 'delete'; video: LessonVideo } | null;

function UploadRow({ upload, onRetry, onCancel }: { upload: ActiveUpload; onRetry: () => void; onCancel: () => void }) {
  const name = upload.replacing ? fill(vi.video.upload.replacing, { title: upload.title }) : upload.title;
  return (
    <li className="rounded-sm bg-surface p-4 shadow-[0_1px_4px_rgba(25,42,62,0.08)]">
      <div className="flex items-center justify-between gap-4">
        <span className="font-medium">{name}</span>
        <span className="flex items-center gap-4">
          {upload.phase === 'failed' && (
            <button type="button" className="text-brand-red" onClick={onRetry}>
              {vi.video.upload.retry}
            </button>
          )}
          <button type="button" className="text-brand-red" onClick={onCancel}>
            {vi.video.upload.cancel}
          </button>
        </span>
      </div>
      {upload.phase !== 'failed' && (
        <>
          <div
            role="progressbar"
            aria-label={name}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={upload.percent}
            className="mt-3 h-2 overflow-hidden rounded-full bg-admin-divider"
          >
            <div className="h-full rounded-full bg-brand-red" style={{ width: `${upload.percent}%` }} />
          </div>
          <p className="mt-2 text-sm text-admin-ink-secondary">
            {upload.phase === 'finishing'
              ? vi.video.upload.finishing
              : upload.waiting
                ? vi.video.upload.waiting
                : `${vi.video.upload.sending} ${upload.percent}%`}
          </p>
          <p className="text-xs text-admin-ink-secondary">{vi.video.upload.stayHint}</p>
        </>
      )}
      {upload.phase === 'failed' && (
        <p role="alert" className="mt-3 rounded-sm bg-error-tint p-3 text-error-ink">
          {vi.video.upload.failed} {errorMessages[upload.errorCode ?? 'INTERNAL_ERROR']}
        </p>
      )}
    </li>
  );
}

/** An upload from an earlier visit or a closed tab that is less than 24 hours old (E02-REQ-64). */
function UnfinishedRow({ row, onResume, onCancel, problem }: { row: VideoUploadRow; onResume: (file: File) => void; onCancel: () => void; problem?: string | undefined }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <li className="rounded-sm border border-admin-divider bg-status-warn-bg p-4 text-status-warn-ink">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span className="font-medium">{fill(vi.video.unfinished.text, { title: row.title })}</span>
        <span className="flex items-center gap-4">
          <button type="button" className="font-medium underline" onClick={() => input.current?.click()}>
            {vi.video.unfinished.resume}
          </button>
          <button type="button" className="font-medium underline" onClick={onCancel}>
            {vi.video.unfinished.cancel}
          </button>
        </span>
      </div>
      <p className="mt-1 text-sm">{vi.video.unfinished.resumeHint}</p>
      {problem && (
        <p role="alert" className="mt-2 text-sm font-medium">
          {problem}
        </p>
      )}
      <input
        ref={input}
        type="file"
        accept="video/mp4,.mp4"
        className="hidden"
        aria-label={`${vi.video.unfinished.resume} ${row.title}`}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) onResume(file);
        }}
      />
    </li>
  );
}

/**
 * The Video tab of a lesson (A03): list, add, edit, replace, delete, order. Uploads run in the background (see
 * UploadsProvider); an unfinished one from a closed tab offers "Tải tiếp" and "Huỷ" (E02-REQ-64).
 */
export function VideosPanel({
  lessonId,
  courseId,
  videos,
  onToast,
}: {
  lessonId: string;
  courseId: string;
  videos: LessonVideo[];
  onToast: (text: string) => void;
}) {
  const api = useApi();
  const queryClient = useQueryClient();
  const { uploads, manager } = useLessonUploads(lessonId);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [problem, setProblem] = useState<string>();
  const [resumeProblem, setResumeProblem] = useState<Record<string, string>>({});
  const finishing = useRef(new Set<string>());
  const unfinished = useQuery({ queryKey: ['video-uploads', lessonId], queryFn: () => api.listVideoUploads(lessonId) });

  const activeIds = new Set(uploads.map((u) => u.uploadId));
  const pending = (unfinished.data ?? []).filter((row) => !activeIds.has(row.id));

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['lesson', lessonId] }),
      queryClient.invalidateQueries({ queryKey: ['lessons', courseId] }),
      queryClient.invalidateQueries({ queryKey: ['video-uploads', lessonId] }),
    ]);
  }

  // The last part arrived but the tab closed before the video was added: finish it now (arch-epic, "File stored but not finished").
  useEffect(() => {
    for (const row of pending) {
      if (!row.file_stored || finishing.current.has(row.id)) continue;
      finishing.current.add(row.id);
      void api
        .finishVideoUpload(row.id, null)
        .then(() => {
          onToast(row.video_id ? vi.video.replacedToast : vi.video.uploadedToast);
        })
        .catch(() => undefined)
        .finally(() => {
          finishing.current.delete(row.id);
          void refresh();
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending.map((p) => `${p.id}:${p.file_stored}`).join(',')]);

  async function move(index: number, delta: -1 | 1) {
    setProblem(undefined);
    try {
      await api.reorderVideos(lessonId, moveId(videos.map((v) => v.id), index, delta));
      await refresh();
      onToast(vi.video.orderSaved);
    } catch (error) {
      setProblem(errorText(error));
      await refresh();
    }
  }

  async function resume(row: VideoUploadRow, file: File) {
    setResumeProblem((p) => ({ ...p, [row.id]: '' }));
    if (file.size !== row.size_bytes) {
      setResumeProblem((p) => ({ ...p, [row.id]: vi.video.unfinished.wrongFile }));
      return;
    }
    const limit = await api.getVideoSizeLimit().catch(() => row.size_bytes);
    const result = await inspectVideoFile(file, limit);
    if (!result.ok) {
      setResumeProblem((p) => ({ ...p, [row.id]: refusalText(result.reason, file, limit) }));
      return;
    }
    manager.start({
      uploadId: row.id,
      lessonId,
      courseId,
      title: row.title,
      kind: row.kind,
      replacing: row.video_id !== null,
      file,
      filePath: row.file_path,
      durationSeconds: result.durationSeconds,
    });
  }

  async function cancelPending(row: VideoUploadRow) {
    await manager.cancel(row.id);
    await refresh();
  }

  async function cancelActive(upload: ActiveUpload) {
    await manager.cancel(upload.uploadId);
    await refresh();
  }

  return (
    <section aria-label={vi.video.title}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="mb-1 text-lg font-semibold">{vi.video.title}</h2>
          <p className="text-admin-ink-secondary">{vi.video.hint}</p>
        </div>
        <div className="flex items-center gap-4">
          <HandBrakeLink />
          <button type="button" className={primaryButtonClass} onClick={() => setDialog({ kind: 'add' })}>
            {vi.video.add}
          </button>
        </div>
      </div>

      {problem && (
        <p role="alert" className="mb-4 rounded-sm bg-error-tint p-3 text-error-ink">
          {problem}
        </p>
      )}

      {(uploads.length > 0 || pending.length > 0) && (
        <ul className="mb-4 space-y-3">
          {uploads.map((upload) => (
            <UploadRow key={upload.uploadId} upload={upload} onRetry={() => manager.retry(upload.uploadId)} onCancel={() => void cancelActive(upload)} />
          ))}
          {pending
            .filter((row) => !row.file_stored)
            .map((row) => (
              <UnfinishedRow
                key={row.id}
                row={row}
                problem={resumeProblem[row.id]}
                onResume={(file) => void resume(row, file)}
                onCancel={() => void cancelPending(row)}
              />
            ))}
        </ul>
      )}

      {unfinished.isSuccess && videos.length === 0 && uploads.length === 0 && pending.length === 0 && (
        <div className="rounded-sm bg-surface p-12 text-center">
          <button type="button" className={primaryButtonClass} onClick={() => setDialog({ kind: 'add' })}>
            {vi.video.empty}
          </button>
        </div>
      )}

      {videos.length > 0 && (
        <TableCard>
          <table className="w-full text-left">
            <thead>
              <tr className="text-[13px] font-normal text-admin-ink-table-head">
                <th className="px-5 py-4 font-normal">{vi.video.columns.order}</th>
                <th className="px-5 py-4 font-normal">{vi.video.columns.title}</th>
                <th className="px-5 py-4 font-normal">{vi.video.columns.kind}</th>
                <th className="px-5 py-4 font-normal">{vi.video.columns.length}</th>
                <th className="px-5 py-4 font-normal">{vi.video.columns.size}</th>
                <th className="px-5 py-4" />
              </tr>
            </thead>
            <tbody className="text-admin-ink-table">
              {videos.map((video, index) => (
                <tr key={video.id} className="border-t border-admin-divider">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="w-5 text-admin-ink-secondary">{index + 1}</span>
                      <OrderButtons
                        name={video.title}
                        upLabel={vi.video.moveUp}
                        downLabel={vi.video.moveDown}
                        canMoveUp={index > 0}
                        canMoveDown={index < videos.length - 1}
                        onMove={(delta) => void move(index, delta)}
                      />
                    </div>
                  </td>
                  <td className="px-5 py-3 font-medium text-admin-ink">{video.title}</td>
                  <td className="px-5 py-3">
                    <StatusPill tone={video.kind === 'lecture' ? 'info' : 'warn'}>{vi.video.kind[video.kind]}</StatusPill>
                  </td>
                  <td className="px-5 py-3">{formatDuration(video.duration_seconds) || '—'}</td>
                  <td className="px-5 py-3">{fill(vi.video.sizeMb, { n: String(Math.max(1, Math.round(video.size_bytes / MB))) })}</td>
                  <td className="px-5 py-3 text-right">
                    <span className="flex justify-end gap-4">
                      <button type="button" className="text-brand-red" aria-label={`${vi.video.edit} ${video.title}`} onClick={() => setDialog({ kind: 'edit', video })}>
                        {vi.video.edit}
                      </button>
                      <button type="button" className="text-brand-red" aria-label={`${vi.video.replace} ${video.title}`} onClick={() => setDialog({ kind: 'replace', video })}>
                        {vi.video.replace}
                      </button>
                      <button type="button" className="text-brand-red" aria-label={`${vi.video.remove} ${video.title}`} onClick={() => setDialog({ kind: 'delete', video })}>
                        {vi.video.remove}
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableCard>
      )}

      {dialog?.kind === 'add' && <VideoFormDialog lessonId={lessonId} courseId={courseId} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'replace' && <VideoFormDialog lessonId={lessonId} courseId={courseId} replace={dialog.video} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'edit' && (
        <VideoEditDialog
          video={dialog.video}
          onClose={() => setDialog(null)}
          onSaved={() => {
            setDialog(null);
            void refresh();
            onToast(vi.video.savedToast);
          }}
        />
      )}
      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={fill(vi.video.deleteTitle, { name: dialog.video.title })}
          body={vi.video.deleteBody}
          confirmLabel={vi.video.deleteConfirm}
          onCancel={() => setDialog(null)}
          onConfirm={async () => {
            await api.deleteVideo(dialog.video.id);
            await refresh();
            setDialog(null);
            onToast(vi.video.deletedToast);
          }}
        />
      )}
    </section>
  );
}
