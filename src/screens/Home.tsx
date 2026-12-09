// 主页（照 Dino AI 的样子）：底下 4 个分页
//   主角：小伙伴站在风景里，说话气泡告诉孩子下一步做什么 + 一个大按钮；大的 🎤 聊天按钮
//   课程：数学 / 英文、闯关地图、动画课、每一种练习
//   探索：故事、儿歌、聊天、打卡、贴纸册
//   游戏：小游戏、盲盒、换装

import { XpBar } from '../ui/XpBar'
import { useEffect, useState, type ReactNode } from 'react'
import { streakOn } from '../core/checkin'
import { dateKey } from '../core/dates'
import { ui } from '../core/i18n'
import { unlockedSkills } from '../core/learning'
import { currentLevel, levelsFor, type LevelDef } from '../core/levels'
import { skillSubject } from '../core/skills'
import type { ChildProfile, SkillId, Subject } from '../core/types'
import { getApiKey } from '../services/chatStore'
import { music } from '../services/music'
import { speak } from '../services/speech'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import { Avatar, CoinIcon, GiftBox, StarIcon } from '../ui/art'
import { BoboPose } from '../ui/BoboPose'
import { Buddy } from '../ui/Buddy'
import { BoboVideo, type BoboState } from '../ui/BoboVideo'
import { useViewport } from '../ui/hooks'
import { SkillIcon } from '../ui/SkillIcon'
import { ParentGate } from './ParentGate'
import { hasUnseenOutfits } from './Wardrobe'
import './chat.css'
import './map.css'
import './boxes.css'
import './story.css'
import './minigames.css'
import './checkin.css'
import './lesson.css'
import './home.css'

let greeted = false
type Tab = 'buddy' | 'learn' | 'explore' | 'play'
/** 从别的画面回来，停在刚才的分页 */
let lastTab: Tab = 'buddy'
/** 每个孩子上次在主页看到的经验 */
const lastXp: Record<string, number> = {}

export type NextAction = { kind: 'practice' } | { kind: 'level'; level: LevelDef } | { kind: 'rest' }

/** 打开 app 的时候，小伙伴建议的下一步（只给一个选择） */
export function nextAction(child: ChildProfile, now = Date.now()): NextAction {
  if (limitReached(child)) return { kind: 'rest' }
  if (!child.checkins.includes(dateKey(now))) return { kind: 'practice' }
  const subject = child.settings.subject
  const level = currentLevel(subject, child.levels)
  const list = levelsFor(subject)
  if (child.levels[level.id] > 0 && level.id === list[list.length - 1].id) return { kind: 'practice' }
  return { kind: 'level', level }
}

export function sessionsToday(child: ChildProfile, now = Date.now()): number {
  const today = dateKey(now)
  // 故事、小游戏、动画课不算在每天的练习次数里
  return child.sessions.filter((s) => s.date === today && (s.kind ?? 'practice') !== 'story' && s.kind !== 'game' && s.kind !== 'lesson').length
}

export function limitReached(child: ChildProfile): boolean {
  const limit = child.settings.dailySessionLimit
  return limit > 0 && sessionsToday(child) >= limit
}

export function Home({
  onPlay,
  onChat,
  onMap,
  onBoxes,
  onStories,
  onMiniGames,
  onStickers,
  onCheckin,
  onLessons,
  onSongs,
  onLevel,
  onWardrobe,
  onParent,
  onPickChild,
}: {
  onPlay: (focusSkill?: SkillId) => void
  onChat: () => void
  onMap: () => void
  onBoxes: () => void
  onStories: () => void
  onMiniGames: () => void
  onStickers: () => void
  onCheckin: () => void
  onLessons: () => void
  onSongs: () => void
  onLevel: (level: LevelDef) => void
  onWardrobe: () => void
  onParent: () => void
  onPickChild: () => void
}) {
  const { child, data, updateChild } = useStore()
  const { w, h } = useViewport()
  const [gate, setGate] = useState(false)
  // AI 聊天：家长设定了 API key 没有（没有的话小图示上有一个锁）
  const [hasKey, setHasKey] = useState<boolean | null>(null)
  useEffect(() => {
    let alive = true
    void getApiKey().then((k) => alive && setHasKey(!!k))
    return () => {
      alive = false
    }
  }, [])
  const lang = child?.settings.lang ?? 'zh'
  const rate = child?.settings.speechRate ?? 0.9
  const name = child?.name ?? ''

  const [tab, setTabState] = useState<Tab>(lastTab)
  const setTab = (t: Tab) => {
    sfx.unlock()
    sfx.tap()
    lastTab = t
    setTabState(t)
  }
  const [bag, setBag] = useState(false)
  // 经验条：上次在主页看到的经验 → 现在的（回到主页的时候会涨上去）
  const [xpFrom] = useState(() => (child ? Math.min(lastXp[child.id] ?? child.xp, child.xp) : 0))
  useEffect(() => {
    if (child) lastXp[child.id] = child.xp
  }, [child])
  const [talking, setTalking] = useState(false)
  const [cheer, setCheer] = useState(false)
  const [pulse, setPulse] = useState(0)
  const [waving, setWaving] = useState(!greeted)
  const boboState: BoboState = cheer ? 'cheer' : talking ? 'talk' : waving ? 'wave' : 'idle'
  const action = child ? nextAction(child) : null
  const bubble = !child || !action
    ? ''
    : action.kind === 'practice'
      ? ui('nextPractice', lang, { name })
      : action.kind === 'level'
        ? ui('goLevel', lang, { name, n: action.level.number })
        : ui('nextRest', lang)
  const say = (text: string) => {
    setTalking(true)
    void speak(text, lang, rate).finally(() => setTalking(false))
  }

  useEffect(() => {
    if (greeted || !name || !bubble) return
    greeted = true
    const t = window.setTimeout(() => {
      setWaving(false)
      say(bubble)
    }, 2200)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, bubble])

  if (!child) return null
  const done = limitReached(child)
  const subject: Subject = child.settings.subject
  const games = unlockedSkills(child.progress, child.settings.unlockAll).filter((s) => skillSubject(s) === subject)
  const setSubject = (next: Subject) => {
    if (next === subject) return
    sfx.tap()
    updateChild((c) => ({ ...c, settings: { ...c.settings, subject: next } }))
    speak(ui(next === 'math' ? 'subjectMath' : 'subjectEnglish', next === 'english' ? 'en' : lang), next === 'english' ? 'en' : lang, rate)
  }
  const reward = child.reward
  const rewardProgress = reward ? Math.max(0, Math.min(child.stars - reward.startStars, reward.goalStars)) : 0

  const play = (focus?: SkillId) => {
    sfx.unlock()
    if (done) {
      speak(ui('doneForToday', lang), lang, rate)
      return
    }
    sfx.tap()
    onPlay(focus)
  }

  const landscape = w > h
  const tile = Math.round(landscape ? Math.min((w - 80) / 5.4, (h - 190) / 2.3, 140) : Math.min((w - 40) / 3.3, h / 6, 140))
  const today = dateKey(Date.now())
  const streak = streakOn(child.checkins, today)

  const goNext = () => {
    sfx.unlock()
    sfx.tap()
    if (!action || action.kind === 'rest') onStories()
    else if (action.kind === 'level') {
      if (done) speak(ui('doneForToday', lang), lang, rate)
      else onLevel(action.level)
    } else play()
  }
  const tap = (fn: () => void) => () => {
    sfx.unlock()
    sfx.tap()
    fn()
  }
  const Tile = ({ cls, onClick, data, children }: { cls: string; onClick: () => void; data: string; children: ReactNode }) => (
    <button type="button" className={`game-tile ${cls}`} style={{ width: tile, height: tile }} onClick={onClick} {...{ [data]: '' }}>
      {children}
    </button>
  )
  const Emoji = ({ e }: { e: string }) => <span style={{ fontSize: tile * 0.4, lineHeight: 1.1 }}>{e}</span>

  const chatTile = (
    <Tile cls="chat-tile" onClick={tap(onChat)} data="data-chat-tile">
      <BoboPose size={tile * 0.62} />
      <span className="chat-tile-bubble" style={{ fontSize: tile * 0.24 }}>
        💬
      </span>
      {hasKey === false && <span className="chat-tile-lock">🔒</span>}
      <span className="tile-label">{ui('chatTile', lang, { buddy: 'Bobo' })}</span>
    </Tile>
  )

  return (
    <div className={`screen home tabbed ${landscape ? 'landscape' : ''}`} data-tab={tab}>
      <header className="topbar">
        <button
          type="button"
          className="child-chip"
          onClick={() => (data.children.length > 1 ? onPickChild() : undefined)}
        >
          <Avatar id={child.avatar} size={44} />
          <span>{child.name}</span>
        </button>
        <div className="star-pill" aria-label="stars">
          <StarIcon size={30} />
          <span>{child.stars}</span>
        </div>
        <div className="coin-pill" aria-label="coins" data-coins>
          <CoinIcon size={28} />
          <span>{child.coins}</span>
        </div>
        {child.settings.music && (
          <button
            type="button"
            className="music-btn"
            onClick={() => {
              sfx.tap()
              music.next()
            }}
            aria-label="next song"
            data-music
          >
            🎵
          </button>
        )}
        <button type="button" className="parent-btn" onClick={() => setGate(true)} aria-label="家长区">
          家长
        </button>
      </header>

      {tab === 'buddy' && (
        <main className="buddy-home" data-buddy-home>
          <div className="buddy-stage">
            <span className="stage-bg" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}bobo/bobo-home.webp)` }} />
            <button
              type="button"
              className="bobo-hero"
              onClick={() => {
                sfx.unlock()
                setPulse((n) => n + 1)
                // 先跳一跳欢呼，再说一次
                setCheer(true)
                window.setTimeout(() => {
                  setCheer(false)
                  say(bubble)
                }, 2600)
              }}
              aria-label="Bobo"
              data-mascot
            >
              <BoboVideo state={boboState} pulse={pulse} />
            </button>
          </div>
          <div className="buddy-card">
            <button type="button" className="buddy-bubble" onClick={() => say(bubble)} data-bubble>
              <span className="speaker">🔊</span>
              <span>{bubble}</span>
            </button>
            <button
              type="button"
              className={`next-btn ${done && action?.kind !== 'rest' ? 'disabled' : ''}`}
              onClick={goNext}
              data-next-action={action?.kind}
            >
              <span className="play-tri">▶</span>
              <span>
                {action?.kind === 'level'
                  ? ui('btnLevel', lang, { n: action.level.number })
                  : action?.kind === 'rest'
                    ? ui('stories', lang)
                    : ui('btnPractice', lang)}
              </span>
            </button>
            {reward && (
              <div className="reward-bar" aria-label="reward goal">
                <span className="reward-gift">🎁</span>
                <span className="reward-track">
                  <span className="reward-fill" style={{ width: `${(rewardProgress / reward.goalStars) * 100}%` }} />
                </span>
                <span className="reward-count">
                  {rewardProgress}/{reward.goalStars}
                </span>
              </div>
            )}
          </div>
          <div className="buddy-bottom">
            <XpBar from={xpFrom} gained={child.xp - xpFrom} lang={lang} compact />
            <button type="button" className="mic-big" onClick={tap(onChat)} data-chat-big>
              <span className="mic-big-icon">🎤</span>
              <span className="mic-big-label">{ui('chatTile', lang, { buddy: 'Bobo' })}</span>
              {hasKey === false && <span className="chat-tile-lock">🔒</span>}
            </button>
            <button type="button" className="backpack-btn" onClick={tap(() => setBag(true))} data-backpack>
              <span>🎒</span>
              <span className="backpack-label">{ui('backpack', lang)}</span>
            </button>
          </div>
          {bag && (
            <div className="bag-sheet" onClick={() => setBag(false)} data-bag-sheet>
              <div className="bag-panel" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="bag-item" onClick={tap(onBoxes)} data-bag="box">
                  <GiftBox size={60} color="#ff7aa2" dark="#d9557f" />
                  <span>{ui('mysteryBox', lang)}</span>
                  <span className="bag-coins">
                    <CoinIcon size={16} />
                    {child.coins}
                  </span>
                </button>
                <button type="button" className="bag-item" onClick={tap(onStickers)} data-bag="stickers">
                  <span className="bag-emoji">📒</span>
                  <span>{ui('stickers', lang)}</span>
                </button>
                <button type="button" className="bag-item" onClick={tap(onWardrobe)} data-bag="wardrobe">
                  <Buddy character={child.avatar} outfit={child.outfit} size={64} />
                  <span>{ui('dressUp', lang)}</span>
                </button>
              </div>
            </div>
          )}
        </main>
      )}

      {tab === 'learn' && (
        <main className="tab-page" data-tab-page="learn">
          <div className="subject-tabs" role="tablist">
            {(['math', 'english'] as const).map((sub) => (
              <button
                key={sub}
                type="button"
                role="tab"
                aria-selected={subject === sub}
                className={`subject-tab ${sub} ${subject === sub ? 'on' : ''}`}
                onClick={() => setSubject(sub)}
                data-subject={sub}
              >
                <span className="subject-icon">{sub === 'math' ? '123' : 'ABC'}</span>
                <span className="subject-name">{ui(sub === 'math' ? 'subjectMath' : 'subjectEnglish', lang)}</span>
              </button>
            ))}
          </div>
          <div className="learn-actions">
            <button type="button" className={`play-btn ${done ? 'disabled' : ''}`} onClick={() => play()} data-play>
              <span className="play-tri">▶</span>
              <span>{ui('play', lang)}</span>
            </button>
            <button type="button" className="map-btn" onClick={tap(onMap)} data-map>
              <span className="map-btn-emoji">🗺️</span>
              <span>{ui('adventure', lang)}</span>
            </button>
          </div>
          {done && <p className="done-note">{ui('doneForToday', lang)}</p>}
          <div className="games-grid" style={{ gridTemplateColumns: `repeat(auto-fill, ${tile}px)` }}>
            <Tile cls="lesson-tile" onClick={tap(onLessons)} data="data-lesson-tile">
              <Emoji e="🎬" />
              <span className="tile-label">{ui('lessons', lang)}</span>
            </Tile>
            {games.map((s) => (
              <button
                key={s.id}
                type="button"
                className="game-tile"
                style={{ width: tile, height: tile }}
                onClick={() => play(s.id)}
                data-skill={s.id}
              >
                <SkillIcon skill={s} size={tile} />
              </button>
            ))}
          </div>
        </main>
      )}

      {tab === 'explore' && (
        <main className="tab-page" data-tab-page="explore">
          <div className="games-grid" style={{ gridTemplateColumns: `repeat(auto-fill, ${tile}px)` }}>
            <Tile cls="story-tile" onClick={tap(onStories)} data="data-story-tile">
              <Emoji e="📖" />
              <span className="tile-label">{ui('stories', lang)}</span>
            </Tile>
            <Tile cls="lesson-tile" onClick={tap(onSongs)} data="data-songs-tile">
              <Emoji e="🎵" />
              <span className="tile-label">{ui('songs', lang)}</span>
            </Tile>
            {chatTile}
            <Tile cls="checkin-tile" onClick={tap(onCheckin)} data="data-checkin-tile">
              <Emoji e="📅" />
              <span className="tile-label">
                {ui('checkin', lang)}
                {streak > 1 && ` 🔥${streak}`}
              </span>
              {child.checkins.includes(today) && <span className="checkin-tile-done">✓</span>}
            </Tile>
            <Tile cls="sticker-tile" onClick={tap(onStickers)} data="data-sticker-tile">
              <span className="sticker-tile-icon" style={{ fontSize: tile * 0.4 }}>
                📒
              </span>
              <span className="tile-label">{ui('stickers', lang)}</span>
            </Tile>
          </div>
        </main>
      )}

      {tab === 'play' && (
        <main className="tab-page" data-tab-page="play">
          <div className="games-grid" style={{ gridTemplateColumns: `repeat(auto-fill, ${tile}px)` }}>
            <Tile cls="minigame-tile" onClick={tap(onMiniGames)} data="data-minigame-tile">
              <Emoji e="🎮" />
              <span className="tile-label">{ui('miniGames', lang)}</span>
            </Tile>
            <Tile cls="box-tile" onClick={tap(onBoxes)} data="data-box-tile">
              <GiftBox size={tile * 0.52} color="#ff7aa2" dark="#d9557f" />
              <span className="tile-label">{ui('mysteryBox', lang)}</span>
              <span className="box-tile-coins">
                <CoinIcon size={16} />
                {child.coins}
              </span>
            </Tile>
            <Tile cls="wardrobe-tile" onClick={tap(onWardrobe)} data="data-wardrobe">
              <Buddy character={child.avatar} outfit={child.outfit} size={tile * 0.62} />
              <span className="tile-label">{ui('dressUp', lang)}</span>
              {hasUnseenOutfits(child.id, child.stars) && (
                <span className="wd-tile-new" data-new-outfit>
                  NEW
                </span>
              )}
            </Tile>
          </div>
        </main>
      )}

      <nav className="tabbar" role="tablist">
        {(
          [
            ['buddy', '🦖', 'Bobo'],
            ['learn', '📚', ui('tabLearn', lang)],
            ['explore', '🔭', ui('tabExplore', lang)],
            ['play', '🎮', ui('tabPlay', lang)],
          ] as const
        ).map(([id, icon, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className={`tab-btn ${tab === id ? 'on' : ''}`}
            onClick={() => setTab(id)}
            data-tab-btn={id}
          >
            <span className="tab-icon">{icon}</span>
            <span className="tab-label">{label}</span>
          </button>
        ))}
      </nav>

      {gate && (
        <ParentGate
          onCancel={() => setGate(false)}
          onPass={() => {
            setGate(false)
            onParent()
          }}
        />
      )}
    </div>
  )
}
