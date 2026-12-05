import { describe, expect, it } from 'vitest'
import { dateKey } from './dates'
import { activityLog, reportText, weeklyReport } from './report'
import { newChild } from '../services/storage'
import type { SessionLog } from './types'

const NOW = new Date(2026, 11, 5, 20, 0).getTime()
const DAY = 24 * 3600 * 1000

function log(daysAgo: number, bySkill: SessionLog['bySkill'], extra: Partial<SessionLog> = {}): SessionLog {
  const t = NOW - daysAgo * DAY - 3600 * 1000
  const v = Object.values(bySkill ?? {}) as [number, number][]
  return {
    date: dateKey(t),
    startedAt: t,
    durationSec: 300,
    questions: v.reduce((a, x) => a + x[0], 0),
    firstTryCorrect: v.reduce((a, x) => a + x[1], 0),
    skills: [],
    bySkill,
    ...extra,
  }
}

describe('每周报告', () => {
  it('最近 7 天跟上一周分开算；每个游戏的题数、做得好 / 要多练', () => {
    const c = newChild('Mia', 2022, 'bear', 'zh')
    c.sessions = [
      log(0, { engAnimals: [10, 9], count5: [5, 2] }),
      log(2, { engAnimals: [5, 5], engColors: [6, 3] }),
      log(2, undefined, { kind: 'story', questions: 2, firstTryCorrect: 2, durationSec: 120 }),
      log(6, { count5: [4, 1] }),
      // 上一周
      log(8, { engAnimals: [10, 5] }),
      log(20, { engAnimals: [10, 10] }),
    ]
    const r = weeklyReport(c, NOW)
    expect(r.days).toHaveLength(7)
    expect(r.days[6].date).toBe(dateKey(NOW))
    expect(r.days.filter((d) => d.played).map((d) => d.date)).toEqual([dateKey(NOW - 6 * DAY), dateKey(NOW - 2 * DAY), dateKey(NOW)])
    expect(r.week.days).toBe(3)
    expect(r.week.questions).toBe(10 + 5 + 5 + 6 + 2 + 4)
    expect(r.prev.questions).toBe(10)
    expect(r.stories).toBe(1)
    const animals = r.skills.find((s) => s.id === 'engAnimals')!
    expect([animals.questions, animals.firstTry]).toEqual([15, 14])
    expect(r.strong.map((s) => s.id)).toEqual(['engAnimals'])
    expect(r.weak.map((s) => s.id)).toEqual(['count5', 'engColors'])
    expect(r.subjects.english.questions).toBe(21)
    expect(r.subjects.math.questions).toBe(9)
    expect(r.tips.join()).toContain('要多练')
    expect(r.tips.join()).toContain('做得很好')
    const text = reportText(c, r)
    expect(text).toContain('Mia')
    expect(text).toContain('玩了 3 天')
  })

  it('没有玩：提醒每天一点点；旧的记录（没有每个游戏）也算进总数', () => {
    const c = newChild('Mia', 2022, 'bear', 'zh')
    expect(weeklyReport(c, NOW).tips[0]).toContain('还没有玩')
    c.sessions = [{ date: dateKey(NOW), startedAt: NOW - 1000, durationSec: 60, questions: 8, firstTryCorrect: 6, skills: ['count5'] }]
    const r = weeklyReport(c, NOW)
    expect(r.week.questions).toBe(8)
    expect(r.skills).toEqual([])
  })

  it('故事、小游戏的记录', () => {
    const l = activityLog('game', NOW - 90_000, 8, 7, NOW)
    expect(l).toMatchObject({ kind: 'game', questions: 8, firstTryCorrect: 7, durationSec: 90, skills: [] })
  })
})
