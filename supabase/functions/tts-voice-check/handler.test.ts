import { describe, expect, it, vi } from 'vitest';
import { handleVoiceCheck, type VoiceCheckDeps } from './handler.ts';
import type { AccountRecord } from '../_shared/accounts.ts';

const teacher: AccountRecord = { id: 'ha', center_id: 'cA', role: 'admin', status: 'active', must_set_password: false, device_limit: 1 };

function makeDeps(overrides: Partial<VoiceCheckDeps> = {}, caller: AccountRecord | null = teacher) {
  return {
    config: { voice: 'cmn-TW-Standard-A', monthlyLimit: 200_000, convertToTraditional: false },
    authenticate: vi.fn(async (t: string) => (t === 'tok' ? caller : null)),
    listVoices: vi.fn(async () => [{ name: 'cmn-TW-Standard-A', gender: 'FEMALE', kind: 'Standard' as const }]),
    reserveCharacters: vi.fn(async () => true),
    releaseCharacters: vi.fn(async () => {}),
    toTraditional: vi.fn(async (t: string) => `T:${t}`),
    synthesize: vi.fn(async () => new Uint8Array([1, 2, 3])),
    ...overrides,
  } satisfies VoiceCheckDeps;
}

const call = (deps: VoiceCheckDeps, body: unknown, token: string | null = 'tok') =>
  handleVoiceCheck(
    new Request('http://x/tts-voice-check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    }),
    deps,
  );

describe('tts-voice-check', () => {
  it('TQ-1: lists the Taiwan voices and the current setting', async () => {
    const res = await call(makeDeps(), { action: 'voices' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      voices: [{ name: 'cmn-TW-Standard-A', gender: 'FEMALE', kind: 'Standard' }],
      current_voice: 'cmn-TW-Standard-A',
      convert_to_traditional: false,
    });
  });

  it('E02-REQ-52: returns one MP3 per sample word and counts the characters first', async () => {
    const deps = makeDeps();
    const res = await call(deps, { action: 'samples', voice: 'cmn-TW-Wavenet-B', words: ['了', '长途'] });
    const body = await res.json();
    expect(body.voice).toBe('cmn-TW-Wavenet-B');
    expect(body.samples).toEqual([
      { word: '了', audio_base64: 'AQID' },
      { word: '长途', audio_base64: 'AQID' },
    ]);
    expect(deps.reserveCharacters).toHaveBeenCalledWith(3, 200_000);
  });

  it('first fallback: the teacher can listen to the Traditional conversion', async () => {
    const deps = makeDeps();
    await call(deps, { action: 'samples', words: ['后'], convert_to_traditional: true });
    expect(deps.synthesize).toHaveBeenCalledWith('cmn-TW-Standard-A', 'T:后');
  });

  it('a voice name that is not a Taiwan Standard or WaveNet voice is replaced by the configured one', async () => {
    const deps = makeDeps();
    await call(deps, { action: 'samples', voice: 'cmn-TW-Studio-A', words: ['了'] });
    expect(deps.synthesize).toHaveBeenCalledWith('cmn-TW-Standard-A', '了');
  });

  it('a word that fails gives no audio and its characters back', async () => {
    const deps = makeDeps({ synthesize: vi.fn(async () => { throw new Error('x'); }) });
    const body = await (await call(deps, { action: 'samples', words: ['了'] })).json();
    expect(body.samples).toEqual([{ word: '了', audio_base64: null }]);
    expect(deps.releaseCharacters).toHaveBeenCalledWith(1);
  });

  it('E02-REQ-65: stops at the monthly limit', async () => {
    const deps = makeDeps({ reserveCharacters: vi.fn(async () => false) });
    const res = await call(deps, { action: 'samples', words: ['了'] });
    expect(res.status).toBe(429);
    expect(deps.synthesize).not.toHaveBeenCalled();
  });

  it('refuses learners, a missing token and bad requests', async () => {
    expect((await call(makeDeps(), { action: 'voices' }, null)).status).toBe(403);
    expect((await call(makeDeps({}, { ...teacher, role: 'learner' }), { action: 'voices' })).status).toBe(403);
    expect((await call(makeDeps(), { action: 'nope' })).status).toBe(400);
    expect((await call(makeDeps(), { action: 'samples', words: [] })).status).toBe(400);
    expect((await call(makeDeps(), { action: 'samples', words: ['一二三四五六七八九十一二三'] })).status).toBe(400);
    expect((await call(makeDeps(), { action: 'samples', words: Array.from({ length: 41 }, () => '了') })).status).toBe(400);
  });
});
