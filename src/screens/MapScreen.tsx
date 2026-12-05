// 闯关地图：一条弯弯的小路，一关一关走。过了的关有星星，下一关会跳，小伙伴站在旁边。

import { useEffect, useMemo, useRef, useState } from 'react'
import { ui } from '../core/i18n'
import {
  AREA_BY_ID,
  currentLevel,
  levelOpen,
  levelsFor,
  mapStars,
  type LevelDef,
} from '../core/levels'
import { SKILL_BY_ID } from '../core/skills'
import type { Subject } from '../core/types'
import { speak } from '../services/speech'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import { StarIcon } from '../ui/art'
import { Buddy } from '../ui/Buddy'
import { useViewport } from '../ui/hooks'
import { SkillIcon } from '../ui/SkillIcon'
import { limitReached } from './Home'
import './map.css'

const NODE = 76
const STEP = 112
const BANNER = 78

interface Placed {
  level: LevelDef
  x: number
  y: number
}

interface Band {
  area: string
  top: number
  bottom: number
}

/** 排小路：关卡左右摆动，每一区前面有一个牌子 */
export function layoutMap(levels: LevelDef[], width: number): { nodes: Placed[]; bands: Band[]; height: number } {
  const nodes: Placed[] = []
  const bands: Band[] = []
  const amp = Math.max(40, Math.min(width / 2 - NODE / 2 - 24, 130))
  let y = 24
  levels.forEach((level, i) => {
    if (i === 0 || levels[i - 1].area !== level.area) {
      if (bands.length) bands[bands.length - 1].bottom = y
      bands.push({ area: level.area, top: y, bottom: y })
      y += BANNER
    }
    nodes.push({ level, x: width / 2 + amp * Math.sin(i * 0.85), y: y + NODE / 2 })
    y += STEP
  })
  if (bands.length) bands[bands.length - 1].bottom = y
  return { nodes, bands, height: y + 16 }
}

function pathThrough(nodes: Placed[]): string {
  if (!nodes.length) return ''
  let d = `M ${nodes[0].x} ${nodes[0].y}`
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1]
    const b = nodes[i]
    const my = (a.y + b.y) / 2
    d += ` C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`
  }
  return d
}

export function MapScreen({
  onBack,
  onPlayLevel,
}: {
  onBack: () => void
  onPlayLevel: (level: LevelDef) => void
}) {
  const { child, updateChild } = useStore()
  const { w } = useViewport()
  const scroller = useRef<HTMLDivElement>(null)
  const [shake, setShake] = useState<string | null>(null)
  const lang = child?.settings.lang ?? 'zh'
  const rate = child?.settings.speechRate ?? 0.9
  const subject: Subject = child?.settings.subject ?? 'english'
  const stars = useMemo(() => child?.levels ?? {}, [child?.levels])
  const levels = useMemo(() => levelsFor(subject), [subject])
  const width = Math.min(w - 32, 520)
  const { nodes, bands, height } = useMemo(() => layoutMap(levels, width), [levels, width])
  const now = currentLevel(subject, stars)
  const allDone = levels.every((l) => (stars[l.id] ?? 0) > 0)
  const total = mapStars(subject, stars)

  // 打开地图、换科目：滑到现在这一关
  useEffect(() => {
    const el = scroller.current
    const n = nodes.find((p) => p.level.id === now.id)
    if (!el || !n) return
    el.scrollTop = Math.max(0, n.y - el.clientHeight / 2)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject, nodes])

  if (!child) return null

  const setSubject = (next: Subject) => {
    if (next === subject) return
    sfx.tap()
    updateChild((c) => ({ ...c, settings: { ...c.settings, subject: next } }))
  }

  const tapLevel = (level: LevelDef) => {
    sfx.unlock()
    if (!levelOpen(level, stars)) {
      setShake(level.id)
      window.setTimeout(() => setShake(null), 500)
      speak(ui('levelLocked', lang), lang, rate)
      return
    }
    if (limitReached(child)) {
      speak(ui('doneForToday', lang), lang, rate)
      return
    }
    sfx.tap()
    onPlayLevel(level)
  }

  return (
    <div className="screen map-screen">
      <header className="map-top">
        <button type="button" className="round-btn" onClick={onBack} aria-label="home">
          ⌂
        </button>
        <div className="map-tabs" role="tablist">
          {(['english', 'math'] as const).map((sub) => (
            <button
              key={sub}
              type="button"
              role="tab"
              aria-selected={subject === sub}
              className={`map-tab ${sub} ${subject === sub ? 'on' : ''}`}
              onClick={() => setSubject(sub)}
              data-map-subject={sub}
            >
              {sub === 'math' ? '123' : 'ABC'}
            </button>
          ))}
        </div>
        <div className="star-pill map-total" aria-label="map stars" data-map-stars>
          <StarIcon size={26} />
          <span>
            {total.got}/{total.max}
          </span>
        </div>
      </header>
      {allDone && <p className="map-done">🏆 {ui('mapDone', lang)}</p>}

      <div className="map-scroll" ref={scroller}>
        <div className="map-board" style={{ width, height }}>
          {bands.map((b) => {
            const area = AREA_BY_ID[b.area]
            return (
              <div key={b.area} className="map-band" style={{ top: b.top, height: b.bottom - b.top, background: area.color }}>
                <div className="map-banner" data-area={area.id}>
                  <span className="map-banner-emoji">{area.emoji}</span>
                  <span>{lang === 'zh' ? area.nameZh : area.nameEn}</span>
                </div>
              </div>
            )
          })}
          <svg className="map-path" width={width} height={height} aria-hidden="true">
            <path d={pathThrough(nodes)} />
          </svg>
          {nodes.map(({ level, x, y }) => {
            const got = stars[level.id] ?? 0
            const open = levelOpen(level, stars)
            const isNow = level.id === now.id && !allDone
            const cls = ['map-node', got > 0 ? 'done' : open ? 'open' : 'locked', isNow ? 'now' : '', level.crown ? 'crown' : '']
            if (shake === level.id) cls.push('shake')
            return (
              <div key={level.id} className="map-spot" style={{ left: x - NODE / 2, top: y - NODE / 2 }}>
                {isNow && (
                  <span className={`map-buddy ${x > width / 2 ? 'left' : 'right'}`}>
                    <Buddy character={child.avatar} outfit={child.outfit} size={70} mood="happy" />
                  </span>
                )}
                {level.crown && <span className="map-crown">👑</span>}
                <button
                  type="button"
                  className={cls.filter(Boolean).join(' ')}
                  style={{ width: NODE, height: NODE }}
                  onClick={() => tapLevel(level)}
                  aria-label={ui('levelN', lang, { n: level.number })}
                  data-level={level.id}
                  data-level-state={got > 0 ? 'done' : open ? 'open' : 'locked'}
                >
                  {open ? (
                    <>
                      <span className="map-icon">
                        <SkillIcon skill={SKILL_BY_ID[level.skill]} size={34} />
                      </span>
                      <span className="map-num">{level.number}</span>
                    </>
                  ) : (
                    <span className="map-lock">🔒</span>
                  )}
                </button>
                {got > 0 && (
                  <span className="map-stars">
                    {[1, 2, 3].map((s) => (
                      <StarIcon key={s} size={20} filled={s <= got} />
                    ))}
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
