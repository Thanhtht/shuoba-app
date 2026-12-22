import { describe, expect, it, vi } from 'vitest';
import { handleTtsGenerate, type TtsDeps, type WordRecord } from './handler.ts';
import type { AccountRecord } from '../_shared/accounts.ts';

const teacher: AccountRecord = { id: 'ha', center_id: 'cA', role: 'admin', status: 'active', must_set_password: false, device_limit: 1 };
const ID1 = '11111111-1111-4111-8111-111111111111';
const ID2 = '22222222-2222-4222-8222-222222222222';
const ID3 = '33333333-3333-4333-8333-333333333333';

const word = (id: string, hanzi: string, extra: Partial<WordRecord> = {}): WordRecord => ({
  id, center_id: 'cA', lesson_id: 'l1', hanzi, audio_status: 'pending', audio_source: null, ...extra,
});

function makeDeps(words: WordRecord[], overrides: Partial<TtsDeps> = {}, caller: AccountRecord | null = teacher) {
  return {
    config: { voice: 'cmn-TW-Standard-A', monthlyLimit: 200_000, convertToTraditional: false },
    authenticate: vi.fn(async (t: string) => (t === 'tok' ? caller : null)),
    loadWords: vi.fn(async () => words),
    reserveCharacters: vi.fn(async () => true),
    releaseCharacters: vi.fn(async () => {}),
    toTraditional: vi.fn(async (t: string) => `T:${t}`),
    synthesize: vi.fn(async () => new Uint8Array([1, 2, 3])),
    storeFile: vi.fn(async () => {}),
    removeFile: vi.fn(async () => {}),
    setGeneratedAudio: vi.fn(async () => true),
    markFailed: vi.fn(async () => {}),
    newId: vi.fn(() => 'file1'),
    ...overrides,
  } satisfies TtsDeps;
}

const call = (deps: TtsDeps, body: unknown = { vocabulary_item_ids: [ID1] }, token: string | null = 'tok') =>
  handleTtsGenerate(
    new Request('http://x/tts-generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    }),
    deps,
  );

describe('tts-generate', () => {
  it('E02-REQ-46: makes one file per word with the configured voice and saves it on the word', async () => {
    const deps = makeDeps([word(ID1, '请假'), word(ID2, '生病')]);
    const res = await call(deps, { vocabulary_item_ids: [ID1, ID2] });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ results: [{ id: ID1, status: 'ready' }, { id: ID2, status: 'ready' }] });
    expect(deps.synthesize).toHaveBeenCalledTimes(2);
    expect(deps.synthesize).toHaveBeenCalledWith('cmn-TW-Standard-A', '请假');
    expect(deps.storeFile).toHaveBeenCalledWith(`cA/l1/${ID1}/file1.mp3`, expect.any(Uint8Array));
    expect(deps.setGeneratedAudio).toHaveBeenCalledWith(ID1, '请假', `cA/l1/${ID1}/file1.mp3`);
    expect(deps.loadWords).toHaveBeenCalledWith('cA', [ID1, ID2]);
  });

  it('E02-REQ-47: a word that already has audio, and a recording, cause no request to Google', async () => {
    const deps = makeDeps([word(ID1, '请假', { audio_status: 'ready', audio_source: 'generated' }), word(ID2, '生病', { audio_status: 'ready', audio_source: 'recorded' })]);
    const res = await call(deps, { vocabulary_item_ids: [ID1, ID2] });
    expect((await res.json()).results.map((r: { status: string }) => r.status)).toEqual(['ready', 'ready']);
    expect(deps.synthesize).not.toHaveBeenCalled();
    expect(deps.reserveCharacters).not.toHaveBeenCalled();
  });

  it('E02-REQ-48: one failing word is marked failed; the others still get audio; its characters are given back', async () => {
    const synthesize = vi.fn(async (_voice: string, text: string) => {
      if (text === '生病') throw new Error('google status 500');
      return new Uint8Array([1]);
    });
    const deps = makeDeps([word(ID1, '请假'), word(ID2, '生病'), word(ID3, '明天')], { synthesize });
    const res = await call(deps, { vocabulary_item_ids: [ID1, ID2, ID3] });
    expect((await res.json()).results).toEqual([{ id: ID1, status: 'ready' }, { id: ID2, status: 'failed' }, { id: ID3, status: 'ready' }]);
    expect(deps.markFailed).toHaveBeenCalledWith(ID2, '生病');
    expect(deps.markFailed).toHaveBeenCalledTimes(1);
    expect(deps.releaseCharacters).toHaveBeenCalledWith(2);
  });

  it('E02-REQ-48: "Tạo lại" works on a failed word', async () => {
    const deps = makeDeps([word(ID1, '请假', { audio_status: 'failed' })]);
    expect((await (await call(deps)).json()).results).toEqual([{ id: ID1, status: 'ready' }]);
    expect(deps.synthesize).toHaveBeenCalledTimes(1);
  });

  it('E02-REQ-65: a request that would pass the monthly limit sends nothing to Google and says why', async () => {
    const deps = makeDeps([word(ID1, '请假'), word(ID2, '生病')], { reserveCharacters: vi.fn(async () => false) });
    const res = await call(deps, { vocabulary_item_ids: [ID1, ID2] });
    expect(res.status).toBe(429);
    expect((await res.json()).code).toBe('TTS_LIMIT_REACHED');
    expect(deps.reserveCharacters).toHaveBeenCalledWith(4, 200_000);
    expect(deps.synthesize).not.toHaveBeenCalled();
    expect(deps.markFailed).not.toHaveBeenCalled();
  });

  it('a word that changed while Google worked gets no file and stays pending', async () => {
    const deps = makeDeps([word(ID1, '请假')], { setGeneratedAudio: vi.fn(async () => false) });
    expect((await (await call(deps)).json()).results).toEqual([{ id: ID1, status: 'pending' }]);
    expect(deps.removeFile).toHaveBeenCalledWith(`cA/l1/${ID1}/file1.mp3`);
  });

  it('removes the stored file when saving it on the word fails', async () => {
    const deps = makeDeps([word(ID1, '请假')], { setGeneratedAudio: vi.fn(async () => { throw new Error('db'); }) });
    expect((await (await call(deps)).json()).results).toEqual([{ id: ID1, status: 'failed' }]);
    expect(deps.removeFile).toHaveBeenCalledWith(`cA/l1/${ID1}/file1.mp3`);
  });

  it('first fallback: converts to Traditional before the call and counts the converted text', async () => {
    const deps = makeDeps([word(ID1, '后')], { config: { voice: 'cmn-TW-Wavenet-A', monthlyLimit: 10, convertToTraditional: true } });
    await call(deps);
    expect(deps.synthesize).toHaveBeenCalledWith('cmn-TW-Wavenet-A', 'T:后');
    expect(deps.reserveCharacters).toHaveBeenCalledWith(3, 10);
    expect(deps.setGeneratedAudio).toHaveBeenCalledWith(ID1, '后', expect.any(String)); // learners still see Simplified
  });

  it('only teachers: refuses a missing token, a learner and a locked account', async () => {
    expect((await call(makeDeps([]), undefined, null)).status).toBe(403);
    expect((await call(makeDeps([], {}, { ...teacher, role: 'learner' }))).status).toBe(403);
    expect((await call(makeDeps([], {}, { ...teacher, status: 'locked' }))).status).toBe(403);
    expect((await call(makeDeps([], {}, null))).status).toBe(403);
  });

  it('refuses a bad request: no ids, too many ids, ids that are not UUIDs', async () => {
    const deps = makeDeps([word(ID1, '请假')]);
    expect((await call(deps, {})).status).toBe(400);
    expect((await call(deps, { vocabulary_item_ids: [] })).status).toBe(400);
    expect((await call(deps, { vocabulary_item_ids: ['x'] })).status).toBe(400);
    expect((await call(deps, { vocabulary_item_ids: Array.from({ length: 21 }, () => ID1) })).status).toBe(400);
  });

  it('AD-17: words of another center are not found', async () => {
    const deps = makeDeps([]);
    expect((await call(deps)).status).toBe(404);
  });

  it('answers 500 without leaking details when reading fails', async () => {
    const deps = makeDeps([], { loadWords: vi.fn(async () => { throw new Error('secret detail'); }) });
    const res = await call(deps);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('secret');
  });
});
