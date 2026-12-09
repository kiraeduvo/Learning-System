// 一次练习：按计划一题一题出，答对有星星，做完有贴纸

import type { Stamp } from '../core/checkin'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { dateKey } from '../core/dates'
import { generateQuestion, repeatKey } from '../core/generators'
import { praise, promptText } from '../core/i18n'
import { applyResult, planSession } from '../core/learning'
import { coinsFor } from '../core/collection'
import { LEVEL_QUESTIONS, nextLevel, starsFor, type LevelDef } from '../core/levels'
import { defaultRng } from '../core/rng'
import { pickNewSticker, type StickerDef } from '../core/stickers'
import type { ChildProfile, Lang, Question, SessionLog, SkillId } from '../core/types'
import { ChoiceEngine } from '../engines/ChoiceEngine'
import { ArithEngine } from '../engines/ArithEngine'
import { CountEngine } from '../engines/CountEngine'
import { MatchEngine } from '../engines/MatchEngine'
import { OrderEngine } from '../engines/OrderEngine'
import { SpeakEngine } from '../engines/SpeakEngine'
import { PositionEngine } from '../engines/PositionEngine'
import { SortEngine } from '../engines/SortEngine'
import { TraceEngine } from '../engines/TraceEngine'
import { speak, stopSpeaking } from '../services/speech'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import { StarIcon, type Mood } from '../ui/art'
import { BoboPose } from '../ui/BoboPose'

/** 每个游戏做了几题、第一次就对几题 */
function bySkillOf(results: { firstTry: boolean; skill: SkillId }[]): SessionLog['bySkill'] {
  const out: NonNullable<SessionLog['bySkill']> = {}
  for (const r of results) {
    const [q, f] = out[r.skill] ?? [0, 0]
    out[r.skill] = [q + 1, f + (r.firstTry ? 1 : 0)]
  }
  return out
}

export interface SessionSummary {
  stars: number
  sticker: StickerDef | null
  allCollected: boolean
  rewardReached: { goal: number; label: string } | null
  focusSkill?: SkillId
  /** 这次得到的金币 */
  coins?: number
  /** 讲完的故事（"再玩一次" = 再听一次） */
  story?: string
  /** 玩完的小游戏 */
  minigame?: 'memory' | 'balloon' | 'race'
  /** 闯关：这一关、这次几颗星（0 = 没做完）、下一关 */
  level?: { def: LevelDef; stars: number; firstClear: boolean; next: LevelDef | null }
  /** 上完的动画课（"再玩一次" = 再上一次） */
  lesson?: string
  /** 上完的英文微课 */
  enLesson?: string
  /** 今天第一次玩完：盖的章（App 加上去的） */
  stamp?: Stamp
  /** Bobo 加的经验（App 加上去的）：加了几点、加之前有几点 */
  xp?: { gained: number; before: number }
}

export function Session({
  focusSkill,
  level,
  onDone,
  onExit,
}: {
  focusSkill?: SkillId
  /** 闯关：固定这个游戏、这个难度，5 题 */
  level?: LevelDef
  onDone: (s: SessionSummary) => void
  onExit: () => void
}) {
  const { child, updateChild } = useStore()
  const childRef = useRef<ChildProfile | null>(child)
  childRef.current = child
  const lang = child?.settings.lang ?? 'zh'
  const rate = child?.settings.speechRate ?? 0.9

  // 开始时安排好要练哪些技能（之后不再变）
  const plan = useMemo(
    () =>
      level
        ? Array.from({ length: LEVEL_QUESTIONS }, () => level.skill)
        : child
        ? planSession(child.progress, {
            questionsPerSession: child.settings.questionsPerSession,
            unlockAll: child.settings.unlockAll,
            now: Date.now(),
            rng: defaultRng,
            focusSkill,
            subject: child.settings.subject,
          })
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const startedAt = useRef(Date.now())
  const recent = useRef<Record<string, string[]>>({})
  // 离开练习后，庆祝动画的计时器不要再做事
  const exited = useRef(false)
  const nextTimer = useRef<number | undefined>(undefined)
  const results = useRef<{ firstTry: boolean; skill: SkillId }[]>([])
  const [index, setIndex] = useState(0)
  const [question, setQuestion] = useState<Question | null>(null)
  const [mood, setMood] = useState<Mood>('happy')
  const [celebrate, setCelebrate] = useState(false)
  const [starsThisSession, setStarsThisSession] = useState(0)

  /** 用某一种语言读（英文课永远用英文读，其他用孩子设定的语言） */
  const sayIn = useCallback((text: string, v: Lang, r?: number) => void speak(text, v, r ?? rate), [rate])
  const voice: Lang = question?.voiceLang ?? lang
  const say = useCallback((text: string, r?: number) => sayIn(text, voice, r), [sayIn, voice])

  // 做到这一题才生成，用最新的难度
  useEffect(() => {
    const c = childRef.current
    if (!c || index >= plan.length) return
    const skill = plan[index]
    const d = level?.difficulty ?? c.progress[skill]?.difficulty ?? 1
    const q = generateQuestion(skill, d, defaultRng, recent.current[skill] ?? [], { speak: c.settings.speakEnglish })
    recent.current[skill] = [...(recent.current[skill] ?? []), repeatKey(q)].slice(-5)
    setQuestion(q)
    setMood('happy')
    const t = window.setTimeout(() => sayIn(promptText(q.prompt, lang), q.voiceLang ?? lang), 350)
    return () => window.clearTimeout(t)
  }, [index, plan, lang, sayIn])

  useEffect(() => {
    // 开发模式会先卸载再装一次：装上时要设回 false，不然练习会卡住
    exited.current = false
    return () => {
      exited.current = true
      window.clearTimeout(nextTimer.current)
      stopSpeaking()
    }
  }, [])

  const finish = useCallback(
    (completed: number) => {
      const c = childRef.current
      if (!c || exited.current) return
      exited.current = true
      window.clearTimeout(nextTimer.current)
      const firstTry = results.current.filter((r) => r.firstTry).length
      const now = Date.now()
      const fullSession = completed === plan.length
      const sticker = fullSession ? pickNewSticker(c.stickers, defaultRng) : null
      let rewardReached: SessionSummary['rewardReached'] = null
      if (c.reward) {
        const before = c.stars - completed - c.reward.startStars
        const after = c.stars - c.reward.startStars
        if (before < c.reward.goalStars && after >= c.reward.goalStars)
          rewardReached = { goal: c.reward.goalStars, label: c.reward.label }
      }
      const levelStars = level && fullSession ? starsFor(firstTry, plan.length) : 0
      const best = level ? c.levels[level.id] ?? 0 : 0
      const firstClear = !!level && levelStars > 0 && best === 0
      const coins = coinsFor({
        correct: completed,
        level: level ? { stars: levelStars, best, crown: level.crown } : undefined,
      })
      updateChild((ch) => ({
        ...ch,
        coins: ch.coins + coins,
        levels:
          level && levelStars > (ch.levels[level.id] ?? 0) ? { ...ch.levels, [level.id]: levelStars } : ch.levels,
        stickers: sticker ? [...ch.stickers, sticker.id] : ch.stickers,
        sessions: [
          ...ch.sessions,
          {
            date: dateKey(startedAt.current),
            startedAt: startedAt.current,
            durationSec: Math.round((now - startedAt.current) / 1000),
            questions: completed,
            firstTryCorrect: firstTry,
            skills: [...new Set(plan.slice(0, completed))],
            kind: (level ? 'level' : 'practice') as SessionLog['kind'],
            bySkill: bySkillOf(results.current),
          },
        ].slice(-200),
      }))
      onDone({
        stars: completed,
        sticker,
        allCollected: fullSession && !sticker,
        rewardReached,
        focusSkill,
        coins,
        ...(level ? { level: { def: level, stars: levelStars, firstClear, next: nextLevel(level) } } : {}),
      })
    },
    [plan, updateChild, onDone, focusSkill, level],
  )

  const onSolved = useCallback(
    (r: { score: number; firstTry: boolean }) => {
      if (!question) return
      results.current.push({ firstTry: r.firstTry, skill: question.skill })
      sfx.correct()
      setMood('cheer')
      setCelebrate(true)
      setStarsThisSession((s) => s + 1)
      say(praise(voice))
      // 马上存进度（中途离开也不会丢）
      updateChild((ch) => ({
        ...ch,
        stars: ch.stars + 1,
        progress: {
          ...ch.progress,
          [question.skill]: applyResult(ch.progress[question.skill], { skill: question.skill, ...r }, Date.now()),
        },
      }))
      nextTimer.current = window.setTimeout(() => {
        if (exited.current) return
        setCelebrate(false)
        if (index + 1 >= plan.length) finish(index + 1)
        else setIndex(index + 1)
      }, 1600)
    },
    [question, index, plan.length, say, voice, updateChild, finish],
  )

  if (!child || !question) return <div className="screen session" />

  const engineProps = { lang, say, onSolved }
  return (
    <div className="screen session">
      <header className="session-top">
        <button
          type="button"
          className="round-btn"
          onClick={() => {
            stopSpeaking()
            // 答对了正在庆祝的那一题也算完成
            const completed = results.current.length
            if (completed > 0) finish(completed)
            else {
              exited.current = true
              onExit()
            }
          }}
          aria-label="home"
        >
          ⌂
        </button>
        <div className="progress-dots" aria-label="progress">
          {plan.map((_, i) => (
            <span key={i} className={`pdot ${i < index ? 'done' : i === index ? 'now' : ''}`} />
          ))}
        </div>
        <div className="session-stars">
          <StarIcon size={26} />
          <span>{starsThisSession}</span>
        </div>
      </header>

      <div className="prompt-row">
        <span className="mascot-small">
          <BoboPose size={100} pose={mood === 'cheer' ? 'cheer' : mood === 'think' ? 'think' : 'happy'} />
        </span>
        <button type="button" className="prompt-bubble" onClick={() => say(promptText(question.prompt, lang))}>
          <span className="speaker">🔊</span>
          <span className="prompt-text">{promptText(question.prompt, lang)}</span>
        </button>
      </div>

      <div className="engine-wrap" key={`${index}-${question.signature}`} data-engine={question.engine}>
        {question.engine === 'count' && <CountEngine q={question} {...engineProps} />}
        {question.engine === 'choice' && <ChoiceEngine q={question} {...engineProps} />}
        {question.engine === 'sort' && <SortEngine q={question} {...engineProps} />}
        {question.engine === 'trace' && <TraceEngine q={question} {...engineProps} />}
        {question.engine === 'order' && <OrderEngine q={question} {...engineProps} />}
        {question.engine === 'match' && <MatchEngine q={question} {...engineProps} />}
        {question.engine === 'position' && <PositionEngine q={question} {...engineProps} />}
        {question.engine === 'arith' && <ArithEngine q={question} {...engineProps} />}
        {question.engine === 'speak' && <SpeakEngine q={question} {...engineProps} />}
      </div>

      {celebrate && (
        <div className="celebrate" aria-hidden="true">
          <div className="burst">
            <StarIcon size={150} />
          </div>
          {Array.from({ length: 10 }, (_, i) => (
            <span key={i} className="confetti" style={{ ['--i' as string]: i }} />
          ))}
        </div>
      )}
    </div>
  )
}
