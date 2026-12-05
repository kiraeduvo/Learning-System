import { describe, expect, it } from 'vitest'
import {
  BOX_PRICE,
  coinsFor,
  collectibleSay,
  COLLECTIBLES,
  missingIn,
  openBox,
  SERIES,
  seriesItems,
} from './collection'
import { seededRng } from './rng'

/** Emoji 12.0 以前的（旧手机也看得到） */
const OLD_EMOJI = new Set('🦊🐿🦔🦌🦉🦝🐠🦀🐢🐙🐬🐳🦎🐍🐊🦕🦖🐉🐝🐞🦋🦜🦚🦄'.match(/\p{Extended_Pictographic}/gu))

describe('盲盒', () => {
  it('四套、每套 6 只，id 不重复，图是旧手机也看得到的', () => {
    expect(SERIES).toHaveLength(4)
    for (const s of SERIES) {
      const items = seriesItems(s.id)
      expect(items).toHaveLength(6)
      expect(items.filter((c) => c.rarity === 'super')).toHaveLength(1)
    }
    expect(new Set(COLLECTIBLES.map((c) => c.id)).size).toBe(COLLECTIBLES.length)
    for (const c of COLLECTIBLES) expect(OLD_EMOJI.has(c.emoji.match(/\p{Extended_Pictographic}/u)![0]), c.id).toBe(true)
    expect(BOX_PRICE).toBe(30)
  })

  it('先给还没有的；集齐了就是 null', () => {
    const rng = seededRng(3)
    for (const s of SERIES) {
      const owned: string[] = []
      for (let i = 0; i < 6; i++) {
        const c = openBox(s.id, owned, rng)!
        expect(c.series).toBe(s.id)
        expect(owned).not.toContain(c.id)
        owned.push(c.id)
      }
      expect(missingIn(s.id, owned)).toEqual([])
      expect(openBox(s.id, owned, rng)).toBeNull()
    }
  })

  it('稀有的比较难抽到', () => {
    const rng = seededRng(9)
    const n: Record<string, number> = {}
    for (let i = 0; i < 6000; i++) {
      const c = openBox('dino', [], rng)!
      n[c.rarity] = (n[c.rarity] ?? 0) + 1
    }
    // 3 普通 ×6、2 稀有 ×3、1 超稀有 ×1 → 18 : 6 : 1
    expect(n.common / 6000).toBeCloseTo(18 / 25, 1)
    expect(n.super / 6000).toBeGreaterThan(0.02)
    expect(n.super / 6000).toBeLessThan(0.07)
  })

  it('念的时候 a / an 对', () => {
    expect(collectibleSay(COLLECTIBLES.find((c) => c.id === 'owl')!)).toBe('An owl!')
    expect(collectibleSay(COLLECTIBLES.find((c) => c.id === 'octopus')!)).toBe('An octopus!')
    expect(collectibleSay(COLLECTIBLES.find((c) => c.id === 'unicorn')!)).toBe('A unicorn!')
    expect(collectibleSay(COLLECTIBLES.find((c) => c.id === 'fox')!)).toBe('A fox!')
  })
})

describe('金币', () => {
  it('一题 1 个；闯关多一颗星 +5；第一次过 👑 关 +10', () => {
    expect(coinsFor({ correct: 8 })).toBe(8)
    expect(coinsFor({ correct: 5, level: { stars: 2, best: 0, crown: false } })).toBe(15)
    expect(coinsFor({ correct: 5, level: { stars: 3, best: 2, crown: false } })).toBe(10)
    // 重玩没有更好：只有答对的
    expect(coinsFor({ correct: 5, level: { stars: 2, best: 3, crown: true } })).toBe(5)
    expect(coinsFor({ correct: 5, level: { stars: 3, best: 0, crown: true } })).toBe(30)
    // 没做完
    expect(coinsFor({ correct: 2, level: { stars: 0, best: 0, crown: true } })).toBe(2)
  })
})
