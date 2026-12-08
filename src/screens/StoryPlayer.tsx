// 播一个故事：一页一页念（英文），说话的角色嘴巴会动；有问题就停下来等孩子点。
// 每一题答对 +1 颗星；故事讲完：答对的题数 + 5 个金币。

import { useCallback, useEffect, useRef, useState } from 'react'
import { coinsFor } from '../core/collection'
import { activityLog } from '../core/report'
import { praise } from '../core/i18n'
import {
  ACTOR_EMOJI,
  artUrl,
  faceArt,
  type Actor,
  type Face,
  type Story,
  type StoryPage,
  type Who,
} from '../core/stories'
import { speak, stopSpeaking } from '../services/speech'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import { StarIcon } from '../ui/art'
import { useViewport } from '../ui/hooks'
import type { SessionSummary } from './Session'
import './story.css'

/** 讲完一个故事多给的金币 */
export const STORY_BONUS = 5

type Phase = 'lines' | 'ask' | 'solved'

function ActorView({ actor, speaking, flap, face, size }: { actor: Actor; speaking: boolean; flap: boolean; face: Face; size: number }) {
  // 说话的时候在「张嘴」跟原来的表情之间换，看起来像在讲话
  const shown: Face = speaking && flap ? 'talk' : face
  const url = artUrl(faceArt(actor.who, shown))
  return (
    <div
      className={`story-actor ${speaking ? 'speaking' : ''} ${url ? 'has-art' : ''}`}
      style={{ left: `${actor.x * 100}%`, width: size, height: size * (actor.who === 'pip' ? 0.8 : 1.35) }}
      data-actor={actor.who}
      data-face={shown}
    >
      {url ? <img src={url} alt="" draggable={false} /> : <span style={{ fontSize: size * 0.78 }}>{ACTOR_EMOJI[actor.who]}</span>}
    </div>
  )
}

export function StoryPlayer({
  story,
  onDone,
  onExit,
}: {
  story: Story
  onDone: (s: SessionSummary) => void
  onExit: () => void
}) {
  const { child, updateChild } = useStore()
  const { w, h } = useViewport()
  const rate = child?.settings.speechRate ?? 0.9
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('lines')
  const [line, setLine] = useState(0)
  const [speaker, setSpeaker] = useState<Who | null>(null)
  const [flap, setFlap] = useState(false)
  const [wrong, setWrong] = useState<number | null>(null)
  const [solvedCount, setSolvedCount] = useState(0)
  const correct = useRef(0)
  const firstTry = useRef(0)
  const missed = useRef(false)
  const startedAt = useRef(Date.now())
  const run = useRef(0)
  const page: StoryPage = story.pages[index]

  // 说话的时候嘴巴一开一合
  useEffect(() => {
    if (!speaker) return
    const t = window.setInterval(() => setFlap((f) => !f), 170)
    return () => {
      window.clearInterval(t)
      setFlap(false)
    }
  }, [speaker])

  useEffect(
    () => () => {
      run.current++
      stopSpeaking()
    },
    [],
  )

  const finish = useCallback(() => {
    const coins = coinsFor({ correct: correct.current }) + STORY_BONUS
    updateChild((c) => ({
      ...c,
      coins: c.coins + coins,
      sessions: [...c.sessions, activityLog('story', startedAt.current, correct.current, firstTry.current)].slice(-200),
    }))
    onDone({ stars: correct.current, sticker: null, allCollected: false, rewardReached: null, coins, story: story.id })
  }, [onDone, story.id, updateChild])

  const next = useCallback(() => {
    if (index + 1 >= story.pages.length) finish()
    else {
      setIndex(index + 1)
      setPhase('lines')
      setLine(0)
    }
  }, [index, story.pages.length, finish])

  /** 念这一页（从第 from 句开始） */
  const playLines = useCallback(
    async (from = 0) => {
      const my = ++run.current
      setPhase('lines')
      for (let i = from; i < page.lines.length; i++) {
        if (run.current !== my) return
        setLine(i)
        setSpeaker(page.lines[i].who ?? null)
        await speak(page.lines[i].text, 'en', rate)
        if (run.current !== my) return
        setSpeaker(null)
        await new Promise((r) => window.setTimeout(r, 350))
      }
      if (run.current !== my) return
      if (page.ask) {
        missed.current = false
        setPhase('ask')
        void speak(page.ask.q, 'en', rate)
      } else {
        window.setTimeout(() => run.current === my && next(), 500)
      }
    },
    [page, rate, next],
  )

  useEffect(() => {
    const t = window.setTimeout(() => void playLines(0), index === 0 ? 500 : 250)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])

  const answer = (i: number) => {
    if (phase !== 'ask' || !page.ask) return
    sfx.unlock()
    if (i !== page.ask.answer) {
      missed.current = true
      sfx.wrong()
      setWrong(i)
      window.setTimeout(() => setWrong(null), 500)
      void speak(page.ask.q, 'en', rate)
      return
    }
    const my = ++run.current
    sfx.correct()
    setPhase('solved')
    correct.current++
    if (!missed.current) firstTry.current++
    setSolvedCount((n) => n + 1)
    updateChild((c) => ({ ...c, stars: c.stars + 1 }))
    void (async () => {
      await speak(`${praise('en')} ${page.ask!.model}`, 'en', rate)
      if (run.current !== my) return
      window.setTimeout(() => run.current === my && next(), 700)
    })()
  }

  if (!child) return null
  const landscape = w > h
  const scene = Math.floor(landscape ? Math.min(h - 100, w * 0.58) : Math.min(w - 32, h * 0.56))
  const actorSize = scene * (artUrl('lily-happy') ? 0.32 : 0.26)
  const ask = page.ask
  const showAsk = phase !== 'lines' && ask
  const bgUrl = artUrl(`bg-${page.bg}`)
  const current = page.lines[Math.min(line, page.lines.length - 1)]

  return (
    <div className={`screen story ${landscape ? 'landscape' : ''}`} data-phase={phase}>
      <header className="session-top">
        <button
          type="button"
          className="round-btn"
          onClick={() => {
            run.current++
            stopSpeaking()
            onExit()
          }}
          aria-label="back"
        >
          ⌂
        </button>
        <div className="progress-dots" aria-label="progress">
          {story.pages.map((_, i) => (
            <span key={i} className={`pdot ${i < index ? 'done' : i === index ? 'now' : ''}`} />
          ))}
        </div>
        <div className="session-stars">
          <StarIcon size={26} />
          <span>{solvedCount}</span>
        </div>
      </header>

      <div className="story-body">
        <div
          className={`story-scene bg-${page.bg} ${bgUrl ? 'has-art' : ''}`}
          style={{ width: scene, height: scene, backgroundImage: bgUrl ? `url(${bgUrl})` : undefined }}
          key={index}
          data-page={index}
        >
          {(page.props ?? []).map((p) => {
            const choiceIndex = ask?.mode === 'scene' ? ask.choices.findIndex((c) => c.prop === p.id) : -1
            if (p.reveal && phase !== 'solved') return null
            const tappable = choiceIndex >= 0 && phase === 'ask'
            return (
              <button
                type="button"
                key={p.id}
                className={`story-prop ${tappable ? 'tappable' : ''} ${wrong === choiceIndex && choiceIndex >= 0 ? 'shake' : ''} ${p.reveal ? 'reveal' : ''}`}
                style={{
                  left: `${p.x * 100}%`,
                  top: `${p.y * 100}%`,
                  fontSize: scene * (p.size ?? 0.12),
                }}
                onClick={() => choiceIndex >= 0 && answer(choiceIndex)}
                disabled={!tappable}
                data-prop={p.id}
                data-correct={choiceIndex >= 0 && choiceIndex === ask?.answer ? 'true' : undefined}
              >
                {p.emoji}
              </button>
            )
          })}
          {page.actors.map((a) => (
            <ActorView
              key={a.who}
              actor={a}
              size={actorSize}
              speaking={speaker === a.who}
              flap={flap}
              face={(speaker === a.who && current?.face) || a.face || 'happy'}
            />
          ))}
        </div>

        <div className="story-side">
          <button
            type="button"
            className="story-caption"
            onClick={() => {
              if (phase === 'lines') void playLines(line)
              else if (ask) void speak(ask.q, 'en', rate)
            }}
            data-caption
          >
            <span className="speaker">🔊</span>
            <span>{showAsk ? ask.q : current?.text}</span>
          </button>
          {showAsk && ask.mode === 'cards' && (
            <div className="story-cards">
              {ask.choices.map((c, i) => (
                <button
                  type="button"
                  key={i}
                  className={`story-card ${wrong === i ? 'shake' : ''} ${phase === 'solved' && i === ask.answer ? 'right' : ''}`}
                  onClick={() => answer(i)}
                  data-card={i}
                  data-correct={i === ask.answer ? 'true' : undefined}
                >
                  {c.emoji && <span className="story-card-emoji">{c.emoji}</span>}
                  {c.label && <span className="story-card-label">{c.label}</span>}
                </button>
              ))}
            </div>
          )}
          {phase === 'lines' && (
            <button type="button" className="story-next" onClick={() => {
                run.current++
                stopSpeaking()
                setSpeaker(null)
                if (!page.ask) next()
                else {
                  missed.current = false
                  setPhase('ask')
                  void speak(page.ask.q, 'en', rate)
                }
              }} aria-label="next" data-next>
              ▶
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
