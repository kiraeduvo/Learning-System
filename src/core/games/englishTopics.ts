// 英文主题：动物、水果、食物、交通工具、运动、身体、日常东西、大自然（字在 englishWords.ts，大部分用 emoji 当图）
//
// 难度 1：听了以后点图（Where is the dog? / 运动：Which one is football?）——三张图，不用麦克风。
//         用这个主题全部的字（每个主题 12–20 个），听多了就认得
// 难度 2：跟着说（It's a dog. Can you say dog?），简单的字
// 难度 3：回答问题（What's this? / 运动：What sport is this?），这个主题全部的字
// 题目永远用英文读（voiceLang: 'en'）。
// 家长区关掉「开口说英文」（speak = false）：每个难度都是听了以后点图，全部的字；难度 1 三张图，之后四张。

import { pick, sample, shuffle, type Rng } from '../rng'
import { easyTopicWords, findHow, TOPIC_WORDS, topicModel, topicThat, type TopicSkill } from '../englishWords'
import type { Difficulty } from '../types'
import { tapChoiceCount, type SpeakChoice, type SpeakQuestion } from './english'

export type { TopicSkill }

/** 难度 1 一次给几张图 */
export const CHOICE_COUNT = 3

export function englishTopicQuestion(skill: TopicSkill, d: Difficulty, rng: Rng, speak = true): SpeakQuestion {
  const mode: SpeakQuestion['mode'] = !speak || d === 1 ? 'choose' : d === 2 ? 'repeat' : 'answer'
  const all = TOPIC_WORDS[skill]
  const w = pick(rng, mode === 'repeat' ? easyTopicWords(skill) : all)
  const model = topicModel(w)
  const base = {
    engine: 'speak' as const,
    skill,
    difficulty: d,
    voiceLang: 'en' as const,
    mode,
    // 只看字，不看另外两张图：同一个字最近出过就换一个
    signature: `${skill}:${mode}:${w.word}`,
    // 用 emoji（或 app 自己画的图）当图，item 用不到
    item: { kind: 'star' as const },
    emoji: w.emoji,
    ...(w.art ? { art: w.art } : {}),
    count: 1,
    word: w.word,
    model,
    accept: w.accept,
  }

  if (mode === 'choose') {
    const others = sample(
      rng,
      all.filter((o) => o.word !== w.word),
      (speak ? CHOICE_COUNT : tapChoiceCount(d)) - 1,
    )
    const choices: SpeakChoice[] = shuffle(rng, [w, ...others]).map((c) => ({
      word: c.word,
      emoji: c.emoji,
      ...(c.art ? { art: c.art } : {}),
      that: topicThat(c),
    }))
    const how = findHow(skill, w)
    return { ...base, prompt: { key: 'enFind', word: w.word, ...(how ? { how } : {}) }, choices }
  }

  if (mode === 'repeat') return { ...base, prompt: { key: 'enRepeat', model, word: w.word } }
  return { ...base, prompt: skill === 'engSports' ? { key: 'enWhatSport' } : { key: 'enWhatIs' } }
}
