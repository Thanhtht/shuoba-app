// content-cleanup: removes stored files that SQL cannot delete (AD-31). SQL functions write the path of a file to
// `files_to_delete`; this function deletes the files, then the rows. A failed deletion stays in the list for the next
// call. It also queues note images that no notes page uses after 24 hours, and video uploads left unfinished for 24 hours. Own center only (AD-17).
import { bearerToken, errorResponse, jsonResponse, logEvent, preflight } from '../_shared/http.ts';
import { isAdminRole, type AccountRecord } from '../_shared/accounts.ts';

export interface QueuedFile {
  id: string;
  bucket: string;
  path: string;
}

export interface CleanupDeps {
  authenticate(accessToken: string): Promise<AccountRecord | null>;
  /** Queues images of this center that no notes page uses and that are older than 24 hours. */
  queueOrphanImages(centerId: string): Promise<void>;
  /** Removes video uploads older than 24 hours (Supabase no longer resumes them) and queues their files. */
  queueStaleUploads(centerId: string): Promise<void>;
  /** Queued files whose path starts with the center id. */
  listQueued(centerId: string): Promise<QueuedFile[]>;
  /** Deletes stored files; resolves with the paths that could NOT be deleted. A missing file counts as deleted. */
  removeFiles(bucket: string, paths: string[]): Promise<string[]>;
  forgetQueued(ids: string[]): Promise<void>;
  markFailed(ids: string[]): Promise<void>;
}

export async function handleContentCleanup(req: Request, deps: CleanupDeps): Promise<Response> {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('BAD_REQUEST');
  const token = bearerToken(req);
  if (!token) return errorResponse('FORBIDDEN');

  try {
    const caller = await deps.authenticate(token);
    if (!caller || caller.status !== 'active' || !isAdminRole(caller.role)) return errorResponse('FORBIDDEN');

    await deps.queueOrphanImages(caller.center_id);
    await deps.queueStaleUploads(caller.center_id);
    const queued = await deps.listQueued(caller.center_id);

    let deleted = 0;
    let remaining = 0;
    const byBucket = new Map<string, QueuedFile[]>();
    for (const file of queued) byBucket.set(file.bucket, [...(byBucket.get(file.bucket) ?? []), file]);

    for (const [bucket, files] of byBucket) {
      const failedPaths = new Set(await deps.removeFiles(bucket, files.map((f) => f.path)));
      const done = files.filter((f) => !failedPaths.has(f.path)).map((f) => f.id);
      const failed = files.filter((f) => failedPaths.has(f.path)).map((f) => f.id);
      if (done.length > 0) await deps.forgetQueued(done);
      if (failed.length > 0) await deps.markFailed(failed);
      deleted += done.length;
      remaining += failed.length;
    }
    logEvent('content-cleanup.succeeded', { center_id: caller.center_id, deleted, remaining });
    return jsonResponse(200, { deleted, remaining });
  } catch (error) {
    logEvent('content-cleanup.failed', { reason: error instanceof Error ? error.message : 'unknown' });
    return errorResponse('INTERNAL_ERROR');
  }
}
