// 英文口语：单词、颜色、数字，还有"听到的话算不算对"
//
// 4 岁小孩的发音、手机的语音识别都不完美，所以判断要宽松：
//   - 听到的几种可能（语音识别会给几个猜测）里，只要有一个说到这个字就算对
//   - 复数（cats）、常见的听错（three → tree、two → to）也算对
//   - 4 个字母以上的字，差一个字母也算对（balloon → baloon）
//   - 3–4 岁小孩常见的发音也算对（kidSound）：cat 说成 tat、red 说成 wed、three 说成 tree……
//   - 两个字的（ice cream、teddy bear）：连着说、黏成一个字（icecream）、被拆开（pine apple）都算对

import type { ColorName, ObjectKind } from './types'

export interface EnWord {
  /** 示范说的字 */
  word: string
  /** 听到这些也算对（全部小写；两个字的中间一个空格） */
  accept: string[]
}

/** 冠词：a dog、an egg、the sun；不可数的东西不用（milk、rice） */
export type EnArticle = 'a' | 'an' | 'the' | ''

/** 加上冠词：a dog / an egg / the sun / milk */
export function withArticle(word: string, article: EnArticle): string {
  return article ? `${article} ${word}` : word
}

/** 示范的句子：It's a dog / It's an egg / It's the sun / It's milk */
export function itIs(word: string, article: EnArticle): string {
  return `It's ${withArticle(word, article)}`
}

/** 点错图的时候说那一张是什么：That's a cat / That's milk */
export function thatIs(word: string, article: EnArticle): string {
  return `That's ${withArticle(word, article)}`
}

/** 东西的英文：单数、复数 */
export const EN_NOUNS: Record<ObjectKind, { word: string; plural: string; accept: string[] }> = {
  cat: { word: 'cat', plural: 'cats', accept: ['kitty', 'kitten'] },
  duck: { word: 'duck', plural: 'ducks', accept: ['ducky'] },
  fish: { word: 'fish', plural: 'fish', accept: ['fishes'] },
  apple: { word: 'apple', plural: 'apples', accept: [] },
  ball: { word: 'ball', plural: 'balls', accept: ['bowl'] },
  car: { word: 'car', plural: 'cars', accept: ['caw', 'kar'] },
  star: { word: 'star', plural: 'stars', accept: [] },
  flower: { word: 'flower', plural: 'flowers', accept: ['flour'] },
  balloon: { word: 'balloon', plural: 'balloons', accept: [] },
}

export const EN_COLORS: Record<ColorName, string[]> = {
  red: ['red', 'read'],
  blue: ['blue', 'blew'],
  yellow: ['yellow'],
  green: ['green'],
  purple: ['purple'],
  orange: ['orange'],
  pink: ['pink'],
}

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

/** 数字：英文字、阿拉伯数字（语音识别常常直接给数字）、常见的听错 */
const NUMBER_ACCEPT: Record<number, string[]> = {
  1: ['won'],
  2: ['to', 'too'],
  3: ['tree', 'free'],
  4: ['for', 'fore'],
  5: [],
  6: ['sticks'],
  7: [],
  8: ['ate'],
  9: ['nein'],
  10: ['tin'],
}

export function nounWord(kind: ObjectKind): EnWord {
  const n = EN_NOUNS[kind]
  return { word: n.word, accept: [n.word, n.plural, ...n.accept] }
}

export function colorWord(color: ColorName): EnWord {
  return { word: color, accept: EN_COLORS[color] }
}

export function numberEnWord(n: number): EnWord {
  return { word: NUMBER_WORDS[n], accept: [NUMBER_WORDS[n], String(n), ...(NUMBER_ACCEPT[n] ?? [])] }
}

/** 把一句话拆成小写的字（去掉标点） */
export function speechWords(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter(Boolean)
}

/** 两个字差几个字母（Levenshtein） */
export function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
  }
  return dp[a.length][b.length]
}

// ---------- 小孩的发音 ----------
//
// 3–4 岁的小孩还不会发所有的音，常常有固定的换法（语言治疗说的 phonological processes）：
//   k、g 说成 t、d（cat → tat、go → do）；r、l 说成 w（red → wed、lion → wion）；
//   th 说成 d / f / t（that → dat、three → tree）；s、sh、ch、z 不分（ship → sip）；p、b 不分；f、v 不分。
// 把字变成"大概的声音"（这些差别都当成一样），声音一样就算对。母音不动：cat 跟 cut、dog 跟 duck 还是不一样。

const KID_CLASS: Record<string, string> = {
  k: 'T', g: 'T', t: 'T', d: 'T',
  p: 'P', b: 'P',
  f: 'F', v: 'F',
  s: 'S',
  r: 'W', l: 'W', w: 'W', Y: 'W',
}

/** 一个字大概的声音（一个一个音） */
export function kidSound(word: string): string[] {
  let w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (!w) return []
  w = w
    .replace(/^kn/, 'n')
    .replace(/^wr/, 'r')
    .replace(/^wh/, 'w')
    .replace(/ght/g, 't')
    .replace(/gh/g, '')
    .replace(/ph/g, 'f')
    .replace(/tch/g, 'ch')
    .replace(/dge/g, 'j')
    .replace(/ck/g, 'k')
    .replace(/qu/g, 'kw')
    .replace(/x/g, 'ks')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/c/g, 'k')
    .replace(/th/g, 't')
    .replace(/sh|ch|j|z/g, 's')
    // 不发音的 e（bike、nose），但 the、be 这种只有一个母音的不拿掉
    .replace(/(?<=[aeiouy].*[^aeiouy])e$/, '')
    // 母音前面的 y 是子音（yellow、yes）
    .replace(/y(?=[aeiou])/g, 'Y')
    .replace(/(.)\1+/g, '$1')
  return (w.match(/[aeiouy]+|[^aeiouy]/g) ?? []).map((p) => KID_CLASS[p] ?? p)
}

/** 听到的字跟要说的字，用小孩的发音来听是不是一样（太短的字不算：a、I） */
export function soundsAlike(heard: string, target: string): boolean {
  if (target.includes(' ')) return false
  const t = kidSound(target)
  if (t.length < 2) return false
  const h = kidSound(heard)
  return h.length === t.length && h.every((p, i) => p === t[i])
}

/** 两个字的说法最多几个字连在一起看（ice cream、fire engine） */
const MAX_PHRASE = 3

/** 语音识别给的几个猜测里，有没有说到这个字（accept 的第一个是那个字本身） */
export function heardWord(alternatives: readonly string[], accept: readonly string[]): boolean {
  for (const alt of alternatives) {
    const words = speechWords(alt)
    for (const w of words) {
      if (accept.includes(w)) return true
      if (w.length >= 4 && accept.some((a) => a.length >= 4 && editDistance(w, a) <= 1)) return true
      // 小孩的发音只跟那个字本身比（清单的第一个），不跟"常听错的"比，不然会越比越松（bag → bad → bed）
      if (accept.length > 0 && soundsAlike(w, accept[0])) return true
    }
    // 连着的两三个字：ice cream（清单里有空格的说法），或拆开的 pine apple → pineapple
    for (let i = 0; i < words.length; i++) {
      for (let n = 2; n <= MAX_PHRASE && i + n <= words.length; n++) {
        const part = words.slice(i, i + n)
        if (accept.includes(part.join(' ')) || accept.includes(part.join(''))) return true
      }
    }
  }
  return false
}
