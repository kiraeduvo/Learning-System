import { describe, expect, it } from 'vitest'
import { promptText } from '../i18n'
import { seededRng } from '../rng'
import type { Difficulty } from '../types'
import { SOLID_THINGS, SOLIDS, solidsQuestion } from './solids'

const OLD_EMOJI = new Set('⚽🏀🍊🌍🎲🧊🥫🔋🥁🍦📦🧱')

describe('立体形状', () => {
  it('每一题：答案对、不重复；难度 2 正方体和长方体不会一起出', () => {
    const rng = seededRng(5)
    for (const d of [1, 2, 3] as Difficulty[])
      for (let i = 0; i < 300; i++) {
        const q = solidsQuestion(d, rng)
        if (q.prompt.key !== 'findSolid') throw new Error('prompt')
        expect(q.options).toHaveLength(d === 1 ? 3 : 4)
        const keys = q.options.map((o) => (o.type === 'solid' ? o.solid : o.type === 'thing' ? o.emoji : ''))
        expect(new Set(keys).size).toBe(keys.length)
        const ans = q.options[q.answerIndex]
        if (d < 3) {
          expect(ans.type === 'solid' && ans.solid).toBe(q.prompt.solid)
          if (d === 2) expect(keys.includes('cube') && keys.includes('cuboid')).toBe(false)
        } else {
          expect(ans.type === 'thing' && SOLID_THINGS[q.prompt.solid].includes(ans.emoji)).toBe(true)
        }
      }
  })

  it('生活里的东西都是旧手机看得到的 emoji', () => {
    for (const s of SOLIDS) for (const e of SOLID_THINGS[s]) expect(OLD_EMOJI.has(e), e).toBe(true)
  })

  it('念的题目', () => {
    expect(promptText({ key: 'findSolid', solid: 'cylinder' }, 'zh')).toBe('哪一个是圆柱体？')
    expect(promptText({ key: 'findSolid', solid: 'cone' }, 'ms')).toBe('Yang mana kon?')
    expect(promptText({ key: 'findSolid', solid: 'cube' }, 'en')).toBe('Which one is a cube?')
  })
})
