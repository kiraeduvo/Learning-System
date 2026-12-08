// 主页：一个大大的"开始"按钮 + 游戏 + 贴纸册

import { useEffect, useState } from 'react'
import { streakOn } from '../core/checkin'
import { dateKey } from '../core/dates'
import { ui } from '../core/i18n'
import { unlockedSkills } from '../core/learning'
import { CHARACTER_NAMES } from '../core/outfits'
import { skillSubject } from '../core/skills'
import type { ChildProfile, SkillId, Subject } from '../core/types'
import { getApiKey } from '../services/chatStore'
import { music } from '../services/music'
import { speak } from '../services/speech'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import { Avatar, CoinIcon, GiftBox, StarIcon } from '../ui/art'
import { Buddy } from '../ui/Buddy'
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

let greeted = false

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

  useEffect(() => {
    if (greeted || !name) return
    greeted = true
    const t = window.setTimeout(() => speak(ui('hello', lang, { name }), lang, rate), 500)
    return () => window.clearTimeout(t)
  }, [name, lang, rate])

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
  const tile = Math.round(landscape ? Math.min((w * 0.55) / 4.4, h / 3.6, 140) : Math.min(w / 3.6, h / 5.8, 140))

  return (
    <div className={`screen home ${landscape ? 'landscape' : ''}`}>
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

      <main className="home-main">
        <section className="hero">
          <button
            type="button"
            className="mascot-btn"
            onClick={() => {
              sfx.unlock()
              speak(ui('hello', lang, { name: child.name }), lang, rate)
            }}
            aria-label="mascot"
          >
            <Buddy character={child.avatar} outfit={child.outfit} size={Math.min(h * 0.22, w * 0.34, 190)} mood="happy" />
          </button>
          <button type="button" className={`play-btn ${done ? 'disabled' : ''}`} onClick={() => play()}>
            <span className="play-tri">▶</span>
            <span>{ui('play', lang)}</span>
          </button>
          <button
            type="button"
            className="map-btn"
            onClick={() => {
              sfx.unlock()
              sfx.tap()
              onMap()
            }}
            data-map
          >
            <span className="map-btn-emoji">🗺️</span>
            <span>{ui('adventure', lang)}</span>
          </button>
          {done && <p className="done-note">{ui('doneForToday', lang)}</p>}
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
        </section>

        <section className="games">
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
          <div className="games-grid" style={{ gridTemplateColumns: `repeat(auto-fill, ${tile}px)` }}>
            {subject === 'english' && (
              <button
                type="button"
                className="game-tile chat-tile"
                style={{ width: tile, height: tile }}
                onClick={() => {
                  sfx.unlock()
                  sfx.tap()
                  onChat()
                }}
                data-chat-tile
              >
                <Buddy character={child.avatar} outfit={child.outfit} size={tile * 0.58} mood="happy" />
                <span className="chat-tile-bubble" style={{ fontSize: tile * 0.24 }}>
                  💬
                </span>
                {hasKey === false && <span className="chat-tile-lock">🔒</span>}
                <span className="tile-label">{ui('chatTile', lang, { buddy: CHARACTER_NAMES[child.avatar][lang] })}</span>
              </button>
            )}
            {subject === 'english' && (
              <button
                type="button"
                className="game-tile story-tile"
                style={{ width: tile, height: tile }}
                onClick={() => {
                  sfx.unlock()
                  sfx.tap()
                  onStories()
                }}
                data-story-tile
              >
                <span style={{ fontSize: tile * 0.4, lineHeight: 1.1 }}>📖</span>
                <span className="tile-label">{ui('stories', lang)}</span>
              </button>
            )}
            <button
              type="button"
              className="game-tile lesson-tile"
              style={{ width: tile, height: tile }}
              onClick={() => {
                sfx.unlock()
                sfx.tap()
                onSongs()
              }}
              data-songs-tile
            >
              <span style={{ fontSize: tile * 0.4, lineHeight: 1.1 }}>🎵</span>
              <span className="tile-label">{ui('songs', lang)}</span>
            </button>
            {subject === 'math' && (
              <button
                type="button"
                className="game-tile lesson-tile"
                style={{ width: tile, height: tile }}
                onClick={() => {
                  sfx.unlock()
                  sfx.tap()
                  onLessons()
                }}
                data-lesson-tile
              >
                <span style={{ fontSize: tile * 0.4, lineHeight: 1.1 }}>🎬</span>
                <span className="tile-label">{ui('lessons', lang)}</span>
              </button>
            )}
            <button
              type="button"
              className="game-tile minigame-tile"
              style={{ width: tile, height: tile }}
              onClick={() => {
                sfx.unlock()
                sfx.tap()
                onMiniGames()
              }}
              data-minigame-tile
            >
              <span style={{ fontSize: tile * 0.4, lineHeight: 1.1 }}>🎮</span>
              <span className="tile-label">{ui('miniGames', lang)}</span>
            </button>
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
            <button
              type="button"
              className="game-tile wardrobe-tile"
              style={{ width: tile, height: tile }}
              onClick={() => {
                sfx.tap()
                onWardrobe()
              }}
              data-wardrobe
            >
              <Buddy character={child.avatar} outfit={child.outfit} size={tile * 0.62} />
              <span className="tile-label">{ui('dressUp', lang)}</span>
              {hasUnseenOutfits(child.id, child.stars) && (
                <span className="wd-tile-new" data-new-outfit>
                  NEW
                </span>
              )}
            </button>
            <button
              type="button"
              className="game-tile box-tile"
              style={{ width: tile, height: tile }}
              onClick={() => {
                sfx.unlock()
                sfx.tap()
                onBoxes()
              }}
              data-box-tile
            >
              <GiftBox size={tile * 0.52} color="#ff7aa2" dark="#d9557f" />
              <span className="tile-label">{ui('mysteryBox', lang)}</span>
              <span className="box-tile-coins">
                <CoinIcon size={16} />
                {child.coins}
              </span>
            </button>
            <button
              type="button"
              className="game-tile checkin-tile"
              style={{ width: tile, height: tile }}
              onClick={() => {
                sfx.unlock()
                sfx.tap()
                onCheckin()
              }}
              data-checkin-tile
            >
              <span style={{ fontSize: tile * 0.4, lineHeight: 1.1 }}>📅</span>
              <span className="tile-label">
                {ui('checkin', lang)}
                {streakOn(child.checkins, dateKey(Date.now())) > 1 && ` 🔥${streakOn(child.checkins, dateKey(Date.now()))}`}
              </span>
              {child.checkins.includes(dateKey(Date.now())) && <span className="checkin-tile-done">✓</span>}
            </button>
            <button
              type="button"
              className="game-tile sticker-tile"
              style={{ width: tile, height: tile }}
              onClick={() => {
                sfx.tap()
                onStickers()
              }}
            >
              <span className="sticker-tile-icon" style={{ fontSize: tile * 0.4 }}>
                📒
              </span>
              <span className="tile-label">{ui('stickers', lang)}</span>
            </button>
          </div>
        </section>
      </main>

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
