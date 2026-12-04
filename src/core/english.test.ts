import { describe, expect, it } from 'vitest'
import { colorWord, editDistance, heardWord, kidSound, nounWord, numberEnWord, soundsAlike, speechWords } from './english'
import { englishQuestion } from './games/english'
import { promptText } from './i18n'
import { planSession } from './learning'
import { seededRng } from './rng'
import { SKILL_BY_ID, skillSubject } from './skills'
import type { Difficulty, SpeakQuestion } from './types'

describe('听到的话算不算对', () => {
  it('单词：单数、复数、整句都算对', () => {
    const cat = nounWord('cat').accept
    expect(heardWord(['cat'], cat)).toBe(true)
    expect(heardWord(["It's a cat."], cat)).toBe(true)
    expect(heardWord(['cats'], cat)).toBe(true)
    expect(heardWord(['Kitty!'], cat)).toBe(true)
    expect(heardWord(['dog'], cat)).toBe(false)
    expect(heardWord([''], cat)).toBe(false)
  })

  it('语音识别的几个猜测里有一个对就算对', () => {
    expect(heardWord(['cut', 'cap', 'cat'], nounWord('cat').accept)).toBe(true)
  })

  it('长一点的字差一个字母也算对，短的字不行', () => {
    expect(heardWord(['baloon'], nounWord('balloon').accept)).toBe(true)
    expect(heardWord(['flowr'], nounWord('flower').accept)).toBe(true)
    expect(heardWord(['bat'], nounWord('cat').accept)).toBe(false)
  })

  it('数字：英文、阿拉伯数字、常见的听错', () => {
    expect(heardWord(['three'], numberEnWord(3).accept)).toBe(true)
    expect(heardWord(['3'], numberEnWord(3).accept)).toBe(true)
    expect(heardWord(['tree'], numberEnWord(3).accept)).toBe(true)
    expect(heardWord(['two'], numberEnWord(3).accept)).toBe(false)
    expect(heardWord(['to'], numberEnWord(2).accept)).toBe(true)
    expect(heardWord(['10'], numberEnWord(10).accept)).toBe(true)
  })

  it('颜色', () => {
    expect(heardWord(["It's red"], colorWord('red').accept)).toBe(true)
    expect(heardWord(['read'], colorWord('red').accept)).toBe(true)
    expect(heardWord(['blue'], colorWord('red').accept)).toBe(false)
  })

  it('拆字和字母差几个', () => {
    expect(speechWords("It's a CAT!")).toEqual(["it's", 'a', 'cat'])
    expect(editDistance('balloon', 'baloon')).toBe(1)
    expect(editDistance('cat', 'dog')).toBe(3)
  })
})

describe('3–4 岁小孩的发音也算对', () => {
  it('k/g 说成 t/d、r/l 说成 w、th 说成 t/d、sh 说成 s', () => {
    expect(heardWord(['tat'], nounWord('cat').accept)).toBe(true)
    expect(heardWord(["It's a tat"], nounWord('cat').accept)).toBe(true)
    expect(heardWord(['that'], nounWord('cat').accept)).toBe(true)
    expect(heardWord(['tuck'], nounWord('duck').accept)).toBe(true)
    expect(heardWord(['fis'], nounWord('fish').accept)).toBe(true)
    expect(heardWord(['wed'], colorWord('red').accept)).toBe(true)
    expect(heardWord(['gween'], colorWord('green').accept)).toBe(true)
    expect(heardWord(['lellow'], colorWord('yellow').accept)).toBe(true)
    expect(heardWord(['den'], numberEnWord(10).accept)).toBe(true)
  })

  it('母音不一样、别的字还是不算', () => {
    expect(heardWord(['cut'], nounWord('cat').accept)).toBe(false)
    expect(heardWord(['dog'], nounWord('cat').accept)).toBe(false)
    expect(heardWord(['bat'], nounWord('cat').accept)).toBe(false)
    expect(heardWord(['bed'], colorWord('red').accept)).toBe(false)
    expect(heardWord(['a'], nounWord('cat').accept)).toBe(false)
  })

  it('只跟那个字本身比，不跟"常听错的"比', () => {
    // bed 的清单里有 bad（常听错）；bag 跟 bad 用小孩的发音听是一样的，但不能因为这样就算 bed
    expect(soundsAlike('bag', 'bad')).toBe(true)
    expect(heardWord(['bag'], ['bed', 'beds', 'bad'])).toBe(false)
  })

  it('大概的声音', () => {
    expect(kidSound('cat')).toEqual(['T', 'a', 'T'])
    expect(kidSound('three')).toEqual(kidSound('tree'))
    expect(kidSound('bike')).toEqual(['P', 'i', 'T'])
    expect(kidSound('yellow')).toEqual(kidSound('lellow'))
    expect(kidSound('')).toEqual([])
  })
})

describe('看图说英文的题目', () => {
  const skills = ['engWords', 'engColors', 'engNumbers'] as const
  const diffs: Difficulty[] = [1, 2, 3]

  for (const skill of skills) {
    for (const d of diffs) {
      it(`${skill} 难度 ${d}`, () => {
        const rng = seededRng(skill.length * 31 + d)
        const seen = new Set<string>()
        for (let i = 0; i < 300; i++) {
          const q = englishQuestion(skill, d, rng) as SpeakQuestion
          expect(q.engine).toBe('speak')
          expect(q.voiceLang).toBe('en')
          expect(q.mode).toBe(d === 1 ? 'repeat' : 'answer')
          // 示范的字自己一定算对
          expect(heardWord([q.word], q.accept)).toBe(true)
          expect(heardWord([q.model], q.accept)).toBe(true)
          // 题目永远是英文
          expect(promptText(q.prompt, 'zh')).toBe(promptText(q.prompt, 'en'))
          if (skill === 'engNumbers') {
            const max = d === 1 ? 3 : d === 2 ? 5 : 10
            expect(q.count).toBeGreaterThanOrEqual(1)
            expect(q.count).toBeLessThanOrEqual(max)
            expect(q.word).toBe(numberEnWord(q.count).word)
          } else {
            expect(q.count).toBe(1)
          }
          if (skill === 'engColors') expect(q.item.color).toBe(q.word)
          seen.add(q.signature)
        }
        expect(seen.size).toBeGreaterThan(3)
      })
    }
  }

  it('跟着说的题目会说出要说的字', () => {
    const q = englishQuestion('engWords', 1, seededRng(1))
    expect(promptText(q.prompt, 'en')).toBe(`${q.model}. Can you say ${q.word}?`)
    expect(promptText(englishQuestion('engNumbers', 2, seededRng(2)).prompt, 'en')).toMatch(/^How many \w+\?$/)
  })

  it('apple 前面用 an', () => {
    const rng = seededRng(5)
    for (let i = 0; i < 200; i++) {
      const q = englishQuestion('engWords', 1, rng)
      if (q.word === 'apple') {
        expect(q.model).toBe("It's an apple")
        return
      }
    }
    throw new Error('没有出现 apple')
  })
})

describe('数学、英文分开练', () => {
  it('英文技能是英文科', () => {
    expect(skillSubject(SKILL_BY_ID.engWords)).toBe('english')
    expect(skillSubject(SKILL_BY_ID.count5)).toBe('math')
  })

  it('选英文只出英文，没选是数学', () => {
    const now = Date.now()
    const en = planSession({}, { questionsPerSession: 8, unlockAll: true, now, rng: seededRng(1), subject: 'english' })
    expect(en.length).toBe(8)
    for (const id of en) expect(skillSubject(SKILL_BY_ID[id])).toBe('english')
    const math = planSession({}, { questionsPerSession: 8, unlockAll: true, now, rng: seededRng(1) })
    for (const id of math) expect(skillSubject(SKILL_BY_ID[id])).toBe('math')
  })
})
