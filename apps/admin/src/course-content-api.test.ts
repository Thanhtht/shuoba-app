import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi as vitest } from 'vitest';
import { ApiError, createSupabaseApi } from './lib/api.ts';
import { moveId } from './lib/order.ts';
import { MAX_IMAGE_WIDTH, noteImageExtension, shrunkSize } from './lib/noteImage.ts';

function makeClient(rpcResult: { data?: unknown; error?: { code?: string; message?: string } | null }) {
  const upload = vitest.fn().mockResolvedValue({ error: null });
  const client = {
    rpc: vitest.fn().mockResolvedValue({ data: rpcResult.data ?? null, error: rpcResult.error ?? null }),
    functions: { invoke: vitest.fn().mockResolvedValue({ data: {}, error: null }) },
    storage: {
      from: vitest.fn().mockReturnValue({
        upload,
        createSignedUrl: vitest.fn().mockResolvedValue({ data: { signedUrl: 'https://files.example/x' }, error: null }),
      }),
    },
    auth: { getUser: vitest.fn().mockResolvedValue({ data: { user: { id: 'u1' } } }) },
    from: vitest.fn().mockReturnValue({
      select: () => ({ eq: () => ({ single: () => Promise.resolve({ data: { id: 'u1', center_id: 'center-a', role: 'admin', status: 'active', full_name: 'Hà', username: 'ha', must_set_password: false }, error: null }) }) }),
    }),
  };
  return { client, upload, api: createSupabaseApi(client as unknown as SupabaseClient) };
}

describe('course content API', () => {
  it('turns the error code a SQL function raises into an ApiError', async () => {
    const { api } = makeClient({ error: { code: '23514', message: 'LESSON_EMPTY' } });
    await expect(api.setLessonStatus('l1', 'published')).rejects.toMatchObject({ code: 'LESSON_EMPTY' });
  });

  it('E02-REQ-63: a save from an old version becomes NOTES_CHANGED', async () => {
    const { api, client } = makeClient({ error: { code: '40001', message: 'NOTES_CHANGED' } });
    await expect(api.saveLessonNotes('l1', { type: 'doc' }, 2)).rejects.toBeInstanceOf(ApiError);
    expect(client.rpc).toHaveBeenCalledWith('save_lesson_notes', { p_lesson_id: 'l1', p_content: { type: 'doc' }, p_expected_version: 2 });
  });

  it('E02-REQ-13: deleting a draft asks the server to remove its files afterwards', async () => {
    const { api, client } = makeClient({});
    await api.deleteDraftLesson('l1');
    expect(client.rpc).toHaveBeenCalledWith('delete_draft_lesson', { p_lesson_id: 'l1' });
    expect(client.functions.invoke).toHaveBeenCalledWith('content-cleanup', { body: {} });
  });

  it('AD-31: every image upload gets a new file name under the center and lesson', async () => {
    const { api, upload } = makeClient({});
    const first = await api.uploadNoteImage('lesson-1', new Blob(['x']), 'png');
    const second = await api.uploadNoteImage('lesson-1', new Blob(['x']), 'png');
    expect(first).toMatch(/^center-a\/lesson-1\/[0-9a-f-]{36}\.png$/);
    expect(second).not.toBe(first);
    expect(upload).toHaveBeenCalledWith(first, expect.any(Blob), { contentType: 'image/png', upsert: false });
  });

  it('BR-07: file links last 3 hours', async () => {
    const { api, client } = makeClient({});
    expect(await api.getFileUrl('lesson-images', 'a/b.png')).toBe('https://files.example/x');
    const bucket = client.storage.from.mock.results[0]?.value as { createSignedUrl: ReturnType<typeof vitest.fn> };
    expect(bucket.createSignedUrl).toHaveBeenCalledWith('a/b.png', 10_800);
  });
});

describe('order and image helpers', () => {
  it('moves an id up or down and stops at the ends', () => {
    expect(moveId(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveId(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
    expect(moveId(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(moveId(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
  });

  it('E02-REQ-21: accepts JPG and PNG only', () => {
    expect(noteImageExtension({ type: 'image/jpeg', name: 'a.jpg' })).toBe('jpg');
    expect(noteImageExtension({ type: 'image/png', name: 'a.png' })).toBe('png');
    expect(noteImageExtension({ type: 'image/gif', name: 'a.gif' })).toBeNull();
    expect(noteImageExtension({ type: 'image/gif', name: 'a.png' })).toBeNull();
    expect(noteImageExtension({ type: '', name: 'A.JPEG' })).toBe('jpg');
    expect(noteImageExtension({ type: 'image/webp', name: 'a.webp' })).toBeNull();
  });

  it('E02-REQ-20: shrinks wide pictures to 1,280 pixels and keeps the shape', () => {
    expect(shrunkSize(4000, 3000)).toEqual({ width: MAX_IMAGE_WIDTH, height: 960 });
    expect(shrunkSize(800, 600)).toEqual({ width: 800, height: 600 });
  });
});
