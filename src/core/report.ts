// 每周报告（给家长看）：最近 7 天（含今天）跟再之前的 7 天比。
// 资料来自练习记录（child.sessions）。旧的记录没有每个游戏的题数，那些只算进总数。

import { dateKey } from './dates'
import { levelsFor, mapStars } from './levels'
import { COLLECTIBLES } from './collection'
import { SKILL_BY_ID, skillSubject } from './skills'
import type { ChildProfile, SessionLog, SkillId, Subject } from './types'

const DAY = 24 * 3600 * 1000
const WEEKDAY_ZH = ['日', '一', '二', '三', '四', '五', '六']

/** 故事、小游戏也记一笔（算分钟、天数） */
export function activityLog(
  kind: 'story' | 'game' | 'lesson',
  startedAt: number,
  questions: number,
  firstTryCorrect: number,
  now = Date.now(),
): SessionLog {
  return {
    date: dateKey(startedAt),
    startedAt,
    durationSec: Math.round((now - startedAt) / 1000),
    questions,
    firstTryCorrect,
    skills: [],
    kind,
  }
}

export interface SkillWeek {
  id: SkillId
  name: string
  subject: Subject
  questions: number
  firstTry: number
  accuracy: number
}

export interface WeekTotals {
  sessions: number
  minutes: number
  questions: number
  firstTry: number
  /** 0–1；没做题是 null */
  accuracy: number | null
  days: number
}

export interface WeeklyReport {
  from: string
  to: string
  /** 7 天，最旧的在前面 */
  days: { date: string; weekday: string; minutes: number; played: boolean }[]
  week: WeekTotals
  prev: WeekTotals
  stories: number
  games: number
  levelsPlayed: number
  subjects: Record<Subject, { questions: number; firstTry: number }>
  skills: SkillWeek[]
  strong: SkillWeek[]
  weak: SkillWeek[]
  adventure: Record<Subject, { cleared: number; total: number; stars: number; maxStars: number }>
  collection: { got: number; total: number }
  coins: number
  tips: string[]
}

function totals(list: SessionLog[]): WeekTotals {
  const questions = list.reduce((a, s) => a + s.questions, 0)
  const firstTry = list.reduce((a, s) => a + s.firstTryCorrect, 0)
  return {
    sessions: list.length,
    minutes: Math.round(list.reduce((a, s) => a + s.durationSec, 0) / 60),
    questions,
    firstTry,
    accuracy: questions ? firstTry / questions : null,
    days: new Set(list.map((s) => s.date)).size,
  }
}

export function weeklyReport(child: ChildProfile, now = Date.now()): WeeklyReport {
  const todayStart = new Date(now)
  todayStart.setHours(0, 0, 0, 0)
  const start = todayStart.getTime() - 6 * DAY
  const prevStart = start - 7 * DAY
  const inWeek = child.sessions.filter((s) => s.startedAt >= start && s.startedAt <= now)
  const inPrev = child.sessions.filter((s) => s.startedAt >= prevStart && s.startedAt < start)

  const days = Array.from({ length: 7 }, (_, i) => {
    const t = start + i * DAY + 12 * 3600 * 1000
    const date = dateKey(t)
    const list = inWeek.filter((s) => s.date === date)
    return {
      date,
      weekday: WEEKDAY_ZH[new Date(t).getDay()],
      minutes: Math.round(list.reduce((a, s) => a + s.durationSec, 0) / 60),
      played: list.length > 0,
    }
  })

  const per: Partial<Record<SkillId, [number, number]>> = {}
  for (const s of inWeek)
    for (const [id, v] of Object.entries(s.bySkill ?? {}) as [SkillId, [number, number]][]) {
      const [q, f] = per[id] ?? [0, 0]
      per[id] = [q + v[0], f + v[1]]
    }
  const skills: SkillWeek[] = (Object.entries(per) as [SkillId, [number, number]][])
    .filter(([id]) => SKILL_BY_ID[id])
    .map(([id, [q, f]]) => ({
      id,
      name: SKILL_BY_ID[id].nameZh,
      subject: skillSubject(SKILL_BY_ID[id]),
      questions: q,
      firstTry: f,
      accuracy: q ? f / q : 0,
    }))
    .sort((a, b) => b.questions - a.questions)

  const subjects: WeeklyReport['subjects'] = { english: { questions: 0, firstTry: 0 }, math: { questions: 0, firstTry: 0 } }
  for (const s of skills) {
    subjects[s.subject].questions += s.questions
    subjects[s.subject].firstTry += s.firstTry
  }

  const strong = skills
    .filter((s) => s.questions >= 5 && s.accuracy >= 0.8)
    .sort((a, b) => b.accuracy - a.accuracy || b.questions - a.questions)
    .slice(0, 3)
  const weak = skills
    .filter((s) => s.questions >= 4 && s.accuracy < 0.6)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3)

  const adventure = Object.fromEntries(
    (['english', 'math'] as Subject[]).map((sub) => {
      const list = levelsFor(sub)
      const st = mapStars(sub, child.levels)
      return [sub, { cleared: list.filter((l) => (child.levels[l.id] ?? 0) > 0).length, total: list.length, stars: st.got, maxStars: st.max }]
    }),
  ) as WeeklyReport['adventure']

  const week = totals(inWeek)
  const prev = totals(inPrev)
  const tips: string[] = []
  if (week.days === 0) tips.push('这 7 天还没有玩。每天 10 分钟就很好，可以从「闯关」开始。')
  else if (week.days < 3) tips.push(`这 7 天玩了 ${week.days} 天。每天一点点（10 分钟）比一次玩很久更好记。`)
  else tips.push(`这 7 天玩了 ${week.days} 天，很稳定，继续保持！`)
  if (week.accuracy !== null && prev.accuracy !== null && prev.questions >= 10 && week.questions >= 10) {
    const diff = Math.round((week.accuracy - prev.accuracy) * 100)
    if (diff >= 5) tips.push(`第一次就答对的比例比上一周高了 ${diff}%，进步了！`)
    else if (diff <= -5) tips.push(`第一次就答对的比例比上一周低了 ${-diff}%，可能新的游戏比较难，可以陪孩子玩几题。`)
  }
  if (weak.length) tips.push(`要多练：${weak.map((s) => s.name).join('、')}。可以在主页点那个游戏单独练，或陪孩子一起做。`)
  if (strong.length) tips.push(`做得很好：${strong.map((s) => s.name).join('、')}。记得称赞孩子！`)
  if (subjects.english.questions > 0 && subjects.math.questions === 0) tips.push('这周只玩了英文，可以试试数学（主页切到「数学」）。')
  if (subjects.math.questions > 0 && subjects.english.questions === 0) tips.push('这周只玩了数学，可以试试英文（主页切到「英文」）。')

  return {
    from: days[0].date,
    to: days[6].date,
    days,
    week,
    prev,
    stories: inWeek.filter((s) => s.kind === 'story').length,
    games: inWeek.filter((s) => s.kind === 'game').length,
    levelsPlayed: inWeek.filter((s) => s.kind === 'level').length,
    subjects,
    skills,
    strong,
    weak,
    adventure,
    collection: { got: child.collection.length, total: COLLECTIBLES.length },
    coins: child.coins,
    tips,
  }
}

const pct = (x: number | null) => (x === null ? '—' : `${Math.round(x * 100)}%`)

/** 文字版（分享到 WhatsApp） */
export function reportText(child: ChildProfile, r: WeeklyReport): string {
  const lines = [
    `📊 ${child.name} 的学习报告（${r.from.slice(5)} – ${r.to.slice(5)}）`,
    `玩了 ${r.week.days} 天、${r.week.minutes} 分钟，做了 ${r.week.questions} 题，第一次就对 ${pct(r.week.accuracy)}`,
    `（上一周：${r.prev.days} 天、${r.prev.questions} 题、${pct(r.prev.accuracy)}）`,
  ]
  if (r.subjects.english.questions || r.subjects.math.questions)
    lines.push(`英文 ${r.subjects.english.questions} 题、数学 ${r.subjects.math.questions} 题`)
  if (r.stories || r.games) lines.push(`听了 ${r.stories} 个故事、玩了 ${r.games} 次小游戏`)
  lines.push(
    `闯关：英文 ${r.adventure.english.cleared}/${r.adventure.english.total} 关、数学 ${r.adventure.math.cleared}/${r.adventure.math.total} 关`,
  )
  lines.push(`收集小动物 ${r.collection.got}/${r.collection.total}`)
  lines.push('', ...r.tips.map((t) => `• ${t}`))
  return lines.join('\n')
}
