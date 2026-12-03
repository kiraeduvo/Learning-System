// 英文主题：动物、水果和食物、身体、日常东西、大自然和交通（用 emoji 当图，字在 englishWords.ts）
//
// 难度 1：听了以后点图（Where is the dog?）——三张图，不用麦克风，先听得懂
// 难度 2：跟着说（It's a dog. Can you say dog?），简单的字
// 难度 3：回答问题（What's this?），这个主题全部的字
// 题目永远用英文读（voiceLang: 'en'）。

import { pick, sample, shuffle, type Rng } from '../rng'
import { itIs } from '../english'
import { easyTopicWords, TOPIC_WORDS, type TopicSkill } from '../englishWords'
import type { Difficulty } from '../types'
import type { SpeakChoice, SpeakQuestion } from './english'

export type { TopicSkill }

/** 难度 1 一次给几张图 */
export const CHOICE_COUNT = 3

export function englishTopicQuestion(skill: TopicSkill, d: Difficulty, rng: Rng): SpeakQuestion {
  const mode: SpeakQuestion['mode'] = d === 1 ? 'choose' : d === 2 ? 'repeat' : 'answer'
  const easy = easyTopicWords(skill)
  const w = pick(rng, mode === 'answer' ? TOPIC_WORDS[skill] : easy)
  const model = itIs(w.word, w.article)
  const base = {
    engine: 'speak' as const,
    skill,
    difficulty: d,
    voiceLang: 'en' as const,
    mode,
    // 只看字，不看另外两张图：同一个字最近出过就换一个
    signature: `${skill}:${mode}:${w.word}`,
    // 用 emoji 当图，item 用不到
    item: { kind: 'star' as const },
    emoji: w.emoji,
    count: 1,
    word: w.word,
    model,
    accept: w.accept,
  }

  if (mode === 'choose') {
    const others = sample(
      rng,
      easy.filter((o) => o.word !== w.word),
      CHOICE_COUNT - 1,
    )
    const choices: SpeakChoice[] = shuffle(rng, [w, ...others]).map((c) => ({
      word: c.word,
      emoji: c.emoji,
      article: c.article,
    }))
    return { ...base, prompt: { key: 'enFind', word: w.word }, choices }
  }

  return {
    ...base,
    prompt: mode === 'repeat' ? { key: 'enRepeat', model, word: w.word } : { key: 'enWhatIs' },
  }
}
