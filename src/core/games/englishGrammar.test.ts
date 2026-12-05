import { describe, expect, it } from 'vitest'
import { CHOICE_MIN, CHOOSE_SPACING, layoutChoose } from '../../engines/SpeakEngine'
import { generateQuestion } from '../generators'
import { promptText } from '../i18n'
import { seededRng } from '../rng'
import { SKILL_BY_ID, skillSubject } from '../skills'
import type { Difficulty } from '../types'
import { arithQuestion } from './arith'
import { englishQuestion, type SpeakQuestion } from './english'
import { ARTICLE_ITEMS, englishGrammarQuestion, PRONOUN_ITEMS, WHO, type Pronoun } from './englishGrammar'
import { englishTopicQuestion } from './englishTopics'
import { TOPIC_SKILLS, TOPIC_WORDS } from '../englishWords'

const DIFFS: Difficulty[] = [1, 2, 3]

/** 图（Emoji 12.0 以前的，旧手机也看得到） */
const EMOJI_VERSION: Record<string, number> = {
  '🍎': 0.6, '🥚': 3.0, '🐘': 0.6, '🍊': 0.6, '☂️': 0.7, '🐶': 0.6, '🍌': 0.6, '🚗': 0.6, '☀️': 0.6, '🌙': 0.6,
  '👦': 0.6, '👧': 0.6, '👨': 0.6, '👩': 0.6, '👴': 0.6, '👵': 0.6, '🤴': 3.0, '👸': 0.6, '🐱': 0.6, '⚽': 0.6,
  '🐰': 0.6, '🐵': 0.6, '👭': 1.0, '👫': 0.6, '👪': 0.6, '🐻': 0.6, '🧒': 5.0,
}

const MALE = ['boy', 'man', 'grandpa', 'prince']
const FEMALE = ['girl', 'woman', 'grandma', 'princess']
const THINGS = ['dog', 'cat', 'ball', 'car', 'rabbit', 'monkey']
const GROUPS = ['friends', 'couple', 'family', 'us']

describe('英文文法', () => {
  it('a / an / the 10 题、I you we they he she it 20 题，都是英文科', () => {
    expect(ARTICLE_ITEMS).toHaveLength(10)
    expect(PRONOUN_ITEMS).toHaveLength(20)
    const all: Pronoun[] = ['I', 'you', 'we', 'they', 'he', 'she', 'it']
    expect(new Set(PRONOUN_ITEMS.map((p) => p.pronoun))).toEqual(new Set(all))
    for (const s of ['engArticles', 'engPronouns'] as const) expect(skillSubject(SKILL_BY_ID[s])).toBe('english')
  })

  it('图都是旧手机也看得到的 emoji', () => {
    const emojis = [...ARTICLE_ITEMS.map((a) => a.emoji), ...Object.values(WHO).flatMap((w) => Array.from(w.emoji))]
    for (const e of emojis) {
      expect(EMOJI_VERSION[e], e).toBeDefined()
      expect(EMOJI_VERSION[e]).toBeLessThanOrEqual(12)
    }
  })

  it('a / an 照念起来的音，只有一个的东西用 the', () => {
    for (const it of ARTICLE_ITEMS) {
      if (['sun', 'moon'].includes(it.noun)) expect(it.article).toBe('the')
      else expect(it.article, it.noun).toBe(/^[aeiou]/.test(it.noun) ? 'an' : 'a')
    }
  })

  for (const d of DIFFS) {
    it(`a / an / the 难度 ${d}：图卡写着 a apple / an apple，小熊照图卡的顺序念`, () => {
      const rng = seededRng(300 + d)
      const seen = new Set<string>()
      for (let i = 0; i < 300; i++) {
        const q = englishGrammarQuestion('engArticles', d, rng)
        const item = ARTICLE_ITEMS.find((a) => q.word === `${a.article} ${a.noun}`)!
        expect(item, q.word).toBeDefined()
        seen.add(item.noun)
        const cs = q.choices ?? []
        expect(q.mode).toBe('choose')
        expect(cs.filter((c) => c.word === q.word)).toHaveLength(1)
        expect(new Set(cs.map((c) => c.word)).size).toBe(cs.length)
        // a、an 的字只给两个选（the apple 也说得通）；the 的字难度 2 以后三个
        expect(cs.length).toBe(item.article === 'the' && d > 1 ? 3 : 2)
        if (item.article !== 'the') expect(cs.some((c) => c.word.startsWith('the '))).toBe(false)
        for (const c of cs) {
          expect(c.label).toBe(c.word)
          expect(c.emoji).toBe(item.emoji)
          expect(c.that).toBe(`Listen: ${q.word}`)
        }
        const text = promptText(q.prompt, 'zh')
        expect(text).toMatch(/^[A-Z][a-z]* [a-z]+(, [a-z]+ [a-z]+)*, or [a-z]+ [a-z]+\?$/)
        expect(text.toLowerCase()).toBe(`${cs.slice(0, -1).map((c) => c.word).join(', ')}, or ${cs[cs.length - 1].word}?`)
        expect(q.model).toBe(`It's ${q.word}`)
      }
      expect(seen.size).toBe(10)
    })

    it(`I / you / he / she…… 难度 ${d}：听了以后点对的人`, () => {
      const rng = seededRng(500 + d)
      const seen = new Set<string>()
      for (let i = 0; i < 400; i++) {
        const q = englishGrammarQuestion('engPronouns', d, rng)
        seen.add(q.signature)
        const cs = q.choices ?? []
        expect(cs).toHaveLength(d === 1 ? 2 : 3)
        expect(cs.filter((c) => c.word === q.word)).toHaveLength(1)
        expect(new Set(cs.map((c) => c.emoji)).size).toBe(cs.length)
        const ask = promptText(q.prompt, 'en')
        const others = cs.filter((c) => c.word !== q.word).map((c) => c.word)
        // 另外的图不能也说得通
        if (ask === 'Where is he?') expect(MALE).toContain(q.word), others.forEach((o) => expect(MALE).not.toContain(o))
        if (ask === 'Where is she?') expect(FEMALE).toContain(q.word), others.forEach((o) => expect(FEMALE).not.toContain(o))
        if (ask === 'Where is it?') expect(THINGS).toContain(q.word), others.forEach((o) => expect(THINGS).not.toContain(o))
        if (ask === 'Where are they?') expect(GROUPS).toContain(q.word), others.forEach((o) => expect(GROUPS).not.toContain(o))
        if (ask === 'Where am I?') expect(q.word).toBe('me')
        if (ask === 'Where are you?') expect(q.word).toBe('you')
        if (ask === 'Where are we?') expect(q.word).toBe('us')
        for (const c of cs) expect(c.that).toBe(WHO[c.word].that)
      }
      expect(seen.size).toBe(20)
    })
  }
})

describe('不开口说（家长区关掉麦克风）：英文全部是听了以后点图', () => {
  for (const d of DIFFS) {
    it(`难度 ${d}：每个英文游戏都是点图，${d === 1 ? 3 : 4} 张`, () => {
      const rng = seededRng(900 + d)
      const check = (q: SpeakQuestion) => {
        expect(q.mode, q.skill).toBe('choose')
        const cs = q.choices ?? []
        expect(cs, q.skill).toHaveLength(d === 1 ? 3 : 4)
        expect(cs.filter((c) => c.word === q.word)).toHaveLength(1)
        expect(new Set(cs.map((c) => c.word)).size).toBe(cs.length)
      }
      for (let i = 0; i < 100; i++) {
        for (const s of TOPIC_SKILLS) check(englishTopicQuestion(s, d, rng, false))
        for (const s of ['engWords', 'engColors'] as const) check(englishQuestion(s, d, rng, false))
        const n = englishQuestion('engNumbers', d, rng, false)
        expect(n.mode).toBe('choose')
        // 1–3 只有三种
        expect(n.choices).toHaveLength(d === 1 ? 3 : 4)
        for (const c of n.choices ?? []) expect(c.count).toBeGreaterThanOrEqual(1)
        expect(n.choices?.find((c) => c.word === n.word)?.count).toBe(n.count)
      }
    })
  }

  it('主题用全部的字；generateQuestion 照设定', () => {
    const rng = seededRng(4)
    const seen = new Set<string>()
    for (let i = 0; i < 400; i++) seen.add(englishTopicQuestion('engFruits', 3, rng, false).word)
    expect(seen.size).toBe(TOPIC_WORDS.engFruits.length)
    expect((generateQuestion('engAnimals', 3, rng, [], { speak: false }) as SpeakQuestion).mode).toBe('choose')
    expect((generateQuestion('engAnimals', 3, rng, [], { speak: true }) as SpeakQuestion).mode).toBe('answer')
    expect((generateQuestion('engWords', 2, rng, [], { speak: false }) as SpeakQuestion).mode).toBe('choose')
  })

  it('四张图也放得下', () => {
    const boxes: [number, number][] = [[358, 680], [328, 480], [812, 230], [1248, 640], [768, 1100]]
    const { gap, listen, shadow } = CHOOSE_SPACING
    for (const [bw, bh] of boxes) {
      const l = layoutChoose(bw, bh, 4)
      const cardsW = l.dir === 'row' ? 4 * l.card + 3 * gap : l.card
      const cardsH = (l.dir === 'row' ? l.card : 4 * l.card + 3 * gap) + shadow
      const w = l.listen === 'below' ? Math.max(cardsW, listen) : cardsW + gap + listen
      const h = l.listen === 'below' ? cardsH + gap + listen : Math.max(cardsH, listen)
      expect(w, `${bw}×${bh}`).toBeLessThanOrEqual(bw)
      expect(h, `${bw}×${bh}`).toBeLessThanOrEqual(bh)
      expect(l.card).toBeGreaterThanOrEqual(CHOICE_MIN)
    }
  })
})

describe('20 以内加减法', () => {
  for (const skill of ['addition20', 'subtraction20'] as const) {
    for (const d of DIFFS) {
      it(`${skill} 难度 ${d}`, () => {
        const rng = seededRng(77 + d)
        const totals = new Set<number>()
        for (let i = 0; i < 400; i++) {
          const q = arithQuestion(skill, d, rng)
          const total = q.op === '+' ? q.a + q.b : q.a
          totals.add(total)
          expect(q.op).toBe(skill === 'addition20' ? '+' : '-')
          expect(total).toBeGreaterThanOrEqual(11)
          expect(total).toBeLessThanOrEqual(d === 1 ? 15 : 20)
          expect(q.a).toBeGreaterThan(0)
          expect(q.b).toBeGreaterThan(0)
          expect(q.answer).toBeGreaterThan(0)
          expect(q.options).toContain(q.answer)
          expect(q.options).toHaveLength(d === 1 ? 3 : 4)
          for (const o of q.options) expect(o >= 1 && o <= 20).toBe(true)
          expect(q.pictures).toBe(d < 3)
          // 故事、算式都念得出 11–20 的数字
          for (const lang of ['zh', 'ms', 'en'] as const) expect(promptText(q.prompt, lang)).not.toMatch(/\d/)
        }
        expect(totals.size).toBe(d === 1 ? 5 : 10)
      })
    }
  }
})
