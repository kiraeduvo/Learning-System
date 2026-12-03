// 换装：主角可以戴的东西（帽子、眼镜、脖子）。集到一定的星星就开放（不用花掉星星）。
// 星星只会越来越多：每次练习大约 8 颗，一开始几乎每次都开放新东西，后面慢慢拉开。
// 每件东西的图在 src/ui/outfitArt.tsx。

import type { AvatarId, Lang, Outfit } from './types'

export type OutfitSlot = keyof Outfit

export const OUTFIT_SLOTS: OutfitSlot[] = ['hat', 'glasses', 'neck']

export interface OutfitItem {
  id: string
  slot: OutfitSlot
  /** 总共集到几颗星星就开放 */
  stars: number
  /** 家长区 / 测试用的名字 */
  nameZh: string
  /** 读给孩子听的名字 */
  name: Record<Lang, string>
}

type Def = [id: string, slot: OutfitSlot, stars: number, zh: string, ms: string, en: string]

// 按开放的顺序排（星星数不会变少）；三个位置轮流开放
const DEFS: Def[] = [
  ['party-hat', 'hat', 0, '派对帽', 'Topi parti', 'Party hat'],
  ['round-glasses', 'glasses', 0, '圆眼镜', 'Cermin mata bulat', 'Round glasses'],
  ['red-bow', 'neck', 0, '红领结', 'Tali leher kupu-kupu merah', 'Red bow tie'],
  ['cap', 'hat', 5, '鸭舌帽', 'Topi besbol', 'Cap'],
  ['heart-glasses', 'glasses', 10, '爱心眼镜', 'Cermin mata bentuk hati', 'Heart glasses'],
  ['scarf', 'neck', 15, '围巾', 'Mafela', 'Scarf'],
  ['crown', 'hat', 20, '皇冠', 'Mahkota', 'Crown'],
  ['star-glasses', 'glasses', 30, '星星眼镜', 'Cermin mata bintang', 'Star glasses'],
  ['bell', 'neck', 40, '小铃铛', 'Loceng kecil', 'Little bell'],
  ['songkok', 'hat', 50, '宋谷帽', 'Songkok', 'Songkok'],
  ['sunglasses', 'glasses', 60, '太阳眼镜', 'Cermin mata hitam', 'Sunglasses'],
  ['blue-bow', 'neck', 70, '蓝领结', 'Tali leher kupu-kupu biru', 'Blue bow tie'],
  ['flower-crown', 'hat', 80, '花环', 'Mahkota bunga', 'Flower crown'],
  ['medal', 'neck', 100, '金牌', 'Pingat emas', 'Gold medal'],
  ['chef-hat', 'hat', 120, '厨师帽', 'Topi cef', 'Chef hat'],
  ['goggles', 'glasses', 140, '泳镜', 'Gogal renang', 'Swimming goggles'],
  ['necklace', 'neck', 160, '彩珠项链', 'Kalung manik', 'Bead necklace'],
  ['beanie', 'hat', 180, '毛线帽', 'Topi bulu', 'Woolly hat'],
  ['cowboy-hat', 'hat', 200, '牛仔帽', 'Topi koboi', 'Cowboy hat'],
  ['bandana', 'neck', 225, '三角巾', 'Bandana', 'Bandana'],
  ['hero-mask', 'glasses', 250, '英雄眼罩', 'Topeng adiwira', 'Hero mask'],
  ['pirate-hat', 'hat', 280, '海盗帽', 'Topi lanun', 'Pirate hat'],
  ['ribbon', 'neck', 320, '大蝴蝶结', 'Reben besar', 'Big ribbon'],
  ['wizard-hat', 'hat', 360, '魔法帽', 'Topi ahli sihir', 'Wizard hat'],
]

export const OUTFIT_ITEMS: OutfitItem[] = DEFS.map(([id, slot, stars, zh, ms, en]) => ({
  id,
  slot,
  stars,
  nameZh: zh,
  name: { zh, ms, en },
}))

export const OUTFIT_BY_ID: Record<string, OutfitItem> = Object.fromEntries(OUTFIT_ITEMS.map((it) => [it.id, it]))

export function isItemUnlocked(item: OutfitItem, totalStars: number): boolean {
  return totalStars >= item.stars
}

/** 某个位置的全部东西（按开放顺序） */
export function itemsForSlot(slot: OutfitSlot): OutfitItem[] {
  return OUTFIT_ITEMS.filter((it) => it.slot === slot)
}

/** 星星从 before 变成 after 时，新开放的东西 */
export function unlockedBetween(before: number, after: number): OutfitItem[] {
  return OUTFIT_ITEMS.filter((it) => it.stars > before && it.stars <= after)
}

/** 已经开放、但是还没在衣柜里看过的东西 */
export function unseenItems(totalStars: number, seen: readonly string[]): OutfitItem[] {
  return OUTFIT_ITEMS.filter((it) => isItemUnlocked(it, totalStars) && !seen.includes(it.id))
}

/** 下一件会开放的东西（全部开放了就是 null） */
export function nextLocked(totalStars: number): OutfitItem | null {
  return OUTFIT_ITEMS.find((it) => !isItemUnlocked(it, totalStars)) ?? null
}

/** 装扮里的东西还在不在、放的位置对不对（旧资料可能有已经拿掉的东西） */
export function wornItem(outfit: Outfit, slot: OutfitSlot): OutfitItem | null {
  const id = outfit[slot]
  const it = id ? OUTFIT_BY_ID[id] : undefined
  return it && it.slot === slot ? it : null
}

export const CHARACTERS: AvatarId[] = ['bear', 'bunny', 'chick', 'cat']

/** 主角的名字（读给孩子听） */
export const CHARACTER_NAMES: Record<AvatarId, Record<Lang, string>> = {
  bear: { zh: '小熊', ms: 'Beruang', en: 'Bear' },
  bunny: { zh: '小兔', ms: 'Arnab', en: 'Bunny' },
  chick: { zh: '小鸡', ms: 'Anak ayam', en: 'Chick' },
  cat: { zh: '小猫', ms: 'Kucing', en: 'Cat' },
}

/** 衣柜和奖励画面用的话（孩子看不懂字，主要是读出来） */
export const OUTFIT_TEXT = {
  newOutfit: { zh: '你得到新的装扮！', ms: 'Kamu dapat aksesori baru!', en: 'You got a new outfit!' },
  locked: {
    zh: '集到 {n} 颗星星就可以戴',
    ms: 'Kumpul {n} bintang untuk memakainya',
    en: 'Collect {n} stars to wear this',
  },
  none: { zh: '不戴', ms: 'Tanggalkan', en: 'Take it off' },
  hat: { zh: '帽子', ms: 'Topi', en: 'Hats' },
  glasses: { zh: '眼镜', ms: 'Cermin mata', en: 'Glasses' },
  neck: { zh: '领结和围巾', ms: 'Leher', en: 'Bows and scarves' },
} satisfies Record<string, Record<Lang, string>>

export function outfitText(key: keyof typeof OUTFIT_TEXT, lang: Lang, vars: Record<string, string | number> = {}): string {
  return OUTFIT_TEXT[key][lang].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))
}
