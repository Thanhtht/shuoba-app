import { describe, expect, it, vi } from 'vitest';
import { characterCount, listTaiwanVoices, readTtsConfig, synthesizeMp3 } from './google-tts.ts';

describe('readTtsConfig', () => {
  it('uses safe defaults, including the 200,000 character limit (AD-33)', () => {
    expect(readTtsConfig(() => undefined)).toEqual({ voice: 'cmn-TW-Standard-A', monthlyLimit: 200_000, convertToTraditional: false });
  });
  it('reads the settings', () => {
    const env: Record<string, string> = { TTS_VOICE_NAME: 'cmn-TW-Wavenet-A', TTS_MONTHLY_CHARACTER_LIMIT: '5', TTS_CONVERT_TO_TRADITIONAL: 'TRUE' };
    expect(readTtsConfig((n) => env[n])).toEqual({ voice: 'cmn-TW-Wavenet-A', monthlyLimit: 5, convertToTraditional: true });
  });
  it('a bad limit falls back to the default, never to "no limit"', () => {
    for (const bad of ['', 'abc', '-3', '1.5']) {
      expect(readTtsConfig((n) => (n === 'TTS_MONTHLY_CHARACTER_LIMIT' ? bad : undefined)).monthlyLimit).toBe(200_000);
    }
  });
});

describe('google calls', () => {
  it('sends the key in a header, not in the URL, and decodes the audio', async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ audioContent: 'AQID' }), { status: 200 }));
    const bytes = await synthesizeMp3(fetcher, 'KEY', 'cmn-TW-Standard-A', '你好');
    expect([...bytes]).toEqual([1, 2, 3]);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).not.toContain('KEY');
    expect((init.headers as Record<string, string>)['X-Goog-Api-Key']).toBe('KEY');
    expect(JSON.parse(init.body as string)).toMatchObject({ input: { text: '你好' }, voice: { languageCode: 'cmn-TW', name: 'cmn-TW-Standard-A' }, audioConfig: { audioEncoding: 'MP3' } });
  });
  it('throws without the key in the message when Google refuses or sends no audio', async () => {
    await expect(synthesizeMp3(async () => new Response('{}', { status: 403 }), 'KEY', 'v', 'x')).rejects.toThrow('google status 403');
    await expect(synthesizeMp3(async () => new Response('{}', { status: 200 }), 'KEY', 'v', 'x')).rejects.toThrow('without audio');
  });
  it('lists only Taiwan voices, sorted, with their kind', async () => {
    const fetcher = async () => new Response(JSON.stringify({ voices: [
      { name: 'cmn-TW-Wavenet-B', ssmlGender: 'MALE' }, { name: 'cmn-TW-Standard-A', ssmlGender: 'FEMALE' }, { name: 'cmn-CN-Standard-A' }, { name: 'cmn-TW-Studio-A' },
    ] }), { status: 200 });
    expect(await listTaiwanVoices(fetcher, 'KEY')).toEqual([
      { name: 'cmn-TW-Standard-A', gender: 'FEMALE', kind: 'Standard' },
      { name: 'cmn-TW-Studio-A', gender: 'SSML_VOICE_GENDER_UNSPECIFIED', kind: 'Other' },
      { name: 'cmn-TW-Wavenet-B', gender: 'MALE', kind: 'WaveNet' },
    ]);
  });
  it('counts characters, not bytes', () => {
    expect(characterCount('请假')).toBe(2);
  });
});
