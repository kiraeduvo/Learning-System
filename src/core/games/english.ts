// 看图说英文（英文口语）：说出东西、颜色、数字
//
// 难度 1：跟着说（It's a cat. Can you say cat?）——不用听得懂问题，先敢开口
// 难度 2：回答问题（What's this? / What colour is it? / How many apples?），常见的字
// 难度 3：回答问题，全部的字（数字到 10）
// 题目永远用英文读（voiceLang: 'en'）。
// 英文主题（动物、食物……）的题目在 englishTopics.ts，也用这个题型，多一种"听了以后点图"（choose）。

import { pick, randInt, type Rng } from '../rng'
import { colorWord, EN_NOUNS, nounWord, numberEnWord } from '../english'
import type { BaseQuestion, ColorName, Difficulty, Item, ObjectKind } from '../types'
import { OBJECTS } from './common'
import type { TopicArt } from '../englishWords'

/** 听了以后点图：一张图 */
export interface SpeakChoice {
  word: string
  emoji: string
  /** emoji 没有的东西（durian）用 app 自己画的图 */
  art?: TopicArt
  /** 点错的时候说那一张是什么：That's a cat / That's milk / Those are noodles */
  that: string
}

export interface SpeakQuestion extends BaseQuestion {
  engine: 'speak'
  /** choose：听了以后点图（不用麦克风）；repeat：跟着说；answer：回答问题 */
  mode: 'choose' | 'repeat' | 'answer'
  /** 画面上的东西 */
  item: Item
  /** 有的话用 emoji 当图（取代 item） */
  emoji?: string
  /** 有的话用 app 自己画的图（emoji 没有的东西） */
  art?: TopicArt
  /** 画几个（数字题是几个，其他是 1） */
  count: number
  /** 要说的字（示范用） */
  word: string
  /** 示范的句子：It's a cat / It's red / Three cats */
  model: string
  /** 听到这些就算对 */
  accept: string[]
  /** choose：几张图（不重复，一定有 word 那一张） */
  choices?: SpeakChoice[]
}

/** 简单、常见、发音清楚的东西先学 */
const EASY_NOUNS: ObjectKind[] = ['cat', 'duck', 'fish', 'apple', 'ball', 'car']
const EASY_COLORS: ColorName[] = ['red', 'blue', 'yellow', 'green']
const ALL_COLORS: ColorName[] = ['red', 'blue', 'yellow', 'green', 'purple', 'orange', 'pink']
/** 换颜色还是很自然的东西 */
const COLOR_THINGS: ObjectKind[] = ['ball', 'balloon', 'car', 'flower', 'star']

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

function article(word: string): string {
  return /^[aeiou]/.test(word) ? 'an' : 'a'
}

export function englishQuestion(skill: 'engWords' | 'engColors' | 'engNumbers', d: Difficulty, rng: Rng): SpeakQuestion {
  const mode: SpeakQuestion['mode'] = d === 1 ? 'repeat' : 'answer'
  const base = { engine: 'speak' as const, skill, difficulty: d, voiceLang: 'en' as const, mode }

  if (skill === 'engWords') {
    const kind = pick(rng, d === 3 ? OBJECTS : EASY_NOUNS)
    const w = nounWord(kind)
    const model = `It's ${article(w.word)} ${w.word}`
    return {
      ...base,
      signature: `engWords:${mode}:${kind}`,
      prompt: mode === 'repeat' ? { key: 'enRepeat', model, word: w.word } : { key: 'enWhatIs' },
      item: { kind },
      count: 1,
      word: w.word,
      model,
      accept: w.accept,
    }
  }

  if (skill === 'engColors') {
    const color = pick(rng, d === 3 ? ALL_COLORS : EASY_COLORS)
    const kind = pick(rng, COLOR_THINGS)
    const w = colorWord(color)
    const model = `It's ${color}`
    return {
      ...base,
      signature: `engColors:${mode}:${color}:${kind}`,
      prompt: mode === 'repeat' ? { key: 'enRepeat', model, word: w.word } : { key: 'enWhatColour' },
      item: { kind, color },
      count: 1,
      word: w.word,
      model,
      accept: w.accept,
    }
  }

  // 数字：难度 1 是 1–3，难度 2 是 1–5，难度 3 是 1–10
  const n = randInt(rng, 1, d === 1 ? 3 : d === 2 ? 5 : 10)
  const kind = pick(rng, OBJECTS)
  const w = numberEnWord(n)
  const noun = EN_NOUNS[kind]
  const model = `${cap(w.word)} ${n === 1 ? noun.word : noun.plural}`
  return {
    ...base,
    signature: `engNumbers:${mode}:${n}:${kind}`,
    prompt: mode === 'repeat' ? { key: 'enRepeat', model, word: w.word } : { key: 'enHowMany', kind },
    item: { kind },
    count: n,
    word: w.word,
    model,
    accept: w.accept,
  }
}
