// 英文字母（听了以后点）：
//
// 字母 engLetters：Which one is B? 点对的字母卡。难度 1：A–J 三张；难度 2：A–Z 四张；难度 3：小写 a–z 四张。
//   点对说 B is for bear!；点错说 That's D.
// 开头的字母 engPhonics：Which one starts with B? 点对的图（bear / cat / dog）。
//   点对说 B is for bear!；点错说 That's a cat. Cat starts with C.
// 每个字母一个好认的字（Emoji 12.0 以前的图）。X 没有简单的字是 X 开头的，开头的字母不出 X。

import { shuffle, type Rng } from '../rng'
import type { Difficulty } from '../types'
import type { SpeakChoice, SpeakQuestion } from './english'

export type LetterSkill = 'engLetters' | 'engPhonics'

export interface LetterWord {
  letter: string
  /** 例子（X 是 null） */
  word: string | null
  emoji: string
  article: 'a' | 'an' | 'the' | ''
}

export const LETTERS: LetterWord[] = [
  { letter: 'A', word: 'apple', emoji: '🍎', article: 'an' },
  { letter: 'B', word: 'bear', emoji: '🐻', article: 'a' },
  { letter: 'C', word: 'cat', emoji: '🐱', article: 'a' },
  { letter: 'D', word: 'dog', emoji: '🐶', article: 'a' },
  { letter: 'E', word: 'egg', emoji: '🥚', article: 'an' },
  { letter: 'F', word: 'fish', emoji: '🐟', article: 'a' },
  { letter: 'G', word: 'grapes', emoji: '🍇', article: '' },
  { letter: 'H', word: 'hat', emoji: '🎩', article: 'a' },
  { letter: 'I', word: 'ice cream', emoji: '🍦', article: '' },
  { letter: 'J', word: 'juice', emoji: '🧃', article: '' },
  { letter: 'K', word: 'kite', emoji: '🪁', article: 'a' },
  { letter: 'L', word: 'lion', emoji: '🦁', article: 'a' },
  { letter: 'M', word: 'monkey', emoji: '🐵', article: 'a' },
  { letter: 'N', word: 'nose', emoji: '👃', article: 'a' },
  { letter: 'O', word: 'orange', emoji: '🍊', article: 'an' },
  { letter: 'P', word: 'pig', emoji: '🐷', article: 'a' },
  { letter: 'Q', word: 'queen', emoji: '👸', article: 'a' },
  { letter: 'R', word: 'rabbit', emoji: '🐰', article: 'a' },
  { letter: 'S', word: 'sun', emoji: '☀️', article: 'the' },
  { letter: 'T', word: 'tiger', emoji: '🐯', article: 'a' },
  { letter: 'U', word: 'umbrella', emoji: '☂️', article: 'an' },
  { letter: 'V', word: 'van', emoji: '🚐', article: 'a' },
  { letter: 'W', word: 'watermelon', emoji: '🍉', article: 'a' },
  { letter: 'X', word: null, emoji: '❌', article: '' },
  { letter: 'Y', word: 'yo-yo', emoji: '🪀', article: 'a' },
  { letter: 'Z', word: 'zebra', emoji: '🦓', article: 'a' },
]

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** B is for bear! / X! */
export function letterModel(l: LetterWord): string {
  return l.word ? `${l.letter} is for ${l.word}` : l.letter
}

/** That's a cat. / That's the sun. / That's ice cream. */
export function thatWord(l: LetterWord): string {
  return `That's ${l.article ? `${l.article} ` : ''}${l.word}`
}

function pool(d: Difficulty): LetterWord[] {
  return d === 1 ? LETTERS.slice(0, 10) : LETTERS
}

function letterQuestion(d: Difficulty, rng: Rng): SpeakQuestion {
  const list = pool(d)
  const n = d === 1 ? 3 : 4
  const picks = shuffle(rng, [...list]).slice(0, n)
  const target = picks[0]
  const lower = d === 3
  const show = (l: LetterWord) => (lower ? l.letter.toLowerCase() : l.letter)
  const choices: SpeakChoice[] = shuffle(rng, picks).map((l) => ({
    word: l.letter,
    emoji: '',
    letter: show(l),
    that: `That's the letter ${l.letter}`,
  }))
  return {
    engine: 'speak',
    skill: 'engLetters',
    difficulty: d,
    voiceLang: 'en',
    mode: 'choose',
    signature: `engLetters:${target.letter}`,
    prompt: { key: 'enSay', text: `Which one is the letter ${target.letter}?` },
    item: { kind: 'star' },
    emoji: target.emoji,
    count: 1,
    word: target.letter,
    model: letterModel(target),
    accept: [target.letter],
    choices,
  }
}

function phonicsQuestion(d: Difficulty, rng: Rng): SpeakQuestion {
  // 开头的字母：不出 X；三个图的开头字母都不一样
  const list = pool(d).filter((l) => l.word)
  const n = d === 1 ? 3 : 4
  const picks = shuffle(rng, [...list]).slice(0, n)
  const target = picks[0]
  const choices: SpeakChoice[] = shuffle(rng, picks).map((l) => ({
    word: l.word!,
    emoji: l.emoji,
    that: `${thatWord(l)}. ${cap(l.word!)} starts with ${l.letter}`,
  }))
  return {
    engine: 'speak',
    skill: 'engPhonics',
    difficulty: d,
    voiceLang: 'en',
    mode: 'choose',
    signature: `engPhonics:${target.letter}`,
    prompt: { key: 'enSay', text: `Which one starts with ${target.letter}?` },
    item: { kind: 'star' },
    emoji: target.emoji,
    count: 1,
    word: target.word!,
    model: letterModel(target),
    accept: [target.word!],
    choices,
  }
}

export function englishLetterQuestion(skill: LetterSkill, d: Difficulty, rng: Rng): SpeakQuestion {
  return skill === 'engLetters' ? letterQuestion(d, rng) : phonicsQuestion(d, rng)
}
