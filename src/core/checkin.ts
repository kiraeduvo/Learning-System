// 每日打卡：每天玩过一次（练习、闯关、故事、小游戏、聊天都算）就自动盖一个章。
// 连续 7 天、14 天、21 天……每满 7 天送 STREAK_BONUS 个金币。

import type { ChildProfile } from './types'
import { dateKey } from './dates'

export const STREAK_GOAL = 7
export const STREAK_BONUS = 20
/** 最多记多少天（一年多一点） */
export const CHECKIN_KEEP = 400

/** 章的图案（按日期轮流，Emoji 12.0 以前的） */
export const STAMPS = ['🐻', '🐰', '🐱', '🐶', '🦊', '🐼', '🐸', '🐵', '🐯', '🐨', '🐷', '🦁']

export function stampFor(day: string): string {
  const [y, m, d] = day.split('-').map(Number)
  return STAMPS[(y * 372 + m * 31 + d) % STAMPS.length]
}

function shiftDay(day: string, by: number): string {
  const [y, m, d] = day.split('-').map(Number)
  // 中午算，避开夏令时
  return dateKey(new Date(y, m - 1, d + by, 12).getTime())
}

/** 连续几天（今天还没盖章的话，从昨天往回算） */
export function streakOn(days: readonly string[], today: string): number {
  const set = new Set(days)
  let day = set.has(today) ? today : shiftDay(today, -1)
  let n = 0
  while (set.has(day)) {
    n++
    day = shiftDay(day, -1)
  }
  return n
}

/** 到下一次送金币还差几天（今天已经盖章的话从今天算） */
export function daysToBonus(streak: number): number {
  return STREAK_GOAL - (streak % STREAK_GOAL)
}

export interface Stamp {
  day: string
  emoji: string
  streak: number
  bonus: number
}

/** 今天第一次玩完：盖章（连续满 7 天送金币）。今天已经盖过就是 stamp: null */
export function stampToday(c: ChildProfile, now: number): { child: ChildProfile; stamp: Stamp | null } {
  const day = dateKey(now)
  if (c.checkins.includes(day)) return { child: c, stamp: null }
  const checkins = [...c.checkins, day].sort().slice(-CHECKIN_KEEP)
  const streak = streakOn(checkins, day)
  const bonus = streak % STREAK_GOAL === 0 ? STREAK_BONUS : 0
  return {
    child: { ...c, checkins, coins: c.coins + bonus },
    stamp: { day, emoji: stampFor(day), streak, bonus },
  }
}

/** 旧资料没有打卡：用练习纪录补回来 */
export function checkinsFromSessions(sessions: readonly { date?: unknown }[]): string[] {
  const days = sessions.map((s) => s.date).filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
  return [...new Set(days)].sort().slice(-CHECKIN_KEEP)
}

/** 一个月的格子（星期日开头）；不是这个月的格子是 null */
export function monthGrid(year: number, month: number): (string | null)[][] {
  const first = new Date(year, month, 1).getDay()
  const days = new Date(year, month + 1, 0).getDate()
  const cells: (string | null)[] = Array.from({ length: first }, () => null)
  for (let d = 1; d <= days; d++) cells.push(dateKey(new Date(year, month, d, 12).getTime()))
  while (cells.length % 7) cells.push(null)
  const weeks: (string | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

/** 这个月盖了几个章 */
export function stampsInMonth(days: readonly string[], year: number, month: number): number {
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`
  return days.filter((d) => d.startsWith(prefix)).length
}
