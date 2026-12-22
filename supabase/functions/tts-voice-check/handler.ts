// tts-voice-check: lets a teacher listen to the configured voice before real words are made (E02-REQ-52, TQ-1, TQ-2).
// `voices` lists the Taiwan voices; `samples` returns one MP3 per sample word. Samples count toward the monthly limit.
import { bearerToken, errorResponse, jsonResponse, logEvent, preflight, readJsonObject } from '../_shared/http.ts';
import { isAdminRole, type AccountRecord } from '../_shared/accounts.ts';
import { characterCount, type TtsConfig, type VoiceInfo } from '../_shared/google-tts.ts';

export interface VoiceCheckDeps {
  config: TtsConfig;
  authenticate(accessToken: string): Promise<AccountRecord | null>;
  listVoices(): Promise<VoiceInfo[]>;
  reserveCharacters(count: number, limit: number): Promise<boolean>;
  releaseCharacters(count: number): Promise<void>;
  toTraditional(text: string): Promise<string>;
  synthesize(voice: string, text: string): Promise<Uint8Array>;
}

const MAX_SAMPLES = 40;
const MAX_SAMPLE_LENGTH = 12;

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export async function handleVoiceCheck(req: Request, deps: VoiceCheckDeps): Promise<Response> {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('BAD_REQUEST');
  const token = bearerToken(req);
  if (!token) return errorResponse('FORBIDDEN');

  try {
    const caller = await deps.authenticate(token);
    if (!caller || caller.status !== 'active' || !isAdminRole(caller.role)) return errorResponse('FORBIDDEN');
    const body = await readJsonObject(req);
    if (!body) return errorResponse('BAD_REQUEST');

    if (body.action === 'voices') {
      return jsonResponse(200, { voices: await deps.listVoices(), current_voice: deps.config.voice, convert_to_traditional: deps.config.convertToTraditional });
    }

    if (body.action === 'samples') {
      const words = body.words;
      if (!Array.isArray(words) || words.length < 1 || words.length > MAX_SAMPLES
          || !words.every((w) => typeof w === 'string' && w.trim() !== '' && Array.from(w).length <= MAX_SAMPLE_LENGTH)) {
        return errorResponse('BAD_REQUEST');
      }
      const voice = typeof body.voice === 'string' && /^cmn-TW-(Standard|Wavenet)-[A-Z]$/.test(body.voice) ? body.voice : deps.config.voice;
      const convert = typeof body.convert_to_traditional === 'boolean' ? body.convert_to_traditional : deps.config.convertToTraditional;
      const texts = await Promise.all((words as string[]).map((w) => (convert ? deps.toTraditional(w.trim()) : Promise.resolve(w.trim()))));
      const total = texts.reduce((sum, t) => sum + characterCount(t), 0);
      if (!(await deps.reserveCharacters(total, deps.config.monthlyLimit))) return errorResponse('TTS_LIMIT_REACHED');

      const samples: { word: string; audio_base64: string | null }[] = [];
      let refunded = 0;
      for (let i = 0; i < texts.length; i += 1) {
        try {
          samples.push({ word: (words as string[])[i] as string, audio_base64: toBase64(await deps.synthesize(voice, texts[i] as string)) });
        } catch {
          samples.push({ word: (words as string[])[i] as string, audio_base64: null });
          refunded += characterCount(texts[i] as string);
        }
      }
      if (refunded > 0) await deps.releaseCharacters(refunded).catch(() => undefined);
      logEvent('tts-voice-check.samples', { center_id: caller.center_id, words: samples.length, failed: samples.filter((s) => !s.audio_base64).length });
      return jsonResponse(200, { voice, convert_to_traditional: convert, samples });
    }

    return errorResponse('BAD_REQUEST');
  } catch (error) {
    logEvent('tts-voice-check.failed', { reason: error instanceof Error ? error.message : 'unknown' });
    return errorResponse('INTERNAL_ERROR');
  }
}
