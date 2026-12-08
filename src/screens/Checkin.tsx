// 打卡日历：一个月一页，玩过的日子有一个小动物章；上面是连续几天、再几天送金币。

import { useEffect, useMemo, useState } from 'react'
import { daysToBonus, monthGrid, stampFor, stampsInMonth, STREAK_BONUS, STREAK_GOAL, streakOn } from '../core/checkin'
import { dateKey } from '../core/dates'
import { ui } from '../core/i18n'
import { speak } from '../services/speech'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import './checkin.css'

const WEEK = {
  zh: ['日', '一', '二', '三', '四', '五', '六'],
  ms: ['A', 'I', 'S', 'R', 'K', 'J', 'S'],
  en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
}
const MONTHS = {
  zh: (y: number, m: number) => `${y} 年 ${m + 1} 月`,
  ms: (y: number, m: number) =>
    `${['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'][m]} ${y}`,
  en: (y: number, m: number) =>
    `${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m]} ${y}`,
}

export function Checkin({ onBack, now = Date.now() }: { onBack: () => void; now?: number }) {
  const { child } = useStore()
  const lang = child?.settings.lang ?? 'zh'
  const rate = child?.settings.speechRate ?? 0.9
  const today = dateKey(now)
  const t = new Date(now)
  const [ym, setYm] = useState({ y: t.getFullYear(), m: t.getMonth() })
  const days = useMemo(() => child?.checkins ?? [], [child?.checkins])
  const set = useMemo(() => new Set(days), [days])
  const streak = streakOn(days, today)
  const stamped = set.has(today)
  const left = daysToBonus(streak)
  // 这一轮 7 天已经盖了几个（今天刚满 7 天的话全部亮着）
  const inRound = stamped && streak > 0 && streak % STREAK_GOAL === 0 ? STREAK_GOAL : streak % STREAK_GOAL

  useEffect(() => {
    const line = stamped
      ? `${ui('stampedToday', lang)} ${ui('streakDays', lang, { n: streak })}`
      : ui('noStampYet', lang)
    const timer = window.setTimeout(() => speak(line, lang, rate), 400)
    return () => window.clearTimeout(timer)
  }, [stamped, streak, lang, rate])

  if (!child) return null
  const first = days[0]
  const [fy, fm] = first ? first.split('-').map(Number) : [ym.y, ym.m + 1]
  const canPrev = ym.y * 12 + ym.m > fy * 12 + (fm - 1)
  const canNext = ym.y * 12 + ym.m < t.getFullYear() * 12 + t.getMonth()
  const move = (by: number) => {
    sfx.tap()
    setYm(({ y, m }) => {
      const n = y * 12 + m + by
      return { y: Math.floor(n / 12), m: n % 12 }
    })
  }

  return (
    <div className="screen checkin">
      <header className="session-top">
        <button type="button" className="round-btn" onClick={onBack} aria-label="back">
          ⌂
        </button>
        <h1 className="screen-title">📅 {ui('checkin', lang)}</h1>
        <span />
      </header>

      <section className="ck-streak" data-streak={streak}>
        <div className="ck-streak-n">
          <span className="ck-fire">🔥</span>
          {ui('streakDays', lang, { n: streak })}
        </div>
        <div className="ck-round" aria-label="streak goal">
          {Array.from({ length: STREAK_GOAL }, (_, i) => (
            <span key={i} className={`ck-dot ${i < inRound ? 'on' : ''}`}>
              {i === STREAK_GOAL - 1 ? '🎁' : i < inRound ? '★' : ''}
            </span>
          ))}
        </div>
        <p className="ck-left">{ui('toBonus', lang, { n: left, c: STREAK_BONUS })}</p>
        {!stamped && <p className="ck-hint">{ui('noStampYet', lang)}</p>}
      </section>

      <section className="ck-month">
        <div className="ck-month-head">
          <button type="button" className="ck-arrow" onClick={() => move(-1)} disabled={!canPrev} aria-label="previous month">
            ‹
          </button>
          <h2>
            {MONTHS[lang](ym.y, ym.m)}
            <span className="ck-count" data-month-count>
              {stampsInMonth(days, ym.y, ym.m)}
            </span>
          </h2>
          <button type="button" className="ck-arrow" onClick={() => move(1)} disabled={!canNext} aria-label="next month">
            ›
          </button>
        </div>
        <div className="ck-grid">
          {WEEK[lang].map((w, i) => (
            <span key={`w${i}`} className="ck-week">
              {w}
            </span>
          ))}
          {monthGrid(ym.y, ym.m)
            .flat()
            .map((d, i) =>
              d ? (
                <span
                  key={d}
                  className={`ck-day ${set.has(d) ? 'stamped' : ''} ${d === today ? 'today' : ''} ${d > today ? 'future' : ''}`}
                  data-day={d}
                  data-stamped={set.has(d) ? 'true' : undefined}
                >
                  <span className="ck-num">{Number(d.slice(8))}</span>
                  {set.has(d) && <span className="ck-stamp">{stampFor(d)}</span>}
                </span>
              ) : (
                <span key={`e${i}`} className="ck-day empty" />
              ),
            )}
        </div>
      </section>
    </div>
  )
}
