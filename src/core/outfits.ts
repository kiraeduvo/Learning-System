// 换装：主角可以戴的东西（帽子、眼镜、脖子）。集到一定的星星就开放（不用花掉星星）。
// （先放一个简单可用的版本；完整版由负责这个功能的 agent 完成）

import type { Outfit } from './types'

export type OutfitSlot = keyof Outfit

export interface OutfitItem {
  id: string
  slot: OutfitSlot
  /** 总共集到几颗星星就开放 */
  stars: number
  /** 家长区 / 测试用的名字 */
  nameZh: string
}

export const OUTFIT_ITEMS: OutfitItem[] = [
  { id: 'party-hat', slot: 'hat', stars: 0, nameZh: '派对帽' },
  { id: 'round-glasses', slot: 'glasses', stars: 10, nameZh: '圆眼镜' },
  { id: 'red-bow', slot: 'neck', stars: 20, nameZh: '红色领结' },
]

export function isItemUnlocked(item: OutfitItem, totalStars: number): boolean {
  return totalStars >= item.stars
}
