// 英文的固定句子：预先用 Kokoro 录好（很自然的 AI 语音，Apache-2.0 授权），放在 public/voice/。
//
// 读一句话的时候先拆成一句一句（. ! ? 后面）。每一句都有录音，就一句一句播（比手机内建的语音自然很多）；
// 有一句没有录音，整句话就用手机的语音（不要一句话两个声音）。
// 要录哪些：voicePhraseList()，英文课会说的每一句。加了字、改了句子以后要重新录（scripts/make-voice.py，README 有写）。
// 测试会检查：游戏会说的每一句都在清单里，清单里的每一句都有录音档。

import { EN_COLORS, EN_NOUNS, itIs, numberEnWord, type EnArticle } from './english'
import { COLLECTIBLES, collectibleSay } from './collection'
import { storyPhrases } from './stories'
import { LETTERS, letterModel, thatWord } from './games/englishLetters'
import { ARTICLE_ITEMS, articleOptions, orQuestion, PRONOUN_ASK, PRONOUN_ITEMS, WHO } from './games/englishGrammar'
import { findHow, TOPIC_SKILLS, TOPIC_WORDS, topicModel, topicThat } from './englishWords'
import { enTryAgain, PRAISE, promptText, ui } from './i18n'
import type { ColorName, ObjectKind } from './types'

/** 拆成一句一句（标点留着：语气不一样，It's a cat. 跟 It's a cat! 分开录） */
export function voiceSegments(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => /[a-z0-9]/i.test(s))
}

/** 比对用：小写、只留字母数字和 '，最后加上句子的语气（. ! ?） */
export function voiceKey(segment: string): string {
  const s = segment.trim()
  const end = /[!?]$/.test(s) ? s.slice(-1) : '.'
  const words = s
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return `${words}${end}`
}

/** 录音档的名字：its-a-cat（.）、its-a-cat_x（!）、where-is-the-dog_q（?） */
export function voiceSlug(key: string): string {
  const end = key.slice(-1)
  const base = key
    .slice(0, -1)
    .replace(/'/g, '')
    .trim()
    .replace(/\s+/g, '-')
  return `${base}${end === '!' ? '_x' : end === '?' ? '_q' : ''}`
}

function permutations<T>(xs: T[]): T[][] {
  if (xs.length <= 1) return [xs]
  return xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((rest) => [x, ...rest]))
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const article = (word: string): EnArticle => (/^[aeiou]/.test(word) ? 'an' : 'a')

/** 要录音的每一句（原来的写法，有大写和标点：录音的时候照这样念） */
export function voicePhraseList(): string[] {
  const out = new Map<string, string>()
  const add = (text: string) => {
    for (const seg of voiceSegments(text)) {
      const k = voiceKey(seg)
      if (!out.has(k)) out.set(k, seg)
    }
  }
  /** 跟着说 / 回答问题：题目、示范、说对了、再听一次、再试一次 */
  const talk = (word: string, model: string) => {
    add(promptText({ key: 'enRepeat', model, word }, 'en'))
    add(`${model}!`)
    add(`${model}.`)
    add(enTryAgain(word))
  }

  // 说出东西（engWords）
  for (const kind of Object.keys(EN_NOUNS) as ObjectKind[]) {
    const w = EN_NOUNS[kind].word
    talk(w, itIs(w, article(w)))
    add(promptText({ key: 'enHowMany', kind }, 'en'))
  }
  // 颜色（engColors）
  for (const color of Object.keys(EN_COLORS) as ColorName[]) talk(color, itIs(color, ''))
  // 数字（engNumbers）：1–10 个东西
  for (let n = 1; n <= 10; n++) {
    const word = numberEnWord(n).word
    for (const kind of Object.keys(EN_NOUNS) as ObjectKind[]) {
      const noun = EN_NOUNS[kind]
      talk(word, `${cap(word)} ${n === 1 ? noun.word : noun.plural}`)
    }
  }
  // 英文主题：跟着说、回答问题、听了以后点图（Where is the dog? / That's a cat.）
  for (const skill of TOPIC_SKILLS) {
    for (const w of TOPIC_WORDS[skill]) {
      talk(w.word, topicModel(w))
      const how = findHow(skill, w)
      add(promptText({ key: 'enFind', word: w.word, ...(how ? { how } : {}) }, 'en'))
      add(`${topicThat(w)}.`)
    }
  }
  // 不开口说的时候：说出东西、颜色、数字也是听了以后点图
  for (const kind of Object.keys(EN_NOUNS) as ObjectKind[]) {
    const w = EN_NOUNS[kind].word
    add(promptText({ key: 'enFind', word: w }, 'en'))
    add(`That's ${article(w)} ${w}.`)
  }
  for (const color of Object.keys(EN_COLORS) as ColorName[]) {
    add(promptText({ key: 'enFind', word: color, how: 'which' }, 'en'))
    add(`That's ${color}.`)
  }
  for (let n = 1; n <= 10; n++) {
    const word = numberEnWord(n).word
    add(promptText({ key: 'enFind', word, how: 'which' }, 'en'))
    add(`That's ${word}.`)
  }
  // 文法：a / an / the（图卡每一种排法都要录）
  for (const it of ARTICLE_ITEMS) {
    const right = `${it.article} ${it.noun}`
    for (const d of [1, 2] as const) {
      for (const order of permutations(articleOptions(it, d))) add(orQuestion(order.map((a) => `${a} ${it.noun}`)))
    }
    add(`It's ${right}!`)
    add(`Listen: ${right}.`)
  }
  // 文法：I / you / we / they / he / she / it
  for (const it of PRONOUN_ITEMS) {
    add(PRONOUN_ASK[it.pronoun])
    add(`${it.model}!`)
  }
  for (const w of Object.values(WHO)) add(`${w.that}.`)
  add(promptText({ key: 'enWhatIs' }, 'en'))
  add(promptText({ key: 'enWhatSport' }, 'en'))
  add(promptText({ key: 'enWhatColour' }, 'en'))
  // 字母：Which one is the letter B? / B is for bear! / That's the letter B. / That's a cat. Cat starts with C.
  for (const l of LETTERS) {
    add(`Which one is the letter ${l.letter}?`)
    add(`${letterModel(l)}!`)
    add(`That's the letter ${l.letter}.`)
    if (l.word) {
      add(`Which one starts with ${l.letter}?`)
      add(`${thatWord(l)}. ${l.word.charAt(0).toUpperCase() + l.word.slice(1)} starts with ${l.letter}.`)
    }
  }
  // 盲盒：Wow! A fox!
  add('Wow!')
  for (const c of COLLECTIBLES) add(collectibleSay(c))
  // 2D 小故事：旁白、问题、答对说的话（前面加一句称赞）
  for (const t of storyPhrases()) add(t)
  // 小游戏（翻牌配对；戳气球用的句子上面都有了）
  add('Find two the same!')
  add('Ready, go!')
  for (const p of PRAISE.en) add(p)
  add(ui('micNotWorking', 'en'))
  return [...out.values()]
}
