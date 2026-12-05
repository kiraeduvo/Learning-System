// 小游戏：选一个玩（翻牌配对、戳气球）。玩完得星星和金币（一对 / 一个气球 1 个）。

import { useEffect, useMemo, useRef, useState } from 'react'
import { coinsFor } from '../core/collection'
import { praise, ui } from '../core/i18n'
import { activityLog } from '../core/report'
import { balloonRounds, memoryDeck, type Balloon, type MemoryCard, type MiniGameId } from '../core/minigames'
import { defaultRng } from '../core/rng'
import { speak, stopSpeaking } from '../services/speech'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import { PALETTE, StarIcon } from '../ui/art'
import { useViewport } from '../ui/hooks'
import { TopicArtView } from '../ui/topicArt'
import type { SessionSummary } from './Session'
import './minigames.css'

const GAMES: { id: MiniGameId; emoji: string; key: 'memoryGame' | 'balloonGame'; color: string }[] = [
  { id: 'memory', emoji: '🃏', key: 'memoryGame', color: '#d6ecff' },
  { id: 'balloon', emoji: '🎈', key: 'balloonGame', color: '#ffe0ea' },
]

export function MiniGameList({ onBack, onPick }: { onBack: () => void; onPick: (id: MiniGameId) => void }) {
  const { child } = useStore()
  if (!child) return null
  const lang = child.settings.lang
  return (
    <div className="screen mg-list">
      <header className="session-top">
        <button type="button" className="round-btn" onClick={onBack} aria-label="back">
          ⌂
        </button>
        <h1 className="screen-title">🎮 {ui('miniGames', lang)}</h1>
      </header>
      <div className="mg-cards">
        {GAMES.map((g) => (
          <button
            type="button"
            key={g.id}
            className="mg-card"
            style={{ background: g.color }}
            onClick={() => {
              sfx.unlock()
              sfx.tap()
              speak(ui(g.key, lang), lang, child.settings.speechRate)
              onPick(g.id)
            }}
            data-minigame={g.id}
          >
            <span className="mg-card-emoji">{g.emoji}</span>
            <span className="mg-card-name">{ui(g.key, lang)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function Picture({ emoji, art, size }: { emoji?: string; art?: MemoryCard['art']; size: number }) {
  if (art) return <TopicArtView kind={art} size={size} />
  return <span style={{ fontSize: size * 0.8, lineHeight: 1 }}>{emoji}</span>
}

function GameTop({ score, total, onExit }: { score: number; total: number; onExit: () => void }) {
  return (
    <header className="session-top">
      <button
        type="button"
        className="round-btn"
        onClick={() => {
          stopSpeaking()
          onExit()
        }}
        aria-label="back"
      >
        ⌂
      </button>
      <div className="progress-dots" aria-label="progress">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`pdot ${i < score ? 'done' : ''}`} />
        ))}
      </div>
      <div className="session-stars">
        <StarIcon size={26} />
        <span>{score}</span>
      </div>
    </header>
  )
}

/** 玩完：星星、金币存起来，去过关画面 */
function useFinish(id: MiniGameId, onDone: (s: SessionSummary) => void) {
  const { updateChild } = useStore()
  const [startedAt] = useState(() => Date.now())
  return (correct: number, firstTry = correct) => {
    const coins = coinsFor({ correct })
    updateChild((c) => ({
      ...c,
      stars: c.stars + correct,
      coins: c.coins + coins,
      sessions: [...c.sessions, activityLog('game', startedAt, correct, firstTry)].slice(-200),
    }))
    onDone({ stars: correct, sticker: null, allCollected: false, rewardReached: null, coins, minigame: id })
  }
}

export function MemoryGame({ onDone, onExit }: { onDone: (s: SessionSummary) => void; onExit: () => void }) {
  const { child } = useStore()
  const { w, h } = useViewport()
  const rate = child?.settings.speechRate ?? 0.9
  const [deck] = useState(() => memoryDeck(defaultRng))
  const [open, setOpen] = useState<number[]>([])
  const [matched, setMatched] = useState<string[]>([])
  const busy = useRef(false)
  const timers = useRef<number[]>([])
  const finish = useFinish('memory', onDone)
  const pairs = deck.length / 2

  useEffect(() => {
    const ts = timers.current
    const t = window.setTimeout(() => speak('Find two the same!', 'en', rate), 400)
    return () => {
      window.clearTimeout(t)
      ts.forEach((x) => window.clearTimeout(x))
    }
  }, [rate])

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms))

  const flip = (card: MemoryCard) => {
    if (busy.current || open.includes(card.key) || matched.includes(card.word)) return
    sfx.unlock()
    sfx.tap()
    void speak(card.say, 'en', rate)
    const now = [...open, card.key]
    setOpen(now)
    if (now.length < 2) return
    busy.current = true
    const [a, b] = now.map((k) => deck[k])
    if (a.word === b.word) {
      later(() => {
        sfx.correct()
        const done = [...matched, a.word]
        setMatched(done)
        setOpen([])
        busy.current = false
        void speak(praise('en'), 'en', rate)
        if (done.length === pairs) later(() => finish(pairs), 1400)
      }, 700)
    } else {
      later(() => {
        setOpen([])
        busy.current = false
      }, 1300)
    }
  }

  if (!child) return null
  const landscape = w > h
  const cols = landscape ? 4 : 2
  const rows = deck.length / cols
  const card = Math.floor(Math.min((w - 40 - (cols - 1) * 12) / cols, (h - 140 - (rows - 1) * 12) / rows, 170))

  return (
    <div className="screen mg-memory">
      <GameTop score={matched.length} total={pairs} onExit={onExit} />
      <div className="mg-memory-grid" style={{ gridTemplateColumns: `repeat(${cols}, ${card}px)` }}>
        {deck.map((c) => {
          const up = open.includes(c.key) || matched.includes(c.word)
          return (
            <button
              type="button"
              key={c.key}
              className={`mg-flip ${up ? 'up' : ''} ${matched.includes(c.word) ? 'matched' : ''}`}
              style={{ width: card, height: card }}
              onClick={() => flip(c)}
              data-card={c.word}
              data-up={up || undefined}
            >
              <span className="mg-face mg-back">?</span>
              <span className="mg-face mg-front">
                <Picture emoji={c.emoji} art={c.art} size={card * 0.62} />
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function BalloonView({ b, size, popped, wrong, onTap, index }: { b: Balloon; size: number; popped: boolean; wrong: boolean; onTap: () => void; index: number }) {
  const p = PALETTE[b.color]
  return (
    <button
      type="button"
      className={`mg-balloon ${popped ? 'popped' : ''} ${wrong ? 'wrong' : ''}`}
      style={{ width: size, height: size * 1.45, ['--i' as string]: index }}
      onClick={onTap}
      data-balloon={b.word}
    >
      <svg viewBox="0 0 100 145" width={size} height={size * 1.45} aria-hidden="true">
        <path d="M50 100 Q 46 120 54 144" stroke="#9a8a7a" strokeWidth="2" fill="none" />
        <ellipse cx="50" cy="52" rx="44" ry="50" fill={p.fill} stroke={p.dark} strokeWidth="3" />
        <path d="M44 100 L56 100 L50 108 Z" fill={p.dark} />
        <ellipse cx="32" cy="30" rx="8" ry="13" fill="#fff" opacity="0.45" />
      </svg>
      {(b.emoji || b.art || b.digit) && (
        <span className="mg-balloon-in" style={{ top: size * 0.22, width: size, height: size * 0.6 }}>
          {b.digit ? (
            <span className="mg-digit" style={{ fontSize: size * 0.48 }}>
              {b.digit}
            </span>
          ) : (
            <Picture emoji={b.emoji} art={b.art} size={size * 0.56} />
          )}
        </span>
      )}
      {popped && <span className="mg-pop" aria-hidden="true" />}
    </button>
  )
}

export function BalloonGame({ onDone, onExit }: { onDone: (s: SessionSummary) => void; onExit: () => void }) {
  const { child } = useStore()
  const { w, h } = useViewport()
  const rate = child?.settings.speechRate ?? 0.9
  const rounds = useMemo(() => balloonRounds(defaultRng), [])
  const [index, setIndex] = useState(0)
  const [popped, setPopped] = useState<string | null>(null)
  const [wrong, setWrong] = useState<string | null>(null)
  const timers = useRef<number[]>([])
  const misses = useRef(new Set<number>())
  const finish = useFinish('balloon', onDone)
  const round = rounds[index]

  useEffect(() => {
    const t = window.setTimeout(() => speak(round.ask, 'en', rate), index === 0 ? 400 : 200)
    return () => window.clearTimeout(t)
  }, [round, index, rate])
  useEffect(() => {
    const ts = timers.current
    return () => ts.forEach((x) => window.clearTimeout(x))
  }, [])

  const tap = (b: Balloon) => {
    if (popped) return
    sfx.unlock()
    if (b.word !== round.word) {
      sfx.wrong()
      misses.current.add(index)
      setWrong(b.word)
      timers.current.push(window.setTimeout(() => setWrong(null), 500))
      void speak(`${b.that} ${round.ask}`, 'en', rate)
      return
    }
    sfx.correct()
    setPopped(b.word)
    void speak(praise('en'), 'en', rate)
    timers.current.push(
      window.setTimeout(() => {
        setPopped(null)
        if (index + 1 >= rounds.length) finish(rounds.length, rounds.length - misses.current.size)
        else setIndex(index + 1)
      }, 1300),
    )
  }

  if (!child) return null
  const landscape = w > h
  const size = Math.floor(Math.min((w - 40) / (landscape ? 4.6 : 2.4), (h - 220) / (landscape ? 1.6 : 3.1), 150))

  return (
    <div className="screen mg-balloons">
      <GameTop score={index + (popped ? 1 : 0)} total={rounds.length} onExit={onExit} />
      <button type="button" className="prompt-bubble mg-ask" onClick={() => speak(round.ask, 'en', rate)} data-ask>
        <span className="speaker">🔊</span>
        <span className="prompt-text">{round.ask}</span>
      </button>
      <div className={`mg-sky ${landscape ? 'row' : ''}`} key={index} data-answer={round.word}>
        {round.balloons.map((b, i) => (
          <BalloonView
            key={b.word}
            b={b}
            index={i}
            size={size}
            popped={popped === b.word}
            wrong={wrong === b.word}
            onTap={() => tap(b)}
          />
        ))}
      </div>
    </div>
  )
}
