// 金币 + 盲盒：玩游戏得金币，用金币开盲盒，收集小动物（每一只都有英文名字）。
//
// 金币：每答对一题 1 个；闯关多拿到一颗星 +5；第一次过 👑 关 +10。
// 盲盒：一盒 30 个金币，四套、每套 6 只。先给还没有的（4 岁小孩抽到一样的会难过），
//   稀有的比较难抽到：普通 6、稀有 3、超稀有 1。一套集齐了就不能再买那一套。
// 图都是 Emoji 12.0 以前的（旧手机也看得到）。

import type { Rng } from './rng'

export type Rarity = 'common' | 'rare' | 'super'

export interface SeriesDef {
  id: string
  nameZh: string
  nameMs: string
  nameEn: string
  emoji: string
  /** 盒子的颜色 */
  color: string
  dark: string
}

export interface Collectible {
  id: string
  series: string
  emoji: string
  /** 英文名字（开到的时候念 Wow! A fox!） */
  en: string
  rarity: Rarity
}

export const BOX_PRICE = 30
/** 新的小朋友（还有原来的存档）一开始有的金币：马上可以开第一盒 */
export const START_COINS = 30

export const SERIES: SeriesDef[] = [
  { id: 'forest', nameZh: '森林朋友', nameMs: 'Kawan Hutan', nameEn: 'Forest Friends', emoji: '🌲', color: '#5cbf6a', dark: '#3d9a4c' },
  { id: 'sea', nameZh: '海洋朋友', nameMs: 'Kawan Laut', nameEn: 'Sea Friends', emoji: '🌊', color: '#4a90e2', dark: '#2f6fbd' },
  { id: 'dino', nameZh: '恐龙乐园', nameMs: 'Dunia Dinosaur', nameEn: 'Dino Land', emoji: '🌋', color: '#f08a3c', dark: '#c96a22' },
  { id: 'sky', nameZh: '天空朋友', nameMs: 'Kawan Langit', nameEn: 'Sky Friends', emoji: '🌈', color: '#b57cf2', dark: '#8d55cc' },
]

type Def = [id: string, emoji: string, en: string, rarity: Rarity]

const DEFS: Record<string, Def[]> = {
  forest: [
    ['fox', '🦊', 'fox', 'common'],
    ['squirrel', '🐿️', 'squirrel', 'common'],
    ['hedgehog', '🦔', 'hedgehog', 'common'],
    ['deer', '🦌', 'deer', 'rare'],
    ['owl', '🦉', 'owl', 'rare'],
    ['raccoon', '🦝', 'raccoon', 'super'],
  ],
  sea: [
    ['fish', '🐠', 'fish', 'common'],
    ['crab', '🦀', 'crab', 'common'],
    ['turtle', '🐢', 'turtle', 'common'],
    ['octopus', '🐙', 'octopus', 'rare'],
    ['dolphin', '🐬', 'dolphin', 'rare'],
    ['whale', '🐳', 'whale', 'super'],
  ],
  dino: [
    ['lizard', '🦎', 'lizard', 'common'],
    ['snake', '🐍', 'snake', 'common'],
    ['crocodile', '🐊', 'crocodile', 'common'],
    ['dinosaur', '🦕', 'dinosaur', 'rare'],
    ['t-rex', '🦖', 'T-rex', 'rare'],
    ['dragon', '🐉', 'dragon', 'super'],
  ],
  sky: [
    ['bee', '🐝', 'bee', 'common'],
    ['ladybug', '🐞', 'ladybug', 'common'],
    ['butterfly', '🦋', 'butterfly', 'common'],
    ['parrot', '🦜', 'parrot', 'rare'],
    ['peacock', '🦚', 'peacock', 'rare'],
    ['unicorn', '🦄', 'unicorn', 'super'],
  ],
}

export const COLLECTIBLES: Collectible[] = SERIES.flatMap((s) =>
  DEFS[s.id].map(([id, emoji, en, rarity]) => ({ id, series: s.id, emoji, en, rarity })),
)

export const COLLECTIBLE_BY_ID: Record<string, Collectible> = Object.fromEntries(COLLECTIBLES.map((c) => [c.id, c]))

export const RARITY_WEIGHT: Record<Rarity, number> = { common: 6, rare: 3, super: 1 }

export function seriesItems(series: string): Collectible[] {
  return COLLECTIBLES.filter((c) => c.series === series)
}

/** 这一套还没有的 */
export function missingIn(series: string, owned: readonly string[]): Collectible[] {
  return seriesItems(series).filter((c) => !owned.includes(c.id))
}

/** 开盲盒：从还没有的里面抽（稀有的比较难抽到）；集齐了就是 null */
export function openBox(series: string, owned: readonly string[], rng: Rng): Collectible | null {
  const pool = missingIn(series, owned)
  if (!pool.length) return null
  const total = pool.reduce((s, c) => s + RARITY_WEIGHT[c.rarity], 0)
  let r = rng() * total
  for (const c of pool) {
    r -= RARITY_WEIGHT[c.rarity]
    if (r < 0) return c
  }
  return pool[pool.length - 1]
}

/** 念出来：A fox! / An owl! */
export function collectibleSay(c: Collectible): string {
  const name = c.en
  // unicorn 念起来是 you-nicorn，用 a
  return `${/^[aeio]|^u(?!ni)/i.test(name) ? 'An' : 'A'} ${name}!`
}

/** 这次练习得到几个金币 */
export function coinsFor(r: {
  /** 答对几题 */
  correct: number
  /** 闯关：这次的星星、原来最好的星星、是不是 👑 关 */
  level?: { stars: number; best: number; crown: boolean }
}): number {
  let coins = r.correct
  if (r.level) {
    coins += 5 * Math.max(0, r.level.stars - r.level.best)
    if (r.level.crown && r.level.stars > 0 && r.level.best === 0) coins += 10
  }
  return coins
}
