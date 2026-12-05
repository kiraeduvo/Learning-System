import { describe, expect, it } from 'vitest'
import { CHOICE_MAX, CHOICE_MIN, CHOOSE_SPACING, layoutChoose } from '../../engines/SpeakEngine'
import { EN_NOUNS, heardWord, itIs, thatIs, withArticle } from '../english'
import { easyTopicWords, TOPIC_SKILLS, TOPIC_WORDS, type TopicSkill, type TopicWord } from '../englishWords'
import { generateQuestion } from '../generators'
import { promptText } from '../i18n'
import { seededRng } from '../rng'
import { SKILL_BY_ID, skillSubject } from '../skills'
import type { Difficulty, Lang } from '../types'
import type { SpeakQuestion } from './english'
import { CHOICE_COUNT, englishTopicQuestion } from './englishTopics'

const DIFFS: Difficulty[] = [1, 2, 3]
const LANGS: Lang[] = ['zh', 'ms', 'en']
const MODE: Record<Difficulty, SpeakQuestion['mode']> = { 1: 'choose', 2: 'repeat', 3: 'answer' }
const N = 400

const ALL: TopicWord[] = TOPIC_SKILLS.flatMap((s) => TOPIC_WORDS[s])
/** 「说出东西」（engWords）本来就有的字 */
const OLD_WORDS = new Set(Object.values(EN_NOUNS).map((n) => n.word))
const isNew = (w: TopicWord) => !OLD_WORDS.has(w.word)

// ---------- 照规则另外写一次（不直接用 englishWords.ts 里的东西） ----------

/** 家长要的：这五个主题各 20 个字 */
const TWENTY: TopicSkill[] = ['engAnimals', 'engFruits', 'engFood', 'engVehicles', 'engSports']
/** 独一无二的东西用 the（It's the sun、It's the sea） */
const UNIQUE = ['sun', 'moon', 'sea']
/** 不可数、不用冠词的（It's milk） */
const UNCOUNTABLE = ['milk', 'rice', 'bread', 'chocolate', 'juice', 'cheese', 'corn']
/** 一串、一碗、一包：说复数（They're grapes / Those are grapes / Where are the grapes?） */
const THEY = ['grapes', 'noodles', 'fries']
/** emoji 没有、app 自己画的（马来西亚的水果） */
const DRAWN = ['durian', 'rambutan', 'papaya', 'dragon fruit', 'starfruit', 'mangosteen']

const isSport = (w: TopicWord) => TOPIC_WORDS.engSports.includes(w)

/** 示范的句子：It's a dog / It's milk / It's football / They're grapes */
function model(w: TopicWord): string {
  return THEY.includes(w.word) ? `They're ${w.word}` : itIs(w.word, w.article)
}

/** 点错图的时候说那一张是什么 */
function that(w: TopicWord): string {
  return THEY.includes(w.word) ? `Those are ${w.word}` : thatIs(w.word, w.article)
}

/** 听了以后点图的问题 */
function findQuestion(skill: TopicSkill, w: TopicWord): string {
  if (skill === 'engSports') return `Which one is ${w.word}?`
  return THEY.includes(w.word) ? `Where are the ${w.word}?` : `Where is the ${w.word}?`
}

/** 一张图：emoji，或 app 自己画的 */
const picture = (w: { emoji: string; art?: string }) => w.art ?? w.emoji

/** 开头念起来是母音吗（an egg、an umbrella；a unicorn、an hour） */
function vowelSound(word: string): boolean {
  if (/^(uni|use|eu|one)/.test(word)) return false
  if (/^(hour|honest|heir)/.test(word)) return true
  return /^[aeiou]/.test(word)
}

/**
 * 每个 emoji 是 Emoji 哪一版加的（资料来自 Unicode 的 emoji 资料，npm 的 unicode-emoji-json）。
 * 只用 12.0 以前的：Android 10 以后的手机都看得到（13.0 要 Android 11）。新加一个字要先查好版本放进来。
 */
const EMOJI_VERSION: Record<string, number> = {
  // 动物
  '🐶': 0.6, '🐮': 0.6, '🐷': 0.6, '🐦': 0.6, '🐰': 0.6, '🐵': 0.6, '🐘': 0.6, '🐯': 0.6, '🐴': 0.6, '🐑': 0.6,
  '🐔': 0.6, '🦁': 1.0, '🐸': 0.6, '🐝': 0.6, '🦋': 3.0, '🐢': 0.6, '🐻': 0.6, '🐭': 0.6, '🦒': 5.0, '🦓': 5.0,
  // 水果
  '🍎': 0.6, '🍌': 0.6, '🍊': 0.6, '🍉': 0.6, '🍓': 0.6, '🥭': 11.0, '🍍': 0.6, '🍇': 0.6, '🥥': 5.0, '🍐': 1.0,
  '🍋': 1.0, '🍒': 0.6, '🍑': 0.6, '🥝': 3.0,
  // 食物
  '🥚': 3.0, '🥛': 3.0, '🍚': 0.6, '🎂': 0.6, '🍦': 0.6, '🍕': 0.6, '🍔': 0.6, '🍞': 0.6, '🍜': 0.6, '🍪': 0.6,
  '🍫': 0.6, '🥕': 3.0, '🍅': 0.6, '🍟': 0.6, '🌭': 1.0, '🥪': 5.0, '🍩': 0.6, '🧃': 12.0, '🧀': 1.0, '🌽': 0.6,
  // 交通工具
  '🚗': 0.6, '🚌': 0.6, '🚂': 1.0, '✈️': 0.6, '⛵': 0.6, '🚲': 0.6, '🚒': 0.6, '🚚': 0.6, '🚕': 0.6, '🚐': 1.0,
  '🚢': 0.6, '🏍️': 0.7, '🛴': 3.0, '🚑': 0.6, '🚁': 1.0, '🚀': 0.6, '🚜': 1.0, '🛶': 3.0, '🛹': 11.0, '🪂': 12.0,
  // 运动
  '⚽': 0.6, '🏀': 0.6, '🏸': 1.0, '🏊': 0.6, '🏃': 0.6, '🚴': 1.0, '🎾': 0.6, '🏓': 1.0, '🏐': 1.0, '🏉': 1.0,
  '🏑': 1.0, '⛳': 0.6, '🎳': 0.6, '🥊': 3.0, '🥋': 3.0, '🏄': 0.6, '🤸': 3.0, '🎣': 0.6, '🏹': 1.0, '🧘': 5.0,
  // 身体
  '👃': 0.6, '👁️': 0.7, '👂': 0.6, '👄': 0.6, '✋': 0.6, '🦶': 11.0, '🦷': 11.0, '🦵': 11.0, '👅': 0.6,
  '☝️': 0.6, '👍': 0.6, '🦴': 11.0,
  // 日常东西
  '🥎': 11.0, '📖': 0.6, '👒': 0.6, '👟': 0.6, '🎒': 0.6, '🛏️': 0.7, '🪑': 12.0, '🧸': 11.0, '🧦': 5.0,
  '👕': 0.6, '👗': 0.6, '☕': 0.6, '✏️': 0.6, '⏰': 0.6, '🔑': 0.6, '☂️': 0.7, '📱': 0.6, '🪁': 12.0,
  // 大自然
  '☀️': 0.6, '🌙': 0.6, '🌳': 1.0, '🏠': 0.6, '☁️': 0.6, '🌈': 0.6, '🍁': 0.6, '⛰️': 0.7, '🌊': 0.6, '🏖️': 0.7,
  '🏝️': 0.7, '🌋': 0.6,
}

describe('英文主题的字', () => {
  it('动物、水果、食物、交通工具、运动各 20 个字；每个主题至少 12 个新的字', () => {
    for (const skill of TWENTY) expect(TOPIC_WORDS[skill], skill).toHaveLength(20)
    expect(ALL.filter(isNew).length).toBeGreaterThanOrEqual(130)
    for (const skill of TOPIC_SKILLS) expect(TOPIC_WORDS[skill].filter(isNew).length).toBeGreaterThanOrEqual(12)
  })

  it('八个主题都是英文科的技能', () => {
    expect(TOPIC_SKILLS).toHaveLength(8)
    for (const skill of TOPIC_SKILLS) expect(skillSubject(SKILL_BY_ID[skill])).toBe('english')
  })

  it('字不重复（不同主题之间也不重复），图也不重复', () => {
    expect(new Set(ALL.map((w) => w.word)).size).toBe(ALL.length)
    expect(new Set(ALL.map(picture)).size).toBe(ALL.length)
  })

  it('每个字有一张图：一个 emoji（完整的写法、Emoji 12.0 以前的），或 app 自己画的', () => {
    expect(ALL.filter((w) => w.art).map((w) => w.word)).toEqual(DRAWN)
    for (const w of ALL) {
      if (w.art) {
        expect(w.emoji, w.word).toBe('')
        continue
      }
      expect(w.emoji.length, w.word).toBeGreaterThan(0)
      const base = w.emoji.replace(/\uFE0F/g, '')
      // 一个字一张图：不是好几个 emoji 拼起来的（没有 ZWJ、肤色）
      expect([...base], w.word).toHaveLength(1)
      expect(/\p{Extended_Pictographic}/u.test(base), w.word).toBe(true)
      // 平常显示成文字的（☀ ✈ ☂）要加 FE0F 才会是彩色的图
      if (!/\p{Emoji_Presentation}/u.test(base)) expect(w.emoji, w.word).toBe(`${base}\uFE0F`)
      else expect(w.emoji, w.word).toBe(base)
      expect(EMOJI_VERSION[w.emoji], `${w.word} ${w.emoji} 的版本`).toBeDefined()
      expect(EMOJI_VERSION[w.emoji], w.word).toBeLessThanOrEqual(12)
    }
  })

  it('冠词：It’s a dog / an egg / the sun / milk / football；They’re grapes', () => {
    for (const w of ALL) {
      if (UNIQUE.includes(w.word)) expect(w.article, w.word).toBe('the')
      else if (UNCOUNTABLE.includes(w.word) || THEY.includes(w.word) || isSport(w)) {
        expect(w.article, w.word).toBe('')
        expect(w.plural, w.word).toBe(w.word)
      } else expect(w.article, w.word).toBe(vowelSound(w.word) ? 'an' : 'a')
      expect(w.they === true, w.word).toBe(THEY.includes(w.word))
      if (THEY.includes(w.word)) expect(model(w)).toMatch(/^They're [a-z]+$/)
      else expect(model(w)).toMatch(/^It's (a |an |the )?[a-z]+( [a-z]+)?$/)
    }
    expect(itIs('dog', 'a')).toBe("It's a dog")
    expect(itIs('egg', 'an')).toBe("It's an egg")
    expect(itIs('sun', 'the')).toBe("It's the sun")
    expect(itIs('rice', '')).toBe("It's rice")
    expect(itIs('ice cream', 'an')).toBe("It's an ice cream")
    // tennis、gymnastics 也是 s 结尾，但不是 they
    expect(model(TOPIC_WORDS.engSports.find((w) => w.word === 'tennis')!)).toBe("It's tennis")
  })

  it('算对的清单：全部小写、包括单数和复数，示范的字和句子一定算对', () => {
    for (const w of ALL) {
      expect(w.word).toMatch(/^[a-z]+( [a-z]+)?$/)
      expect(w.plural).toMatch(/^[a-z]+( [a-z]+)?$/)
      expect(w.accept).toContain(w.word)
      expect(w.accept).toContain(w.plural)
      expect(new Set(w.accept).size, w.word).toBe(w.accept.length)
      for (const a of w.accept) expect(a, w.word).toMatch(/^[a-z']+( [a-z']+)*$/)
      const m = model(w)
      expect(heardWord([m], w.accept), m).toBe(true)
      expect(heardWord([`${m}!`], w.accept), m).toBe(true)
      expect(heardWord([w.word], w.accept), w.word).toBe(true)
      expect(heardWord([w.plural], w.accept), w.plural).toBe(true)
      expect(heardWord([w.word.toUpperCase()], w.accept), w.word).toBe(true)
      expect(heardWord([''], w.accept)).toBe(false)
      expect(heardWord(['hello'], w.accept)).toBe(false)
    }
  })

  it('两个字的说法：整个说法、黏在一起的、最重要的那个字都算对', () => {
    for (const w of ALL.filter((x) => x.word.includes(' '))) {
      expect(w.accept, w.word).toContain(w.word.replace(' ', ''))
      expect(heardWord([w.word.replace(' ', '')], w.accept)).toBe(true)
      expect(heardWord([w.word.replace(' ', '-')], w.accept)).toBe(true)
    }
    const word = (s: string) => ALL.find((w) => w.word === s)!
    expect(heardWord(['teddy'], word('teddy bear').accept)).toBe(true)
    expect(heardWord(['I scream'], word('ice cream').accept)).toBe(true)
    expect(heardWord(['fire truck'], word('fire engine').accept)).toBe(true)
    expect(heardWord(['fire'], word('fire engine').accept)).toBe(false)
    expect(heardWord(['dragon'], word('dragon fruit').accept)).toBe(true)
    expect(heardWord(['fruit'], word('dragon fruit').accept)).toBe(false)
    expect(heardWord(['table tennis'], word('ping pong').accept)).toBe(true)
    expect(heardWord(['hot'], word('hot dog').accept)).toBe(false)
  })

  it('同一个主题的字不会互相算对', () => {
    for (const skill of TOPIC_SKILLS) {
      for (const a of TOPIC_WORDS[skill]) {
        for (const b of TOPIC_WORDS[skill]) {
          if (a === b) continue
          for (const said of [b.word, b.plural, model(b)])
            expect(heardWord([said], a.accept), `${skill}: 说 "${said}" 不能算 ${a.word} 对`).toBe(false)
        }
      }
    }
  })

  it('简单的字（跟着说用）：每个主题 6–8 个', () => {
    for (const skill of TOPIC_SKILLS) {
      const easy = easyTopicWords(skill)
      expect(easy.length, skill).toBeGreaterThanOrEqual(6)
      expect(easy.length, skill).toBeLessThanOrEqual(8)
    }
  })

  it('小孩、语音识别常见的听错也算对', () => {
    const word = (s: string) => ALL.find((w) => w.word === s)!
    const cases: [string, string][] = [
      ['eye', 'I'],
      ['eye', 'aye'],
      ['bee', 'B'],
      ['bee', 'be'],
      ['sun', 'son'],
      ['tree', 'three'],
      ['sheep', 'ship'],
      ['mouth', 'mouse'],
      ['rabbit', 'bunny'],
      ['plane', 'aeroplane'],
      ['plane', 'airplane'],
      ['lorry', 'truck'],
      ['lorry', 'Laurie'],
      ['phone', 'handphone'],
      ['phone', 'hand phone'],
      ['pineapple', 'pine apple'],
      ['watermelon', 'water melon'],
      ['shirt', 'T-shirt'],
      ['thumb', 'thumbs up'],
      ['foot', 'feet'],
      ['tooth', 'teeth'],
      ['mouse', 'mice'],
      ['cake', 'birthday cake'],
      ['elephant', 'elephent'],
      ['umbrella', 'umbrela'],
      ['durian', 'during'],
      ['durian', 'Dorian'],
      ['papaya', 'pawpaw'],
      ['starfruit', 'star fruit'],
      ['grapes', 'grape'],
      ['fries', 'chips'],
      ['fries', 'French fries'],
      ['doughnut', 'donut'],
      ['taxi', 'teksi'],
      ['sea', 'see'],
      ['football', 'soccer'],
      ['badminton', 'badmington'],
      ['karate', 'taekwondo'],
    ]
    for (const [w, said] of cases) expect(heardWord([said], word(w).accept), `${w} ← ${said}`).toBe(true)
  })
})

describe('heardWord：两个字连着说', () => {
  it('清单里有空格的说法要连着说才算', () => {
    const accept = ['ice cream', 'icecream']
    expect(heardWord(['ice cream'], accept)).toBe(true)
    expect(heardWord(["It's an ice cream!"], accept)).toBe(true)
    expect(heardWord(['icecream'], accept)).toBe(true)
    expect(heardWord(['ice'], accept)).toBe(false)
    expect(heardWord(['cream'], accept)).toBe(false)
    expect(heardWord(['ice is cold and cream'], accept)).toBe(false)
  })

  it('被拆开的字黏回去也算对，原来的单字判断不变', () => {
    expect(heardWord(['water melon'], ['watermelon'])).toBe(true)
    expect(heardWord(['butter fly'], ['butterfly'])).toBe(true)
    expect(heardWord(['cat'], ['cat'])).toBe(true)
    expect(heardWord(['bat'], ['cat'])).toBe(false)
    expect(heardWord(['baloon'], ['balloon'])).toBe(true)
  })
})

describe('英文主题的题目', () => {
  /** 每个技能、每个难度的 signature（检查不同难度、不同主题不会一样） */
  const sigs = new Map<string, Set<string>>()

  TOPIC_SKILLS.forEach((skill, si) => {
    for (const d of DIFFS) {
      it(`${skill} 难度 ${d}：${MODE[d]}`, () => {
        const rng = seededRng(7000 + si * 10 + d)
        const words = TOPIC_WORDS[skill]
        const easy = easyTopicWords(skill)
        const seenWords = new Set<string>()
        const seenChoices = new Set<string>()
        const seenSigs = new Set<string>()
        const positions = Array<number>(CHOICE_COUNT).fill(0)
        for (let i = 0; i < N; i++) {
          const q = englishTopicQuestion(skill, d, rng)
          expect(q.engine).toBe('speak')
          expect(q.skill).toBe(skill)
          expect(q.difficulty).toBe(d)
          expect(q.voiceLang).toBe('en')
          expect(q.mode).toBe(MODE[d])
          expect(q.count).toBe(1)
          const w = words.find((x) => x.word === q.word)
          expect(w, q.word).toBeDefined()
          if (!w) continue
          // 跟着说只出简单的字；听了点图、回答问题用全部的字
          if (d === 2) expect(w.easy, q.word).toBe(true)
          expect(q.emoji).toBe(w.emoji)
          expect(q.art).toBe(w.art)
          expect(q.accept).toEqual(w.accept)
          expect(q.model).toBe(model(w))
          expect(heardWord([q.model], q.accept)).toBe(true)

          // 题目永远是英文
          const en = promptText(q.prompt, 'en')
          for (const lang of LANGS) expect(promptText(q.prompt, lang)).toBe(en)
          expect(en).toMatch(/^[A-Za-z' .,?!]+$/)

          if (d === 1) {
            const how = skill === 'engSports' ? 'which' : THEY.includes(w.word) ? 'are' : undefined
            expect(q.prompt).toEqual(how ? { key: 'enFind', word: q.word, how } : { key: 'enFind', word: q.word })
            expect(en).toBe(findQuestion(skill, w))
            const cs = q.choices ?? []
            expect(cs).toHaveLength(CHOICE_COUNT)
            expect(new Set(cs.map((c) => c.word)).size).toBe(CHOICE_COUNT)
            expect(new Set(cs.map(picture)).size).toBe(CHOICE_COUNT)
            expect(cs.filter((c) => c.word === q.word)).toHaveLength(1)
            for (const c of cs) {
              // 另外两张也是这个主题的字
              const cw = words.find((x) => x.word === c.word)
              expect(cw, c.word).toBeDefined()
              if (!cw) continue
              expect(c.emoji).toBe(cw.emoji)
              expect(c.art).toBe(cw.art)
              expect(c.that).toBe(that(cw))
              seenChoices.add(c.word)
            }
            positions[cs.findIndex((c) => c.word === q.word)]++
          } else {
            expect(q.choices).toBeUndefined()
          }
          if (d === 2) {
            expect(q.prompt).toEqual({ key: 'enRepeat', model: q.model, word: q.word })
            expect(en).toBe(`${q.model}. Can you say ${q.word}?`)
          }
          if (d === 3) {
            const sport = skill === 'engSports'
            expect(q.prompt).toEqual(sport ? { key: 'enWhatSport' } : { key: 'enWhatIs' })
            expect(en).toBe(sport ? 'What sport is this?' : "What's this?")
          }

          // 同一个 signature = 同一个字、同一种玩法
          expect(q.signature).toBe(`${skill}:${q.mode}:${q.word}`)
          seenWords.add(q.word)
          seenSigs.add(q.signature)
        }
        // 每个字都会出现：跟着说是简单的字，其他是全部
        expect(seenWords.size).toBe(d === 2 ? easy.length : words.length)
        expect(seenSigs.size).toBe(seenWords.size)
        if (d === 1) {
          expect(seenChoices.size).toBe(words.length)
          // 答案不会老是在同一个位置
          for (const p of positions) expect(p).toBeGreaterThan(N / CHOICE_COUNT / 2)
        }
        sigs.set(`${skill}:${d}`, seenSigs)
      })
    }
  })

  it('不同难度、不同主题的 signature 都不一样', () => {
    const keys = [...sigs.keys()]
    expect(keys).toHaveLength(TOPIC_SKILLS.length * DIFFS.length)
    for (const a of keys)
      for (const b of keys) {
        if (a === b) continue
        for (const s of sigs.get(a)!) expect(sigs.get(b)!.has(s), `${a} / ${b}: ${s}`).toBe(false)
      }
  })

  it('练习的时候最近出过的字不会马上再出', () => {
    for (const skill of TOPIC_SKILLS) {
      for (const d of [1, 2] as Difficulty[]) {
        const rng = seededRng(91 + d)
        const recent: string[] = []
        let repeats = 0
        for (let i = 0; i < 100; i++) {
          const q = generateQuestion(skill, d, rng, recent) as SpeakQuestion
          expect(q.engine).toBe('speak')
          expect(q.mode).toBe(MODE[d])
          if (recent.includes(q.signature)) repeats++
          recent.push(q.signature)
          if (recent.length > 5) recent.shift()
        }
        expect(repeats, `${skill} 难度 ${d}`).toBeLessThanOrEqual(5)
      }
    }
  })

  it('点错的时候说那一张是什么，再问一次（英文、合文法）', () => {
    const find = promptText({ key: 'enFind', word: 'dog' }, 'zh')
    expect(`${thatIs('cat', 'a')}. ${find}`).toBe("That's a cat. Where is the dog?")
    expect(thatIs('egg', 'an')).toBe("That's an egg")
    expect(thatIs('milk', '')).toBe("That's milk")
    expect(thatIs('sun', 'the')).toBe("That's the sun")
    expect(withArticle('ice cream', 'an')).toBe('an ice cream')
    expect(promptText({ key: 'enFind', word: 'grapes', how: 'are' }, 'zh')).toBe('Where are the grapes?')
    expect(promptText({ key: 'enFind', word: 'football', how: 'which' }, 'ms')).toBe('Which one is football?')
    expect(promptText({ key: 'enWhatSport' }, 'zh')).toBe('What sport is this?')
    for (const skill of TOPIC_SKILLS) {
      for (const w of TOPIC_WORDS[skill]) {
        const s = `${that(w)}. ${findQuestion(skill, w)}`
        expect(s).toMatch(
          /^(That's (a |an |the )?[a-z]+( [a-z]+)?|Those are [a-z]+)\. (Where is the|Where are the|Which one is) [a-z]+( [a-z]+)?\?$/,
        )
      }
    }
  })
})

describe('听了以后点图的排版', () => {
  const { gap, listen, shadow } = CHOOSE_SPACING

  /** 排出来的大小（图卡 + 👂 按钮） */
  function size(l: ReturnType<typeof layoutChoose>, n: number): { w: number; h: number } {
    const cardsW = l.dir === 'row' ? n * l.card + (n - 1) * gap : l.card
    const cardsH = (l.dir === 'row' ? l.card : n * l.card + (n - 1) * gap) + shadow
    return l.listen === 'below'
      ? { w: Math.max(cardsW, listen), h: cardsH + gap + listen }
      : { w: cardsW + gap + listen, h: Math.max(cardsH, listen) }
  }

  // 题型可以用的空间（扣掉上面的按钮、题目）：直的手机、横的手机、平板
  const boxes: [string, number, number][] = [
    ['phone 390×844', 358, 680],
    ['small phone 360×640', 328, 480],
    ['phone landscape', 812, 230],
    ['tablet 1280×800', 1248, 640],
    ['tablet portrait', 768, 1100],
  ]

  for (const [name, bw, bh] of boxes) {
    it(`${name}：放得下，图卡够大`, () => {
      const l = layoutChoose(bw, bh, CHOICE_COUNT)
      const s = size(l, CHOICE_COUNT)
      expect(s.w).toBeLessThanOrEqual(bw)
      expect(s.h).toBeLessThanOrEqual(bh)
      expect(l.card).toBeGreaterThanOrEqual(CHOICE_MIN)
      expect(l.card).toBeLessThanOrEqual(CHOICE_MAX)
    })
  }

  it('直的手机排一直行，平板排一横排，横的手机 👂 放旁边', () => {
    expect(layoutChoose(358, 680, 3)).toMatchObject({ dir: 'column', listen: 'below' })
    expect(layoutChoose(1248, 640, 3)).toMatchObject({ dir: 'row', listen: 'below', card: CHOICE_MAX })
    expect(layoutChoose(812, 230, 3)).toMatchObject({ dir: 'row', listen: 'side' })
  })
})
