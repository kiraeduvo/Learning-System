import { describe, expect, it } from 'vitest'
import { generateQuestion } from './generators'
import { LESSON_BY_ID, LESSONS } from './lessons'

describe('lessons', () => {
  it('ids are unique and indexed', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length)
    for (const l of LESSONS) expect(LESSON_BY_ID[l.id]).toBe(l)
  })

  it('every step speaks all three languages and visuals stay on the board', () => {
    for (const l of LESSONS) {
      expect(l.steps.length).toBeGreaterThan(3)
      for (const lang of ['zh', 'ms', 'en'] as const) expect(l.title[lang]).toBeTruthy()
      for (const s of l.steps) {
        for (const lang of ['zh', 'ms', 'en'] as const) expect(s.say[lang].trim()).not.toBe('')
        const ids = s.show.map((v) => v.id)
        expect(new Set(ids).size).toBe(ids.length)
        for (const v of s.show) {
          expect(v.x).toBeGreaterThanOrEqual(0)
          expect(v.x).toBeLessThanOrEqual(1)
          expect(v.y).toBeGreaterThanOrEqual(0)
          expect(v.y).toBeLessThanOrEqual(1)
          expect(v.size).toBeGreaterThan(0)
          expect(v.size).toBeLessThanOrEqual(0.75)
        }
      }
    }
  })

  it('quiz questions can be generated', () => {
    for (const l of LESSONS) {
      expect(l.quiz.length).toBe(4)
      for (const d of l.quiz) {
        const q = generateQuestion(l.skill, d, Math.random, [])
        expect(q.engine).toBe('choice')
      }
    }
  })
})
