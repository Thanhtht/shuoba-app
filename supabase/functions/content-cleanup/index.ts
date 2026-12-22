import { handleContentCleanup, type QueuedFile } from './handler.ts';
import { authenticateCaller, serviceClient } from '../_shared/supabase.ts';

declare const Deno: { serve(handler: (req: Request) => Response | Promise<Response>): void };

const db = serviceClient();

Deno.serve((req) =>
  handleContentCleanup(req, {
    authenticate: (token) => authenticateCaller(db, token),
    async queueOrphanImages(centerId) {
      const { error } = await db.rpc('queue_orphan_note_images', { p_center_id: centerId });
      if (error) throw new Error(`orphan queue failed: ${error.code ?? 'unknown'}`);
    },
    async queueStaleUploads(centerId) {
      const { error } = await db.rpc('queue_stale_video_uploads', { p_center_id: centerId });
      if (error) throw new Error(`stale upload queue failed: ${error.code ?? 'unknown'}`);
    },
    async listQueued(centerId) {
      const { data, error } = await db
        .from('files_to_delete')
        .select('id, bucket, path')
        .like('path', `${centerId}/%`)
        .order('queued_at', { ascending: true })
        .limit(500);
      if (error) throw new Error(`queue read failed: ${error.code ?? 'unknown'}`);
      return (data ?? []) as QueuedFile[];
    },
    async removeFiles(bucket, paths) {
      // Storage answers with the files it removed; a path that is not in the answer was already gone or failed.
      const { error } = await db.storage.from(bucket).remove(paths);
      return error ? paths : [];
    },
    async forgetQueued(ids) {
      const { error } = await db.from('files_to_delete').delete().in('id', ids);
      if (error) throw new Error('queue update failed');
    },
    async markFailed(ids) {
      for (const id of ids) {
        const { data } = await db.from('files_to_delete').select('attempts').eq('id', id).maybeSingle();
        await db.from('files_to_delete').update({ attempts: ((data?.attempts as number | undefined) ?? 0) + 1 }).eq('id', id);
      }
    },
  }),
);
