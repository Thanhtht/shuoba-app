import { describe, expect, it, vi } from 'vitest';
import { handleContentCleanup, type CleanupDeps, type QueuedFile } from './handler.ts';
import type { AccountRecord } from '../_shared/accounts.ts';

const teacher: AccountRecord = { id: 'ha', center_id: 'cA', role: 'admin', status: 'active', must_set_password: false, device_limit: 1 };
const files: QueuedFile[] = [
  { id: '1', bucket: 'lesson-images', path: 'cA/l1/a.png' },
  { id: '2', bucket: 'lesson-images', path: 'cA/l1/b.png' },
];

function makeDeps(overrides: Partial<CleanupDeps> = {}, caller: AccountRecord | null = teacher) {
  return {
    authenticate: vi.fn(async (t: string) => (t === 'tok' ? caller : null)),
    queueOrphanImages: vi.fn(async () => {}),
    queueStaleUploads: vi.fn(async () => {}),
    listQueued: vi.fn(async () => files),
    removeFiles: vi.fn(async () => [] as string[]),
    forgetQueued: vi.fn(async () => {}),
    markFailed: vi.fn(async () => {}),
    ...overrides,
  } satisfies CleanupDeps;
}

const call = (deps: CleanupDeps, token: string | null = 'tok') =>
  handleContentCleanup(
    new Request('http://x/content-cleanup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: '{}',
    }),
    deps,
  );

describe('content-cleanup', () => {
  it('AD-31: deletes the queued files, then their rows, for the caller center only', async () => {
    const deps = makeDeps();
    const res = await call(deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ deleted: 2, remaining: 0 });
    expect(deps.queueOrphanImages).toHaveBeenCalledWith('cA');
    expect(deps.queueStaleUploads).toHaveBeenCalledWith('cA');
    expect(deps.listQueued).toHaveBeenCalledWith('cA');
    expect(deps.removeFiles).toHaveBeenCalledWith('lesson-images', ['cA/l1/a.png', 'cA/l1/b.png']);
    expect(deps.forgetQueued).toHaveBeenCalledWith(['1', '2']);
  });

  it('E02-REQ-33: deletes video files from their own bucket', async () => {
    const deps = makeDeps({ listQueued: vi.fn(async () => [{ id: '9', bucket: 'lesson-videos', path: 'cA/c1/l1/old.mp4' }]) });
    expect(await (await call(deps)).json()).toEqual({ deleted: 1, remaining: 0 });
    expect(deps.removeFiles).toHaveBeenCalledWith('lesson-videos', ['cA/c1/l1/old.mp4']);
  });

  it('keeps a failed deletion in the list for the next call', async () => {
    const deps = makeDeps({ removeFiles: vi.fn(async () => ['cA/l1/b.png']) });
    const res = await call(deps);
    expect(await res.json()).toEqual({ deleted: 1, remaining: 1 });
    expect(deps.forgetQueued).toHaveBeenCalledWith(['1']);
    expect(deps.markFailed).toHaveBeenCalledWith(['2']);
  });

  it('refuses a learner, an inactive account and a missing token', async () => {
    expect((await call(makeDeps({}, { ...teacher, role: 'learner' }))).status).toBe(403);
    expect((await call(makeDeps({}, { ...teacher, status: 'locked' }))).status).toBe(403);
    expect((await call(makeDeps(), null)).status).toBe(403);
  });

  it('answers INTERNAL_ERROR when the store fails', async () => {
    const res = await call(makeDeps({ listQueued: vi.fn(async () => { throw new Error('boom'); }) }));
    expect(res.status).toBe(500);
  });
});
