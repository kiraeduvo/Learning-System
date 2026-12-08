import { describe, expect, it } from 'vitest'
import { checkinsFromSessions, daysToBonus, monthGrid, stampFor, stampToday, STREAK_BONUS, streakOn } from './checkin'
import type { ChildProfile } from './types'

const at = (day: string) => new Date(`${day}T10:00:00`).getTime()
const kid = (checkins: string[], coins = 0) => ({ checkins, coins }) as unknown as ChildProfile

describe('每日打卡', () => {
  it('连续几天：今天没盖从昨天算，断了就重来', () => {
    const days = ['2026-11-28', '2026-11-30', '2026-12-01', '2026-12-02']
    expect(streakOn(days, '2026-12-02')).toBe(3)
    expect(streakOn(days, '2026-12-03')).toBe(3)
    expect(streakOn(days, '2026-12-04')).toBe(0)
    // 跨年
    expect(streakOn(['2026-12-31', '2027-01-01'], '2027-01-01')).toBe(2)
  })

  it('一天只盖一次；满 7 天送金币', () => {
    let c = kid([], 5)
    const got: number[] = []
    for (let d = 1; d <= 15; d++) {
      const day = `2026-12-${String(d).padStart(2, '0')}`
      const r = stampToday(c, at(day))
      expect(r.stamp?.day).toBe(day)
      got.push(r.stamp!.bonus)
      c = r.child
      expect(stampToday(c, at(day) + 3600_000).stamp).toBeNull()
    }
    expect(got.filter((b) => b > 0)).toEqual([STREAK_BONUS, STREAK_BONUS])
    expect(got[6]).toBe(STREAK_BONUS)
    expect(got[13]).toBe(STREAK_BONUS)
    expect(c.coins).toBe(5 + 2 * STREAK_BONUS)
    expect(c.checkins).toHaveLength(15)
    expect(daysToBonus(15)).toBe(6)
    expect(daysToBonus(14)).toBe(7)
  })

  it('旧资料用练习纪录补回来', () => {
    expect(checkinsFromSessions([{ date: '2026-12-02' }, { date: '2026-12-01' }, { date: '2026-12-02' }, { date: 3 }, {}])).toEqual([
      '2026-12-01',
      '2026-12-02',
    ])
  })

  it('月历：星期日开头，一周 7 格', () => {
    const weeks = monthGrid(2026, 11) // 2026 年 12 月 1 日是星期二
    expect(weeks[0]).toEqual([null, null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'])
    expect(weeks.every((w) => w.length === 7)).toBe(true)
    expect(weeks.flat().filter(Boolean)).toHaveLength(31)
    expect(monthGrid(2027, 1).flat().filter(Boolean)).toHaveLength(28)
  })

  it('章的图案每天固定', () => {
    expect(stampFor('2026-12-05')).toBe(stampFor('2026-12-05'))
    expect(new Set(['01', '02', '03', '04'].map((d) => stampFor(`2026-12-${d}`))).size).toBe(4)
  })
})
