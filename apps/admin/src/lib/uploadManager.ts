// Keeps video uploads alive while the teacher moves between pages of the admin website. One upload goes:
// start (database row) -> send parts to storage -> finish (database adds or swaps the video). The browser warns before
// the tab closes while one runs (E02-REQ-28); a closed tab leaves the row for "Tải tiếp" (E02-REQ-64).
import type { VideoKind } from '@shuoba/lesson-view';
import { ApiError, type AdminApi } from './api.ts';
import type { ApiErrorCode } from '../i18n/vi.ts';
import type { UploadHandle } from './videoUpload.ts';

export interface ActiveUpload {
  uploadId: string;
  lessonId: string;
  courseId: string;
  title: string;
  kind: VideoKind;
  /** True when the file replaces the file of an existing video (E02-REQ-33). */
  replacing: boolean;
  file: File;
  filePath: string;
  durationSeconds: number | null;
  percent: number;
  /** True while the network is down and the upload waits to continue by itself (E02-REQ-27). */
  waiting: boolean;
  phase: 'sending' | 'finishing' | 'failed';
  /** The step that failed: a failed "finishing" is retried without sending the file again. */
  stored: boolean;
  errorCode?: ApiErrorCode;
}

export type NewActiveUpload = Pick<ActiveUpload, 'uploadId' | 'lessonId' | 'courseId' | 'title' | 'kind' | 'replacing' | 'file' | 'filePath' | 'durationSeconds'>;

/** Maps whatever stopped an upload to a code with a Vietnamese text. */
export function uploadErrorCode(error: unknown): ApiErrorCode {
  if (error instanceof ApiError) return error.code;
  const status = (error as { originalResponse?: { getStatus(): number } } | null)?.originalResponse?.getStatus();
  if (status === 413) return 'VIDEO_TOO_LARGE';
  if (status !== undefined) return 'INTERNAL_ERROR';
  return 'NETWORK';
}

export class UploadManager {
  private items = new Map<string, ActiveUpload>();
  private handles = new Map<string, UploadHandle>();
  private listeners = new Set<() => void>();
  private snapshot: ActiveUpload[] = [];

  constructor(
    private readonly api: AdminApi,
    private readonly onFinished: (upload: ActiveUpload) => void,
  ) {}

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): ActiveUpload[] => this.snapshot;

  /** True while at least one upload is sending or finishing: closing the tab would interrupt it. */
  hasRunning(): boolean {
    return this.snapshot.some((u) => u.phase !== 'failed');
  }

  start(input: NewActiveUpload): void {
    this.items.set(input.uploadId, { ...input, percent: 0, waiting: false, phase: 'sending', stored: false });
    this.publish();
    this.run(input.uploadId);
  }

  retry(uploadId: string): void {
    const item = this.items.get(uploadId);
    if (!item || item.phase !== 'failed') return;
    delete item.errorCode;
    this.patch(uploadId, { phase: item.stored ? 'finishing' : 'sending', waiting: false });
    this.run(uploadId);
  }

  /** Stops the upload and removes it on the server; a replaced video keeps its old file (E02-REQ-34). */
  async cancel(uploadId: string): Promise<void> {
    const handle = this.handles.get(uploadId);
    this.handles.delete(uploadId);
    this.items.delete(uploadId);
    this.publish();
    await handle?.abort().catch(() => undefined);
    await this.api.cancelVideoUpload(uploadId).catch(() => undefined);
  }

  private run(uploadId: string): void {
    const item = this.items.get(uploadId);
    if (!item) return;
    const finish = async () => {
      this.patch(uploadId, { phase: 'finishing', stored: true, percent: 100, waiting: false });
      await this.api.finishVideoUpload(uploadId, item.durationSeconds);
      const done = this.items.get(uploadId);
      this.items.delete(uploadId);
      this.handles.delete(uploadId);
      this.publish();
      if (done) this.onFinished(done);
    };
    const fail = (error: unknown) => {
      if (!this.items.has(uploadId)) return; // cancelled
      this.patch(uploadId, { phase: 'failed', waiting: false, errorCode: uploadErrorCode(error) });
    };
    if (item.stored) {
      void finish().catch(fail);
      return;
    }
    const handle = this.api.sendVideoFile(item.filePath, item.file, (status) => {
      if (this.items.has(uploadId)) this.patch(uploadId, { percent: status.percent, waiting: status.waiting });
    });
    this.handles.set(uploadId, handle);
    void handle.done.then(finish).catch(fail);
  }

  private patch(uploadId: string, change: Partial<ActiveUpload>): void {
    const item = this.items.get(uploadId);
    if (!item) return;
    this.items.set(uploadId, { ...item, ...change });
    this.publish();
  }

  private publish(): void {
    this.snapshot = [...this.items.values()];
    for (const listener of this.listeners) listener();
  }
}
