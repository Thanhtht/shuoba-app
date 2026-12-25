// Word review rounds (E03-REQ-48..55, AD-40). Pure functions: a round lives on the phone and nothing is stored.
import type { ReviewWordRow } from '@shuoba/shared';

/** E03-REQ-49: a round holds up to 20 words. */
export const ROUND_SIZE = 20;

/** Two rows with the same characters, pinyin and meaning count as one word (AD-40). The first row wins, unless a later one has audio. */
export function dedupeWords(words: ReviewWordRow[]): ReviewWordRow[] {
  const byKey = new Map<string, ReviewWordRow>();
  for (const word of words) {
    const key = `${word.hanzi}\u0000${word.pinyin}\u0000${word.meaning}`;
    const kept = byKey.get(key);
    if (!kept || (kept.audio_status !== 'ready' && word.audio_status === 'ready')) byKey.set(key, word);
  }
  return [...byKey.values()];
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/**
 * E03-REQ-49 and AD-40: up to 20 random words, the words not yet shown in this visit first. Words of the round join `seen`,
 * so "Ôn lượt nữa" brings the others before any repeat.
 */
export function buildRound(
  words: ReviewWordRow[],
  seen: Set<string>,
  random: () => number = Math.random,
  size: number = ROUND_SIZE,
): ReviewWordRow[] {
  const unseen = shuffle(
    words.filter((w) => !seen.has(w.id)),
    random,
  );
  const picked = unseen.slice(0, size);
  if (picked.length < size) {
    const again = shuffle(
      words.filter((w) => seen.has(w.id)),
      random,
    );
    picked.push(...again.slice(0, size - picked.length));
  }
  for (const word of picked) seen.add(word.id);
  return picked;
}
