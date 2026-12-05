// 家长区：每周报告（最近 7 天）。可以分享到 WhatsApp。

import { Share } from '@capacitor/share'
import { useMemo, useState } from 'react'
import { reportText, weeklyReport, type WeekTotals } from '../core/report'
import type { ChildProfile } from '../core/types'
import { Section } from './parentUi'
import './report.css'

const pct = (x: number | null) => (x === null ? '—' : `${Math.round(x * 100)}%`)

function Trend({ week, prev }: { week: WeekTotals; prev: WeekTotals }) {
  if (week.accuracy === null || prev.accuracy === null || prev.questions < 10 || week.questions < 10) return null
  const d = Math.round((week.accuracy - prev.accuracy) * 100)
  if (Math.abs(d) < 2) return <em className="rp-trend">跟上周差不多</em>
  return <em className={`rp-trend ${d > 0 ? 'up' : 'down'}`}>{d > 0 ? `▲ ${d}%` : `▼ ${-d}%`}</em>
}

export function WeeklyReportSection({ child }: { child: ChildProfile }) {
  const r = useMemo(() => weeklyReport(child), [child])
  const [msg, setMsg] = useState('')
  const maxMin = Math.max(10, ...r.days.map((d) => d.minutes))

  const share = async () => {
    const text = reportText(child, r)
    try {
      await Share.share({ title: '学习报告', text, dialogTitle: '分享学习报告' })
      setMsg('')
    } catch {
      try {
        await navigator.clipboard.writeText(text)
        setMsg('已复制报告文字，可以贴到 WhatsApp。')
      } catch {
        setMsg('不能分享，请截图。')
      }
    }
  }

  return (
    <Section title={`📊 每周报告（${r.from.slice(5)} – ${r.to.slice(5)}）`}>
      <div className="rp-days" aria-label="days">
        {r.days.map((d) => (
          <div key={d.date} className={`rp-day ${d.played ? 'on' : ''}`} data-report-day={d.date}>
            <span className="rp-bar-wrap">
              <span className="rp-bar" style={{ height: `${d.played ? Math.max(12, (d.minutes / maxMin) * 100) : 0}%` }} />
            </span>
            <b>{d.played ? `${Math.max(1, d.minutes)}′` : ''}</b>
            <span>{d.weekday}</span>
          </div>
        ))}
      </div>
      <div className="stats">
        <div>
          <b data-report="days">{r.week.days}/7</b>
          <span>玩了几天</span>
        </div>
        <div>
          <b>{r.week.minutes}</b>
          <span>分钟</span>
        </div>
        <div>
          <b data-report="questions">{r.week.questions}</b>
          <span>做的题（上周 {r.prev.questions}）</span>
        </div>
        <div>
          <b data-report="accuracy">
            {pct(r.week.accuracy)} <Trend week={r.week} prev={r.prev} />
          </b>
          <span>第一次就对</span>
        </div>
        <div>
          <b>{r.stories}</b>
          <span>听的故事</span>
        </div>
        <div>
          <b>{r.games}</b>
          <span>小游戏</span>
        </div>
      </div>

      <ul className="rp-tips" data-report-tips>
        {r.tips.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      {r.skills.length > 0 && (
        <div className="rp-skills">
          <h3>这周玩的游戏</h3>
          {r.skills.map((s) => (
            <div key={s.id} className="rp-skill" data-report-skill={s.id}>
              <span className="rp-skill-name">
                {s.subject === 'english' ? '🔤' : '🔢'} {s.name}
              </span>
              <span className="rp-meter">
                <span
                  className={s.accuracy >= 0.8 ? 'good' : s.accuracy < 0.6 ? 'low' : ''}
                  style={{ width: `${Math.round(s.accuracy * 100)}%` }}
                />
              </span>
              <span className="rp-skill-num">
                {pct(s.accuracy)} · {s.questions} 题
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="rp-more">
        <span>
          🗺️ 闯关：英文 {r.adventure.english.cleared}/{r.adventure.english.total} 关、数学 {r.adventure.math.cleared}/
          {r.adventure.math.total} 关
        </span>
        <span>
          🎁 小动物 {r.collection.got}/{r.collection.total} · 金币 {r.coins}
        </span>
      </div>

      <button type="button" className="btn primary" onClick={() => void share()} data-report-share>
        分享报告（WhatsApp）
      </button>
      {msg && <p className="note">{msg}</p>}
    </Section>
  )
}
