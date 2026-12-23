import { describe, expect, it } from 'vitest';
import { checkRows, countSyllables, loadTraditionalTest, parseWordList } from './lib/vocabulary.ts';

const none = () => false;

describe('parseWordList (E02-REQ-38)', () => {
  it('splits 20 lines with | into 20 words', () => {
    const text = Array.from({ length: 20 }, (_, i) => `词${i}|cí${i}|nghĩa ${i}`).join('\n');
    const rows = parseWordList(text);
    expect(rows).toHaveLength(20);
    expect(rows[3]).toEqual({ hanzi: '词3', pinyin: 'cí3', meaning: 'nghĩa 3' });
  });
  it('splits the same 20 rows copied from Excel (tabs, Windows line ends)', () => {
    const text = Array.from({ length: 20 }, (_, i) => `词${i}\tcí${i}\tnghĩa ${i}`).join('\r\n') + '\r\n';
    expect(parseWordList(text)).toHaveLength(20);
  });
  it('trims, skips blank lines, and keeps a row with a missing part so it can be shown red', () => {
    expect(parseWordList('  请假 | qǐngjià | xin nghỉ \n\n生病|shēngbìng')).toEqual([
      { hanzi: '请假', pinyin: 'qǐngjià', meaning: 'xin nghỉ' },
      { hanzi: '生病', pinyin: 'shēngbìng', meaning: '' },
    ]);
  });
  it('keeps extra parts in the meaning', () => {
    expect(parseWordList('好|hǎo|tốt|giỏi')[0]?.meaning).toBe('tốt | giỏi');
  });
  it('a meaning that contains a comma is not split', () => {
    expect(parseWordList('好|hǎo|tốt, đẹp')[0]?.meaning).toBe('tốt, đẹp');
  });
});

describe('countSyllables', () => {
  it.each([
    ['qǐngjià', 2], ['shēngbìng', 2], ['míngtiān', 2], ['zhǔguǎn', 2], ['nǐ hǎo', 2], ['xiānggǎng', 2], ['yīnwèi', 2],
    ["xī'ān", 2], ['èr', 1], ['gōngzī', 2], ['ni hao', 2], ['shàngbān', 2], ['lǜsè', 2],
  ])('%s has %i syllables', (pinyin, n) => expect(countSyllables(pinyin)).toBe(n));
  it('returns null for text that is not pinyin', () => {
    expect(countSyllables('ni3 hao3')).toBeNull();
    expect(countSyllables('xin chào!')).toBeNull();
  });
});

describe('checkRows (E02-REQ-40..42)', () => {
  const row = (hanzi: string, pinyin: string, meaning = 'x') => ({ hanzi, pinyin, meaning });

  it('E02-REQ-40: a missing part, and Hán tự without a Chinese character, are red', () => {
    const [a, b, c] = checkRows([row('请假', 'qǐngjià', ''), row('abc', 'abc'), row('', 'x')], new Set(), none);
    expect(a?.red).toEqual(['missingMeaning']);
    expect(b?.red).toEqual(['noHan']);
    expect(c?.red).toContain('missingHanzi');
  });
  it('a good row has no problem', () => {
    expect(checkRows([row('请假', 'qǐngjià')], new Set(), none)).toEqual([{ red: [], yellow: [], traditional: [] }]);
  });
  it('E02-REQ-41: no tone marks, unequal counts and a repeated word are yellow, not red', () => {
    const [noTone, mismatch, first, repeat] = checkRows(
      [row('你好', 'ni hao'), row('你好', 'nǐ'), row('明天', 'míngtiān'), row('明天', 'míngtiān')],
      new Set(),
      none,
    );
    expect(noTone?.yellow).toContain('noTone');
    expect(noTone?.red).toEqual([]);
    expect(mismatch?.yellow).toEqual(['repeated', 'countMismatch']);
    expect(first?.yellow).toEqual([]);
    expect(repeat?.yellow).toEqual(['repeated']);
  });
  it('a word already in the lesson is yellow with its own reason', () => {
    expect(checkRows([row('请假', 'qǐngjià')], new Set(['请假']), none)[0]?.yellow).toEqual(['inLesson']);
  });
  it('E02-REQ-42: a Traditional-only character is yellow and names the character', async () => {
    const isTraditional = await loadTraditionalTest();
    const [trad, simple] = checkRows([row('請假', 'qǐngjià'), row('请假', 'qǐngjià')], new Set(), isTraditional);
    expect(trad?.yellow).toEqual(['traditional']);
    expect(trad?.traditional).toEqual(['請']);
    expect(trad?.red).toEqual([]);
    expect(simple?.yellow).toEqual([]);
  });
  it('the real converter knows common cases', async () => {
    const t = await loadTraditionalTest();
    expect(['請', '後', '發', '麵'].every(t)).toBe(true);
    expect(['请', '后', '发', '面', '你', '好', '台'].some(t)).toBe(false);
  });
});
