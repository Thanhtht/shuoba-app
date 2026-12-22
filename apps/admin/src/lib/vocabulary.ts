// Pasting, splitting and checking a word list before it is saved (E02-REQ-38..42). Pure functions: the screen shows the
// result, the server (`save_vocabulary`) checks the red rules again.
import { useEffect, useState } from 'react';
import type { WordInput } from './api.ts';

const HAN = /[\u3400-\u4dbf\u4e00-\u9fff]/u;
const TONE_MARKS = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/iu;
const VOWELS = 'aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ';
// One pinyin syllable: an optional initial, the vowels, and a final n or ng (or r in "er") that is not the start of the next syllable.
const SYLLABLE = new RegExp(`(?:[zcs]h|[bpmfdtnlgkhjqxrzcsyw])?[${VOWELS}]+(?:(?:ng|n|r)(?![${VOWELS}]))?`, 'giu');

/**
 * Splits pasted text into words. A line copied from Excel has tabs between the cells; a typed line uses `|`.
 * Blank lines are skipped. A part that is missing stays empty, so the row is marked red instead of being lost.
 * More than three parts: the rest belongs to the meaning.
 */
export function parseWordList(text: string): WordInput[] {
  return text
    .split(/\r\n|\r|\n/)
    .filter((line) => line.trim() !== '')
    .map((line) => {
      const parts = (line.includes('\t') ? line.split('\t') : line.split('|')).map((p) => p.trim());
      return { hanzi: parts[0] ?? '', pinyin: parts[1] ?? '', meaning: parts.slice(2).filter((p) => p !== '').join(' | ') };
    });
}

export function hasHan(text: string): boolean {
  return HAN.test(text);
}

export function countHan(text: string): number {
  return Array.from(text).filter((ch) => HAN.test(ch)).length;
}

/** Number of pinyin syllables, or null when the text is not plain pinyin (then no count is compared). */
export function countSyllables(pinyin: string): number | null {
  let total = 0;
  for (const token of pinyin.trim().split(/[\s'’\-·]+/u).filter((t) => t !== '')) {
    const found = token.match(SYLLABLE);
    if (!found || found.join('').toLowerCase() !== token.toLowerCase()) return null;
    total += found.length;
  }
  return total;
}

export type RedReason = 'missingHanzi' | 'missingPinyin' | 'missingMeaning' | 'noHan';
export type YellowReason = 'repeated' | 'inLesson' | 'noTone' | 'countMismatch' | 'traditional';

export interface RowCheck {
  red: RedReason[];
  yellow: YellowReason[];
  /** The Traditional-only characters found, for the reminder text. */
  traditional: string[];
}

/**
 * Checks every row (E02-REQ-40..42). Red blocks saving; yellow only warns.
 * `isTraditionalOnly(ch)` is true for a character that only exists in Traditional script (E02-REQ-42).
 */
export function checkRows(rows: WordInput[], inLesson: ReadonlySet<string>, isTraditionalOnly: (ch: string) => boolean): RowCheck[] {
  const seen = new Set<string>();
  return rows.map((row) => {
    const hanzi = row.hanzi.trim();
    const pinyin = row.pinyin.trim();
    const red: RedReason[] = [];
    const yellow: YellowReason[] = [];
    if (hanzi === '') red.push('missingHanzi');
    else if (!hasHan(hanzi)) red.push('noHan');
    if (pinyin === '') red.push('missingPinyin');
    if (row.meaning.trim() === '') red.push('missingMeaning');
    if (hanzi !== '') {
      if (seen.has(hanzi)) yellow.push('repeated');
      else if (inLesson.has(hanzi)) yellow.push('inLesson');
      seen.add(hanzi);
    }
    if (pinyin !== '' && !TONE_MARKS.test(pinyin)) yellow.push('noTone');
    if (pinyin !== '' && hasHan(hanzi)) {
      const syllables = countSyllables(pinyin);
      if (syllables !== null && syllables !== countHan(hanzi)) yellow.push('countMismatch');
    }
    const traditional = [...new Set(Array.from(hanzi).filter((ch) => HAN.test(ch) && isTraditionalOnly(ch)))];
    if (traditional.length > 0) yellow.push('traditional');
    return { red, yellow, traditional };
  });
}

type CharTest = (ch: string) => boolean;
let loaded: CharTest | undefined;
let loading: Promise<CharTest> | undefined;

/** Loads the conversion table once (about 100 KB, only on the lesson page) and answers per character. */
export function loadTraditionalTest(): Promise<CharTest> {
  loading ??= import('opencc-js/t2cn').then(({ Converter }) => {
    const toSimplified = Converter({ from: 'tw', to: 'cn' });
    loaded = (ch: string) => toSimplified(ch) !== ch;
    return loaded;
  });
  return loading;
}

/** React hook: the Traditional-only test, which starts as "none" until the table is loaded. */
export function useTraditionalTest(): CharTest {
  const [test, setTest] = useState<CharTest>(() => loaded ?? (() => false));
  useEffect(() => {
    let cancelled = false;
    void loadTraditionalTest().then((fn) => {
      if (!cancelled) setTest(() => fn);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return test;
}
