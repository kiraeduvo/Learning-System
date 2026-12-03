import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Buddy, LOOKS } from '../ui/Buddy'
import { ITEM_ART } from '../ui/outfitArt'
import {
  CHARACTER_NAMES,
  CHARACTERS,
  isItemUnlocked,
  itemsForSlot,
  nextLocked,
  OUTFIT_ITEMS,
  OUTFIT_SLOTS,
  outfitText,
  unlockedBetween,
  unseenItems,
  wornItem,
} from './outfits'
import type { AvatarId, Lang, Outfit } from './types'

const NONE: Outfit = { hat: null, glasses: null, neck: null }
const LANGS: Lang[] = ['zh', 'ms', 'en']

function draw(character: AvatarId, outfit: Outfit, mood: 'happy' | 'cheer' | 'think' = 'happy'): string {
  return renderToStaticMarkup(createElement(Buddy, { character, outfit, mood, size: 120 }))
}

describe('换装的东西', () => {
  it('id 不重复', () => {
    const ids = OUTFIT_ITEMS.map((it) => it.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('每件东西放的位置都对', () => {
    for (const it of OUTFIT_ITEMS) expect(OUTFIT_SLOTS).toContain(it.slot)
  })

  it('开放要的星星不会变少，至少两件一开始就有', () => {
    for (let i = 1; i < OUTFIT_ITEMS.length; i++)
      expect(OUTFIT_ITEMS[i].stars).toBeGreaterThanOrEqual(OUTFIT_ITEMS[i - 1].stars)
    expect(OUTFIT_ITEMS.filter((it) => it.stars === 0).length).toBeGreaterThanOrEqual(2)
    // 每个位置一开始都有一件可以戴
    for (const slot of OUTFIT_SLOTS) expect(itemsForSlot(slot)[0].stars).toBe(0)
  })

  it('开放的间隔：一开始几乎每次练习（大约 8 颗星）都有新东西', () => {
    const early = OUTFIT_ITEMS.filter((it) => it.stars > 0 && it.stars <= 60)
    expect(early.length).toBeGreaterThanOrEqual(7)
    for (let i = 1; i < OUTFIT_ITEMS.length; i++) expect(OUTFIT_ITEMS[i].stars - OUTFIT_ITEMS[i - 1].stars).toBeLessThanOrEqual(50)
  })

  it('isItemUnlocked：星星够了就开放', () => {
    const item = OUTFIT_ITEMS.find((it) => it.stars === 20)!
    expect(isItemUnlocked(item, 0)).toBe(false)
    expect(isItemUnlocked(item, 19)).toBe(false)
    expect(isItemUnlocked(item, 20)).toBe(true)
    expect(isItemUnlocked(item, 500)).toBe(true)
    expect(OUTFIT_ITEMS.filter((it) => isItemUnlocked(it, 0)).every((it) => it.stars === 0)).toBe(true)
  })

  it('每个位置都有好几件', () => {
    for (const slot of OUTFIT_SLOTS) expect(itemsForSlot(slot).length).toBeGreaterThanOrEqual(5)
    expect(OUTFIT_ITEMS.length).toBeGreaterThanOrEqual(20)
    expect(OUTFIT_ITEMS.length).toBeLessThanOrEqual(26)
  })

  it('三种语言都有名字', () => {
    for (const it of OUTFIT_ITEMS) {
      for (const lang of LANGS) expect(it.name[lang].trim().length).toBeGreaterThan(0)
      expect(it.nameZh).toBe(it.name.zh)
    }
    for (const c of CHARACTERS) for (const lang of LANGS) expect(CHARACTER_NAMES[c][lang].length).toBeGreaterThan(0)
    expect(outfitText('locked', 'zh', { n: 20 })).toContain('20')
    expect(outfitText('locked', 'en', { n: 20 })).toBe('Collect 20 stars to wear this')
  })

  it('unlockedBetween：这一次练习开放的东西', () => {
    expect(unlockedBetween(0, 4)).toEqual([])
    expect(unlockedBetween(0, 5).map((it) => it.id)).toEqual(['cap'])
    expect(unlockedBetween(3, 16).map((it) => it.stars)).toEqual([5, 10, 15])
    // 刚好在门槛上的，算上一次已经开放
    expect(unlockedBetween(5, 9)).toEqual([])
    expect(unlockedBetween(0, 10_000).length).toBe(OUTFIT_ITEMS.filter((it) => it.stars > 0).length)
  })

  it('unseenItems / nextLocked', () => {
    expect(unseenItems(0, []).map((it) => it.stars)).toEqual([0, 0, 0])
    const seen = OUTFIT_ITEMS.filter((it) => it.stars <= 10).map((it) => it.id)
    expect(unseenItems(10, seen)).toEqual([])
    expect(unseenItems(20, seen).map((it) => it.stars)).toEqual([15, 20])
    expect(nextLocked(0)?.stars).toBe(5)
    expect(nextLocked(10_000)).toBeNull()
  })

  it('wornItem：不认识的东西、放错位置的都不算', () => {
    expect(wornItem({ ...NONE, hat: 'crown' }, 'hat')?.id).toBe('crown')
    expect(wornItem({ ...NONE, hat: 'red-bow' }, 'hat')).toBeNull()
    expect(wornItem({ ...NONE, hat: 'gone-hat' }, 'hat')).toBeNull()
    expect(wornItem(NONE, 'neck')).toBeNull()
  })
})

describe('主角的图', () => {
  it('每件东西都有图，而且是同一个位置', () => {
    for (const it of OUTFIT_ITEMS) {
      expect(ITEM_ART[it.id], it.id).toBeDefined()
      expect(ITEM_ART[it.id].slot).toBe(it.slot)
    }
    // 没有多出来的图
    expect(Object.keys(ITEM_ART).sort()).toEqual(OUTFIT_ITEMS.map((it) => it.id).sort())
  })

  it('四个角色戴每一件东西都画得出来', () => {
    for (const c of CHARACTERS) {
      for (const it of OUTFIT_ITEMS) {
        const svg = draw(c, { ...NONE, [it.slot]: it.id })
        expect(svg, `${c} ${it.id}`).toContain(`data-buddy="${c}"`)
        expect(svg, `${c} ${it.id}`).toContain(`data-outfit-item="${it.id}"`)
      }
    }
  })

  it('三种表情，全身装扮也画得出来', () => {
    const full: Outfit = { hat: 'cowboy-hat', glasses: 'sunglasses', neck: 'scarf' }
    for (const c of CHARACTERS) {
      for (const mood of ['happy', 'cheer', 'think'] as const) {
        const svg = draw(c, full, mood)
        expect(svg).toContain(`data-mood="${mood}"`)
        for (const id of Object.values(full)) expect(svg).toContain(`data-outfit-item="${id}"`)
      }
    }
  })

  it('不认识的东西不画，也不会坏掉', () => {
    const svg = draw('cat', { hat: 'old-hat', glasses: 'crown', neck: null })
    expect(svg).toContain('data-buddy="cat"')
    expect(svg).not.toContain('data-outfit-item')
  })

  it('眼镜对准眼睛、帽子在头顶、领结在下巴', () => {
    for (const c of CHARACTERS) {
      const look = LOOKS[c]
      // 张开的左眼（椭圆）就在眼镜的位置
      const eye = draw(c, NONE).match(/<ellipse cx="44" cy="([\d.]+)"/)
      expect(eye, c).not.toBeNull()
      expect(Number(eye![1])).toBe(look.glasses.y)
      expect(look.glasses.x).toBe(60)
      const top = look.head.cy - look.head.ry
      const chin = look.head.cy + look.head.ry
      expect(Math.abs(look.hat.y - top), c).toBeLessThanOrEqual(1)
      expect(Math.abs(look.neck.y - chin), c).toBeLessThanOrEqual(1.5)
    }
  })

  it('耳朵从帽子穿出来时，用每个主角自己的 clipPath（同一页有好几个主角也不会混）', () => {
    const a = draw('bear', { ...NONE, hat: 'cowboy-hat' })
    const ids = [...a.matchAll(/clipPath id="([^"]+)"/g)].map((m) => m[1])
    expect(ids.length).toBe(1)
    expect(a).toContain(`clip-path="url(#${ids[0]})"`)
    // 小鸡没有耳朵：戴帽子就不画头上的毛，也不用 clipPath
    expect(draw('chick', { ...NONE, hat: 'cowboy-hat' })).not.toContain('clipPath')
  })
})
