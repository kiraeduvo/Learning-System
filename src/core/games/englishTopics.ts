// 英文主题：动物、水果和食物、身体、日常东西、大自然和交通（用 emoji 当图）
// （先放一个简单可用的版本；完整版由负责这个游戏的 agent 完成）

import { pick, type Rng } from '../rng'
import type { Difficulty } from '../types'
import type { SpeakQuestion } from './english'

type TopicSkill = 'engAnimals' | 'engFood' | 'engBody' | 'engThings' | 'engNature'

/** 先放几个字，agent 会补到每个主题十几个 */
const STUB: Record<TopicSkill, { word: string; emoji: string; article: string }[]> = {
  engAnimals: [
    { word: 'dog', emoji: '🐶', article: 'a' },
    { word: 'cow', emoji: '🐮', article: 'a' },
    { word: 'pig', emoji: '🐷', article: 'a' },
  ],
  engFood: [
    { word: 'banana', emoji: '🍌', article: 'a' },
    { word: 'egg', emoji: '🥚', article: 'an' },
  ],
  engBody: [
    { word: 'nose', emoji: '👃', article: 'a' },
    { word: 'hand', emoji: '✋', article: 'a' },
  ],
  engThings: [
    { word: 'book', emoji: '📕', article: 'a' },
    { word: 'hat', emoji: '🎩', article: 'a' },
  ],
  engNature: [
    { word: 'sun', emoji: '☀️', article: 'the' },
    { word: 'bus', emoji: '🚌', article: 'a' },
  ],
}

export function englishTopicQuestion(skill: TopicSkill, d: Difficulty, rng: Rng): SpeakQuestion {
  const w = pick(rng, STUB[skill])
  const model = `It's ${w.article} ${w.word}`
  return {
    engine: 'speak',
    skill,
    difficulty: d,
    voiceLang: 'en',
    mode: 'repeat',
    signature: `${skill}:repeat:${w.word}`,
    prompt: { key: 'enRepeat', model, word: w.word },
    item: { kind: 'star' },
    emoji: w.emoji,
    count: 1,
    word: w.word,
    model,
    accept: [w.word, `${w.word}s`],
  }
}
