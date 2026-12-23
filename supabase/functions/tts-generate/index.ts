import { handleTtsGenerate, type WordRecord } from './handler.ts';
import { authenticateCaller, serviceClient } from '../_shared/supabase.ts';
import { readTtsConfig, synthesizeMp3 } from '../_shared/google-tts.ts';
import { toTraditional } from '../_shared/traditional.ts';

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

const db = serviceClient();
const BUCKET = 'lesson-audio';

Deno.serve((req) =>
  handleTtsGenerate(req, {
    config: readTtsConfig((name) => Deno.env.get(name)),
    authenticate: (token) => authenticateCaller(db, token),
    async loadWords(centerId, ids) {
      const { data, error } = await db
        .from('vocabulary_items')
        .select('id, center_id, lesson_id, hanzi, audio_status, audio_source')
        .eq('center_id', centerId)
        .in('id', ids);
      if (error) throw new Error(`words read failed: ${error.code ?? 'unknown'}`);
      return (data ?? []) as WordRecord[];
    },
    async reserveCharacters(count, limit) {
      const { data, error } = await db.rpc('tts_reserve_characters', { p_chars: count, p_limit: limit });
      if (error) throw new Error(`usage count failed: ${error.code ?? 'unknown'}`);
      return data === true;
    },
    async releaseCharacters(count) {
      await db.rpc('tts_release_characters', { p_chars: count });
    },
    toTraditional,
    async synthesize(voice, text) {
      const key = Deno.env.get('GOOGLE_TTS_API_KEY');
      if (!key) throw new Error('GOOGLE_TTS_API_KEY is not set');
      return synthesizeMp3((url, init) => fetch(url, init), key, voice, text);
    },
    async storeFile(path, bytes) {
      const { error } = await db.storage.from(BUCKET).upload(path, bytes, { contentType: 'audio/mpeg', upsert: false });
      if (error) throw new Error('audio store failed');
    },
    async removeFile(path) {
      await db.storage.from(BUCKET).remove([path]);
    },
    async setGeneratedAudio(id, expectedHanzi, path) {
      const { data, error } = await db.rpc('vocabulary_store_generated_audio', { p_id: id, p_expected_hanzi: expectedHanzi, p_path: path });
      if (error) throw new Error(`audio save failed: ${error.code ?? 'unknown'}`);
      return data === true;
    },
    async markFailed(id, expectedHanzi) {
      await db.rpc('vocabulary_mark_failed', { p_id: id, p_expected_hanzi: expectedHanzi });
    },
    newId: () => crypto.randomUUID(),
  }),
);
