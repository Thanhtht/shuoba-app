import { handleVoiceCheck } from './handler.ts';
import { authenticateCaller, serviceClient } from '../_shared/supabase.ts';
import { listTaiwanVoices, readTtsConfig, synthesizeMp3 } from '../_shared/google-tts.ts';
import { toTraditional } from '../_shared/traditional.ts';

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

const db = serviceClient();

function apiKey(): string {
  const key = Deno.env.get('GOOGLE_TTS_API_KEY');
  if (!key) throw new Error('GOOGLE_TTS_API_KEY is not set');
  return key;
}

Deno.serve((req) =>
  handleVoiceCheck(req, {
    config: readTtsConfig((name) => Deno.env.get(name)),
    authenticate: (token) => authenticateCaller(db, token),
    listVoices: () => listTaiwanVoices((url, init) => fetch(url, init), apiKey()),
    async reserveCharacters(count, limit) {
      const { data, error } = await db.rpc('tts_reserve_characters', { p_chars: count, p_limit: limit });
      if (error) throw new Error(`usage count failed: ${error.code ?? 'unknown'}`);
      return data === true;
    },
    async releaseCharacters(count) {
      await db.rpc('tts_release_characters', { p_chars: count });
    },
    toTraditional,
    synthesize: (voice, text) => synthesizeMp3((url, init) => fetch(url, init), apiKey(), voice, text),
  }),
);
