// 小游戏：翻牌配对、戳气球。用已经学过的英文字（每一句都已经录好）。
//
// 翻牌配对：4 对（8 张）同一个主题的图，翻开念 That's a cat.，两张一样就留着。
// 戳气球：念 Which one is red? / Where is the dog? / Which one is three?，戳对的气球。
//   颜色、动物、数字轮流，一次 8 题；4 个气球。

import { numberEnWord } from './english'
import { TOPIC_WORDS, findHow, topicThat, type TopicWord } from './englishWords'
import { promptText } from './i18n'
import { shuffle, type Rng } from './rng'
import type { ColorName } from './types'

export type MiniGameId = 'memory' | 'balloon' | 'race'

export const MEMORY_PAIRS = 4
export const BALLOON_ROUNDS = 8
export const BALLOONS = 4

/** 翻牌的主题（图比较好认的） */
export const MEMORY_TOPICS = ['engAnimals', 'engFruits', 'engFood', 'engVehicles'] as const

export interface MemoryCard {
  /** 第几张（React key） */
  key: number
  word: string
  emoji: string
  art?: TopicWord['art']
  /** 翻开的时候念 */
  say: string
}

export function memoryDeck(rng: Rng, pairs = MEMORY_PAIRS): MemoryCard[] {
  const topic = MEMORY_TOPICS[Math.floor(rng() * MEMORY_TOPICS.length)]
  const words = shuffle(rng, [...TOPIC_WORDS[topic]]).slice(0, pairs)
  const cards = words.flatMap((w) => [0, 1].map(() => ({ word: w.word, emoji: w.emoji, art: w.art, say: `${topicThat(w)}.` })))
  return shuffle(rng, cards).map((c, key) => ({ ...c, key }))
}

const COLORS: ColorName[] = ['red', 'blue', 'yellow', 'green', 'purple', 'orange', 'pink']

export interface Balloon {
  word: string
  color: ColorName
  emoji?: string
  art?: TopicWord['art']
  /** 数字（阿拉伯数字） */
  digit?: number
  /** 戳错的时候念 */
  that: string
}

export interface BalloonRound {
  kind: 'color' | 'animal' | 'number'
  /** 念的问题（英文） */
  ask: string
  word: string
  balloons: Balloon[]
}

function pickColors(rng: Rng, n: number): ColorName[] {
  return shuffle(rng, [...COLORS]).slice(0, n)
}

function colorRound(rng: Rng): BalloonRound {
  const colors = pickColors(rng, BALLOONS)
  const word = colors[0]
  return {
    kind: 'color',
    ask: promptText({ key: 'enFind', word, how: 'which' }, 'en'),
    word,
    balloons: shuffle(rng, colors.map((c) => ({ word: c, color: c, that: `That's ${c}.` }))),
  }
}

function animalRound(rng: Rng): BalloonRound {
  const words = shuffle(rng, TOPIC_WORDS.engAnimals.filter((w) => w.emoji)).slice(0, BALLOONS)
  const colors = pickColors(rng, BALLOONS)
  const target = words[0]
  const how = findHow('engAnimals', target)
  return {
    kind: 'animal',
    ask: promptText({ key: 'enFind', word: target.word, ...(how ? { how } : {}) }, 'en'),
    word: target.word,
    balloons: shuffle(
      rng,
      words.map((w, i) => ({ word: w.word, color: colors[i], emoji: w.emoji, art: w.art, that: `${topicThat(w)}.` })),
    ),
  }
}

function numberRound(rng: Rng): BalloonRound {
  const nums = shuffle(rng, Array.from({ length: 10 }, (_, i) => i + 1)).slice(0, BALLOONS)
  const colors = pickColors(rng, BALLOONS)
  const word = numberEnWord(nums[0]).word
  return {
    kind: 'number',
    ask: promptText({ key: 'enFind', word, how: 'which' }, 'en'),
    word,
    balloons: shuffle(
      rng,
      nums.map((n, i) => {
        const w = numberEnWord(n).word
        return { word: w, color: colors[i], digit: n, that: `That's ${w}.` }
      }),
    ),
  }
}

/** 一次 8 题：颜色、动物、数字轮流（同一题不会连着出） */
export function balloonRounds(rng: Rng, n = BALLOON_ROUNDS): BalloonRound[] {
  const makers = shuffle(rng, [colorRound, animalRound, numberRound])
  const out: BalloonRound[] = []
  for (let i = 0; out.length < n && i < n * 10; i++) {
    const r = makers[out.length % makers.length](rng)
    if (out.some((o) => o.word === r.word)) continue
    out.push(r)
  }
  return out
}

// ---------- 跟怪兽赛跑 ----------
// 答对一题小伙伴跳一格；怪兽自己慢慢走。先到终点的赢。题目跟戳气球一样（颜色、动物、数字），三张图选一张。

export const RACE_STEPS = 6
/** 怪兽多久走一格（毫秒）：4 岁小孩通常一题 5 秒，大部分会赢 */
export const MONSTER_STEP_MS = 7000
export const RACE_WIN_BONUS = 3

/** 赛跑的题：三张图（一定有对的那张） */
export function raceRounds(rng: Rng, n = RACE_STEPS + 6): BalloonRound[] {
  return balloonRounds(rng, n).map((r) => {
    const right = r.balloons.find((b) => b.word === r.word)!
    const others = r.balloons.filter((b) => b.word !== r.word).slice(0, 2)
    return { ...r, balloons: shuffle(rng, [right, ...others]) }
  })
}
