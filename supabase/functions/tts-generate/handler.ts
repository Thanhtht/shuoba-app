// tts-generate: makes the audio of vocabulary words with the configured Google Taiwan voice (E02-REQ-46..48, 65; AD-8, AD-33).
// Words are saved before this runs, so a failure never loses a word. Own center only (AD-17).
import { bearerToken, errorResponse, jsonResponse, logEvent, preflight, readJsonObject } from '../_shared/http.ts';
import { isAdminRole, type AccountRecord } from '../_shared/accounts.ts';
import { characterCount, type TtsConfig } from '../_shared/google-tts.ts';

export interface WordRecord {
  id: string;
  center_id: string;
  lesson_id: string;
  hanzi: string;
  audio_status: 'pending' | 'ready' | 'failed';
  audio_source: 'generated' | 'recorded' | null;
}

export interface TtsDeps {
  config: TtsConfig;
  authenticate(accessToken: string): Promise<AccountRecord | null>;
  /** The words of this center among `ids`. */
  loadWords(centerId: string, ids: string[]): Promise<WordRecord[]>;
  /** Counts characters for this month; false when the request would pass the monthly limit (AD-33). */
  reserveCharacters(count: number, limit: number): Promise<boolean>;
  releaseCharacters(count: number): Promise<void>;
  /** Converts Simplified text to Traditional (fallback of the voice check). Called only when the setting is on. */
  toTraditional(text: string): Promise<string>;
  /** One MP3 from Google. Throws on any failure. */
  synthesize(voice: string, text: string): Promise<Uint8Array>;
  storeFile(path: string, bytes: Uint8Array): Promise<void>;
  removeFile(path: string): Promise<void>;
  /** Saves the file on the word only if its characters are unchanged and no recording exists. */
  setGeneratedAudio(id: string, expectedHanzi: string, path: string): Promise<boolean>;
  markFailed(id: string, expectedHanzi: string): Promise<void>;
  newId(): string;
}

export type WordResult = 'ready' | 'failed' | 'pending';

const MAX_WORDS = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function handleTtsGenerate(req: Request, deps: TtsDeps): Promise<Response> {
  if (req.method === 'OPTIONS') return preflight();
  if (req.method !== 'POST') return errorResponse('BAD_REQUEST');
  const token = bearerToken(req);
  if (!token) return errorResponse('FORBIDDEN');

  try {
    const caller = await deps.authenticate(token);
    if (!caller || caller.status !== 'active' || !isAdminRole(caller.role)) return errorResponse('FORBIDDEN');

    const body = await readJsonObject(req);
    const ids = body?.vocabulary_item_ids;
    if (!Array.isArray(ids) || ids.length < 1 || ids.length > MAX_WORDS || !ids.every((id) => typeof id === 'string' && UUID.test(id))) {
      return errorResponse('BAD_REQUEST');
    }
    const words = await deps.loadWords(caller.center_id, [...new Set(ids as string[])]);
    if (words.length === 0) return errorResponse('NOT_FOUND');

    const results = new Map<string, WordResult>();
    const todo: { word: WordRecord; text: string }[] = [];
    for (const word of words) {
      // A ready word and a recording are left alone (E02-REQ-47, 51).
      if (word.audio_status === 'ready' || word.audio_source === 'recorded') results.set(word.id, 'ready');
      else todo.push({ word, text: deps.config.convertToTraditional ? await deps.toTraditional(word.hanzi) : word.hanzi });
    }

    if (todo.length > 0) {
      const total = todo.reduce((sum, item) => sum + characterCount(item.text), 0);
      if (!(await deps.reserveCharacters(total, deps.config.monthlyLimit))) {
        // E02-REQ-65: the words stay as they are (pending) and nothing goes to Google.
        logEvent('tts-generate.limit_reached', { center_id: caller.center_id, requested: total });
        return errorResponse('TTS_LIMIT_REACHED');
      }
      let refunded = 0;
      for (const { word, text } of todo) {
        let stored: string | undefined;
        try {
          const audio = await deps.synthesize(deps.config.voice, text);
          const path = `${word.center_id}/${word.lesson_id}/${word.id}/${deps.newId()}.mp3`;
          await deps.storeFile(path, audio);
          stored = path;
          const kept = await deps.setGeneratedAudio(word.id, word.hanzi, path);
          if (kept) {
            results.set(word.id, 'ready');
          } else {
            // The word changed or got a recording while Google worked: the new file is not needed.
            await deps.removeFile(path).catch(() => undefined);
            results.set(word.id, 'pending');
          }
        } catch (error) {
          logEvent('tts-generate.word_failed', { reason: error instanceof Error ? error.message : 'unknown' });
          if (stored) await deps.removeFile(stored).catch(() => undefined);
          await deps.markFailed(word.id, word.hanzi).catch(() => undefined);
          results.set(word.id, 'failed');
          refunded += characterCount(text); // a request that failed is not charged
        }
      }
      if (refunded > 0) await deps.releaseCharacters(refunded).catch(() => undefined);
    }

    const list = words.map((w) => ({ id: w.id, status: results.get(w.id) ?? 'pending' }));
    logEvent('tts-generate.succeeded', {
      center_id: caller.center_id,
      words: list.length,
      failed: list.filter((r) => r.status === 'failed').length,
    });
    return jsonResponse(200, { results: list });
  } catch (error) {
    logEvent('tts-generate.failed', { reason: error instanceof Error ? error.message : 'unknown' });
    return errorResponse('INTERNAL_ERROR');
  }
}
