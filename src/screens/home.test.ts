import { describe, expect, it } from 'vitest'
import { dateKey } from '../core/dates'
import { levelsFor } from '../core/levels'
import { newChild } from '../services/storage'
import { nextAction } from './Home'

const NOW = new Date(2026, 11, 8, 10).getTime()

describe('nextAction', () => {
  it('suggests today’s practice before the first stamp of the day', () => {
    const c = newChild('Mia', 2022, 'bear', 'zh')
    expect(nextAction(c, NOW).kind).toBe('practice')
  })

  it('suggests the first unfinished level once today is stamped', () => {
    const c = newChild('Mia', 2022, 'bear', 'zh')
    const list = levelsFor(c.settings.subject)
    const stamped = { ...c, checkins: [dateKey(NOW)], levels: { [list[0].id]: 3 } }
    const a = nextAction(stamped, NOW)
    expect(a.kind).toBe('level')
    if (a.kind === 'level') expect(a.level.id).toBe(list[1].id)
  })

  it('suggests a story when the daily limit is reached', () => {
    const c = newChild('Mia', 2022, 'bear', 'zh')
    const today = dateKey(Date.now())
    const tired = {
      ...c,
      settings: { ...c.settings, dailySessionLimit: 1 },
      sessions: [{ ...(c.sessions[0] ?? {}), date: today, kind: 'practice' as const } as (typeof c.sessions)[number]],
    }
    expect(nextAction(tired).kind).toBe('rest')
  })
})
