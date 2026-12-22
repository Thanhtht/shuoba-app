// The sample list of the voice check (E02-REQ-52, arch-epic "AI and probabilistic boundaries"): Simplified words whose
// reading depends on context (了 长 行 还 得 乐 重 觉), characters that stand for two Traditional ones (发 后 干 面),
// and everyday factory words. `reading` is what a correct voice says.
export interface VoiceCheckWord {
  hanzi: string;
  reading: string;
}

export const VOICE_CHECK_WORDS: readonly VoiceCheckWord[] = [
  { hanzi: '了解', reading: 'liǎojiě' },
  { hanzi: '看了', reading: 'kàn le' },
  { hanzi: '长大', reading: 'zhǎngdà' },
  { hanzi: '很长', reading: 'hěn cháng' },
  { hanzi: '银行', reading: 'yínháng' },
  { hanzi: '行不行', reading: 'xíng bu xíng' },
  { hanzi: '还有', reading: 'hái yǒu' },
  { hanzi: '还钱', reading: 'huán qián' },
  { hanzi: '得到', reading: 'dédào' },
  { hanzi: '跑得快', reading: 'pǎo de kuài' },
  { hanzi: '我得走', reading: 'wǒ děi zǒu' },
  { hanzi: '快乐', reading: 'kuàilè' },
  { hanzi: '音乐', reading: 'yīnyuè' },
  { hanzi: '重要', reading: 'zhòngyào' },
  { hanzi: '重新', reading: 'chóngxīn' },
  { hanzi: '觉得', reading: 'juéde' },
  { hanzi: '睡觉', reading: 'shuìjiào' },
  { hanzi: '头发', reading: 'tóufa' },
  { hanzi: '发现', reading: 'fāxiàn' },
  { hanzi: '后面', reading: 'hòumiàn' },
  { hanzi: '皇后', reading: 'huánghòu' },
  { hanzi: '干净', reading: 'gānjìng' },
  { hanzi: '干部', reading: 'gànbù' },
  { hanzi: '面条', reading: 'miàntiáo' },
  { hanzi: '请假', reading: 'qǐngjià' },
  { hanzi: '主管', reading: 'zhǔguǎn' },
  { hanzi: '加班', reading: 'jiābān' },
  { hanzi: '工资', reading: 'gōngzī' },
  { hanzi: '上班', reading: 'shàngbān' },
  { hanzi: '明天见', reading: 'míngtiān jiàn' },
];
