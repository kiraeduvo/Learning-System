// 英文文法：听了以后点图（不用麦克风）。题目永远用英文读。
//
// a / an / the（10 题）：一张图下面写 a apple / an apple，小熊照图卡的顺序念：A apple, or an apple?
//   点对说 It's an apple!；点错说 Listen: an apple. 再问一次。
//   a、an 的字只给 a / an 两个选；独一无二的（sun、moon）难度 1 给 a / the，之后 a / an / the。
// I / you / we / they / he / she / it（20 题）：Where is he? 点男生；Where is she? 点女生；
//   Where is it? 点东西或动物；Where are they? 点一群人；Where am I? 点小熊（说话的是小熊）；
//   Where are you? 点小朋友（就是你）；Where are we? 点小熊跟小朋友在一起。
//   难度 1 两张图，之后三张。点错说那一张是什么（That's a girl. / That's me.），再问一次。

import { shuffle, type Rng } from '../rng'
import type { Difficulty } from '../types'
import type { SpeakChoice, SpeakQuestion } from './english'

export type GrammarSkill = 'engArticles' | 'engPronouns'

// ---------- a / an / the ----------

export type Article = 'a' | 'an' | 'the'

export interface ArticleItem {
  noun: string
  emoji: string
  article: Article
}

export const ARTICLE_ITEMS: ArticleItem[] = [
  { noun: 'apple', emoji: '🍎', article: 'an' },
  { noun: 'egg', emoji: '🥚', article: 'an' },
  { noun: 'elephant', emoji: '🐘', article: 'an' },
  { noun: 'orange', emoji: '🍊', article: 'an' },
  { noun: 'umbrella', emoji: '☂️', article: 'an' },
  { noun: 'dog', emoji: '🐶', article: 'a' },
  { noun: 'banana', emoji: '🍌', article: 'a' },
  { noun: 'car', emoji: '🚗', article: 'a' },
  // 只有一个的东西用 the
  { noun: 'sun', emoji: '☀️', article: 'the' },
  { noun: 'moon', emoji: '🌙', article: 'the' },
]

/** 可以选的冠词（the apple 也说得通，所以 a、an 的字不给 the） */
export function articleOptions(item: ArticleItem, d: Difficulty): Article[] {
  if (item.article !== 'the') return ['a', 'an']
  return d === 1 ? ['a', 'the'] : ['a', 'an', 'the']
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** 照图卡的顺序念：A apple, or an apple? / A sun, an sun, or the sun? */
export function orQuestion(parts: string[]): string {
  const last = parts[parts.length - 1]
  return `${cap([...parts.slice(0, -1), `or ${last}`].join(', '))}?`
}

function articleQuestion(d: Difficulty, rng: Rng): SpeakQuestion {
  const index = Math.floor(rng() * ARTICLE_ITEMS.length)
  const it = ARTICLE_ITEMS[index]
  const right = `${it.article} ${it.noun}`
  const options = shuffle(rng, articleOptions(it, d))
  const choices: SpeakChoice[] = options.map((a) => ({
    word: `${a} ${it.noun}`,
    emoji: it.emoji,
    label: `${a} ${it.noun}`,
    that: `Listen: ${right}`,
  }))
  return {
    engine: 'speak',
    skill: 'engArticles',
    difficulty: d,
    voiceLang: 'en',
    mode: 'choose',
    signature: `engArticles:${it.noun}`,
    prompt: { key: 'enSay', text: orQuestion(choices.map((c) => c.word)) },
    item: { kind: 'star' },
    emoji: it.emoji,
    count: 1,
    word: right,
    model: `It's ${right}`,
    accept: [right],
    choices,
  }
}

// ---------- I / you / we / they / he / she / it ----------

export type Pronoun = 'I' | 'you' | 'we' | 'they' | 'he' | 'she' | 'it'

/** 图：谁、点错的时候怎么说 */
export const WHO: Record<string, { emoji: string; that: string }> = {
  boy: { emoji: '👦', that: "That's a boy" },
  girl: { emoji: '👧', that: "That's a girl" },
  man: { emoji: '👨', that: "That's a man" },
  woman: { emoji: '👩', that: "That's a woman" },
  grandpa: { emoji: '👴', that: "That's a grandpa" },
  grandma: { emoji: '👵', that: "That's a grandma" },
  prince: { emoji: '🤴', that: "That's a prince" },
  princess: { emoji: '👸', that: "That's a princess" },
  dog: { emoji: '🐶', that: "That's a dog" },
  cat: { emoji: '🐱', that: "That's a cat" },
  ball: { emoji: '⚽', that: "That's a ball" },
  car: { emoji: '🚗', that: "That's a car" },
  rabbit: { emoji: '🐰', that: "That's a rabbit" },
  monkey: { emoji: '🐵', that: "That's a monkey" },
  friends: { emoji: '👭', that: 'Those are friends' },
  couple: { emoji: '👫', that: 'Those are friends' },
  family: { emoji: '👪', that: "That's a family" },
  // 说话的是小熊：I = 小熊、you = 小朋友、we = 小熊跟小朋友
  me: { emoji: '🐻', that: "That's me" },
  you: { emoji: '🧒', that: "That's you" },
  us: { emoji: '🐻🧒', that: "That's us" },
}

export interface PronounItem {
  pronoun: Pronoun
  /** 对的那张图 */
  target: string
  /** 另外的图（难度 1 只用第一张） */
  others: [string, string]
  /** 点对的时候说 */
  model: string
}

export const PRONOUN_ITEMS: PronounItem[] = [
  { pronoun: 'he', target: 'boy', others: ['girl', 'dog'], model: 'He is a boy' },
  { pronoun: 'he', target: 'man', others: ['woman', 'car'], model: 'He is a man' },
  { pronoun: 'he', target: 'grandpa', others: ['grandma', 'ball'], model: 'He is a grandpa' },
  { pronoun: 'he', target: 'prince', others: ['princess', 'cat'], model: 'He is a prince' },
  { pronoun: 'she', target: 'girl', others: ['boy', 'dog'], model: 'She is a girl' },
  { pronoun: 'she', target: 'woman', others: ['man', 'car'], model: 'She is a woman' },
  { pronoun: 'she', target: 'grandma', others: ['grandpa', 'ball'], model: 'She is a grandma' },
  { pronoun: 'she', target: 'princess', others: ['prince', 'cat'], model: 'She is a princess' },
  { pronoun: 'it', target: 'dog', others: ['boy', 'girl'], model: 'It is a dog' },
  { pronoun: 'it', target: 'ball', others: ['man', 'woman'], model: 'It is a ball' },
  { pronoun: 'it', target: 'car', others: ['grandpa', 'grandma'], model: 'It is a car' },
  { pronoun: 'they', target: 'friends', others: ['girl', 'boy'], model: 'They are friends' },
  { pronoun: 'they', target: 'couple', others: ['man', 'woman'], model: 'They are friends' },
  { pronoun: 'they', target: 'family', others: ['grandpa', 'grandma'], model: 'They are a family' },
  { pronoun: 'I', target: 'me', others: ['dog', 'cat'], model: 'I am a bear' },
  { pronoun: 'I', target: 'me', others: ['rabbit', 'monkey'], model: 'I am a bear' },
  { pronoun: 'you', target: 'you', others: ['me', 'dog'], model: 'You are my friend' },
  { pronoun: 'you', target: 'you', others: ['me', 'cat'], model: 'You are my friend' },
  { pronoun: 'we', target: 'us', others: ['me', 'you'], model: 'We are friends' },
  { pronoun: 'we', target: 'us', others: ['you', 'dog'], model: 'We are friends' },
]

export const PRONOUN_ASK: Record<Pronoun, string> = {
  I: 'Where am I?',
  you: 'Where are you?',
  we: 'Where are we?',
  they: 'Where are they?',
  he: 'Where is he?',
  she: 'Where is she?',
  it: 'Where is it?',
}

function pronounQuestion(d: Difficulty, rng: Rng): SpeakQuestion {
  const index = Math.floor(rng() * PRONOUN_ITEMS.length)
  const it = PRONOUN_ITEMS[index]
  const ids = [it.target, ...it.others.slice(0, d === 1 ? 1 : 2)]
  const choices: SpeakChoice[] = shuffle(rng, ids).map((id) => ({ word: id, emoji: WHO[id].emoji, that: WHO[id].that }))
  return {
    engine: 'speak',
    skill: 'engPronouns',
    difficulty: d,
    voiceLang: 'en',
    mode: 'choose',
    signature: `engPronouns:${index}`,
    prompt: { key: 'enSay', text: PRONOUN_ASK[it.pronoun] },
    item: { kind: 'star' },
    emoji: WHO[it.target].emoji,
    count: 1,
    word: it.target,
    model: it.model,
    accept: [it.target],
    choices,
  }
}

export function englishGrammarQuestion(skill: GrammarSkill, d: Difficulty, rng: Rng): SpeakQuestion {
  return skill === 'engArticles' ? articleQuestion(d, rng) : pronounQuestion(d, rng)
}
