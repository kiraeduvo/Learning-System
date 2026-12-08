import { describe, expect, it } from 'vitest'
import { promptText } from '../i18n'
import { seededRng } from '../rng'
import type { Difficulty } from '../types'
import { clockQuestion, moneyQuestion, notesFor } from './moneyClock'

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)

describe('认识钱', () => {
  it('用 RM5 和 RM1 凑', () => {
    expect(notesFor(7)).toEqual([5, 1, 1])
    expect(notesFor(10)).toEqual([5, 5])
    expect(notesFor(4)).toEqual([1, 1, 1, 1])
  })

  it('每一题：答案对、选项不一样', () => {
    const rng = seededRng(7)
    for (const d of [1, 2, 3] as Difficulty[])
      for (let i = 0; i < 200; i++) {
        const q = moneyQuestion(d, rng)
        const amounts = q.options.map((o) => (o.type === 'money' ? sum(o.notes) : -1))
        expect(new Set(amounts).size).toBe(amounts.length)
        expect(q.options).toHaveLength(d === 1 ? 3 : 4)
        if (q.prompt.key !== 'findMoney') throw new Error('prompt')
        expect(amounts[q.answerIndex]).toBe(q.prompt.amount)
        if (d < 3) expect(q.options.every((o) => o.type === 'money' && o.notes.length === 1)).toBe(true)
        else expect(q.prompt.amount).toBeGreaterThanOrEqual(2)
      }
  })

  it('念的题目', () => {
    expect(promptText({ key: 'findMoney', amount: 2 }, 'zh')).toBe('哪一个是两令吉？')
    expect(promptText({ key: 'findMoney', amount: 50 }, 'ms')).toBe('Yang mana lima puluh ringgit?')
    expect(promptText({ key: 'findMoney', amount: 5 }, 'en')).toBe('Which one is five ringgit?')
  })
})

describe('看时钟', () => {
  it('每一题：答案对、选项不一样；整点的时针分得开', () => {
    const rng = seededRng(11)
    for (const d of [1, 2, 3] as Difficulty[])
      for (let i = 0; i < 200; i++) {
        const q = clockQuestion(d, rng)
        const times = q.options.map((o) => (o.type === 'clock' ? `${o.hour}:${o.minute}` : ''))
        expect(new Set(times).size).toBe(times.length)
        expect(q.options).toHaveLength(d === 1 ? 3 : 4)
        if (q.prompt.key !== 'findClock') throw new Error('prompt')
        expect(times[q.answerIndex]).toBe(`${q.prompt.hour}:${q.prompt.minute}`)
        if (d < 3) {
          const hours = q.options.map((o) => (o.type === 'clock' ? o.hour : 0))
          for (const a of hours) for (const b of hours) if (a !== b) expect(Math.min(Math.abs(a - b), 12 - Math.abs(a - b))).toBeGreaterThanOrEqual(2)
        } else {
          // 同一个小时的整点和半点都在
          expect(times).toContain(`${q.prompt.hour}:0`)
          expect(times).toContain(`${q.prompt.hour}:30`)
        }
      }
  })

  it('念的题目', () => {
    expect(promptText({ key: 'findClock', hour: 2, minute: 0 }, 'zh')).toBe('哪一个钟是两点？')
    expect(promptText({ key: 'findClock', hour: 3, minute: 30 }, 'zh')).toBe('哪一个钟是三点半？')
    expect(promptText({ key: 'findClock', hour: 3, minute: 30 }, 'ms')).toBe('Jam yang mana pukul tiga setengah?')
    expect(promptText({ key: 'findClock', hour: 12, minute: 0 }, 'en')).toBe("Which clock shows twelve o'clock?")
  })
})
