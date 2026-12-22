// Google Cloud Text-to-Speech over its REST API (AD-8). The key comes from the function environment only (AD-3); it is
// sent in a header, never in a URL, and never logged. `fetcher` is injected so tests call no network.
export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

const ENDPOINT = 'https://texttospeech.googleapis.com/v1';
export const LANGUAGE_CODE = 'cmn-TW';
export const DEFAULT_VOICE = 'cmn-TW-Standard-A';
export const DEFAULT_MONTHLY_CHARACTER_LIMIT = 200_000;
const TIMEOUT_MS = 20_000;

export interface TtsConfig {
  /** Voice name, for example `cmn-TW-Standard-A`. Only Standard and WaveNet voices keep the free 4 million characters. */
  voice: string;
  /** AD-33: the project's own hard limit of characters per calendar month. */
  monthlyLimit: number;
  /** Fallback of the E02 design when the voice misreads Simplified text: convert to Traditional before the call. */
  convertToTraditional: boolean;
}

/** Reads the settings. A missing or bad number falls back to the safe default, never to "no limit". */
export function readTtsConfig(get: (name: string) => string | undefined): TtsConfig {
  const limit = Number(get('TTS_MONTHLY_CHARACTER_LIMIT'));
  return {
    voice: get('TTS_VOICE_NAME')?.trim() || DEFAULT_VOICE,
    monthlyLimit: Number.isInteger(limit) && limit >= 0 && get('TTS_MONTHLY_CHARACTER_LIMIT')?.trim() ? limit : DEFAULT_MONTHLY_CHARACTER_LIMIT,
    convertToTraditional: get('TTS_CONVERT_TO_TRADITIONAL')?.trim().toLowerCase() === 'true',
  };
}

/** Number of characters Google counts for this text. */
export function characterCount(text: string): number {
  return Array.from(text).length;
}

function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function timeoutSignal(): AbortSignal {
  return AbortSignal.timeout(TIMEOUT_MS);
}

/** One MP3 for one text. Throws when Google refuses, answers without audio or does not answer in time. */
export async function synthesizeMp3(fetcher: Fetcher, apiKey: string, voice: string, text: string): Promise<Uint8Array> {
  const response = await fetcher(`${ENDPOINT}/text:synthesize`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey },
    body: JSON.stringify({
      input: { text },
      voice: { languageCode: LANGUAGE_CODE, name: voice },
      audioConfig: { audioEncoding: 'MP3' },
    }),
    signal: timeoutSignal(),
  });
  if (!response.ok) throw new Error(`google status ${response.status}`);
  const body = (await response.json()) as { audioContent?: unknown };
  if (typeof body.audioContent !== 'string' || body.audioContent === '') throw new Error('google answered without audio');
  return decodeBase64(body.audioContent);
}

export interface VoiceInfo {
  name: string;
  gender: string;
  kind: 'Standard' | 'WaveNet' | 'Other';
}

/** The Mandarin (Taiwan) voices Google offers today (TQ-1). */
export async function listTaiwanVoices(fetcher: Fetcher, apiKey: string): Promise<VoiceInfo[]> {
  const response = await fetcher(`${ENDPOINT}/voices?languageCode=${LANGUAGE_CODE}`, {
    method: 'GET',
    headers: { 'X-Goog-Api-Key': apiKey },
    signal: timeoutSignal(),
  });
  if (!response.ok) throw new Error(`google status ${response.status}`);
  const body = (await response.json()) as { voices?: { name?: string; ssmlGender?: string }[] };
  return (body.voices ?? [])
    .filter((v): v is { name: string; ssmlGender?: string } => typeof v.name === 'string' && v.name.startsWith(`${LANGUAGE_CODE}-`))
    .map((v): VoiceInfo => ({
      name: v.name,
      gender: v.ssmlGender ?? 'SSML_VOICE_GENDER_UNSPECIFIED',
      kind: v.name.includes('-Standard-') ? 'Standard' : v.name.includes('-Wavenet-') ? 'WaveNet' : 'Other',
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
