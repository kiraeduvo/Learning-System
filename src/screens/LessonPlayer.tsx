// 动画课：小老师一句一句讲（嘴巴会动），白板上的东西跟着跳出来、滚、转；讲完做 4 题。
// 每答对一题 +1 颗星；上完课：答对的题数 + 5 个金币。

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { coinsFor } from '../core/collection'
import { generateQuestion } from '../core/generators'
import { praise, promptText, ui } from '../core/i18n'
import { LESSON_BONUS, LESSONS, type Lesson, type Visual } from '../core/lessons'
import { EN_LESSONS, type EnLesson } from '../core/enLessons'
import { activityLog } from '../core/report'
import type { ChoiceQuestion } from '../core/types'
import { ChoiceEngine } from '../engines/ChoiceEngine'
import { speak, stopSpeaking } from '../services/speech'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import { StarIcon } from '../ui/art'
import { Buddy } from '../ui/Buddy'
import { useViewport } from '../ui/hooks'
import { ClockArt, NoteArt } from '../ui/moneyClockArt'
import { SolidArt } from '../ui/solidArt'
import type { SessionSummary } from './Session'
import './lesson.css'

function VisualView({ v, board }: { v: Visual; board: number }) {
  const size = v.size * board
  let inner
  if (v.kind === 'solid') inner = <SolidArt solid={v.solid} color={v.color} size={size} />
  else if (v.kind === 'clock') inner = <ClockArt hour={v.hour} minute={v.minute} size={size} />
  else if (v.kind === 'note') inner = <NoteArt value={v.value} width={size} />
  else if (v.kind === 'emoji') inner = <span style={{ fontSize: size * 0.85, lineHeight: 1 }}>{v.emoji}</span>
  else inner = <span className="lesson-text" style={{ fontSize: size * 0.8 }}>{v.text}</span>
  return (
    <div
      className="lesson-visual"
      style={{ left: `${v.x * 100}%`, top: `${v.y * 100}%` }}
      data-visual={v.id}
    >
      {/* key 换了才会重新播动画 */}
      <div key={`${v.anim}-${v.delay}`} className={`lv-anim ${v.anim ?? ''}`} style={{ animationDelay: `${v.delay ?? 0}s` }}>
        {inner}
      </div>
    </div>
  )
}

export function LessonList({
  onBack,
  onPick,
  onPickEn,
}: {
  onBack: () => void
  onPick: (l: Lesson) => void
  onPickEn: (l: EnLesson) => void
}) {
  const { child } = useStore()
  if (!child) return null
  const lang = child.settings.lang
  return (
    <div className="screen lesson-list">
      <header className="session-top">
        <button type="button" className="round-btn" onClick={onBack} aria-label="back">
          ⌂
        </button>
        <h1 className="screen-title">🎬 {ui('lessons', lang)}</h1>
      </header>
      <div className="lesson-cards">
        {EN_LESSONS.map((l) => (
          <button
            type="button"
            key={l.id}
            className="lesson-card en"
            onClick={() => {
              sfx.unlock()
              sfx.tap()
              onPickEn(l)
            }}
            data-lesson={l.id}
          >
            <img className="lesson-card-poster" src={`${import.meta.env.BASE_URL}lesson/${l.guest.poster}.webp`} alt="" />
            <span className="lesson-card-title">
              {l.emoji} {l.title[lang]}
            </span>
            <span className="lesson-card-tag">English</span>
          </button>
        ))}
        {LESSONS.map((l, i) => (
          <button
            type="button"
            key={l.id}
            className={`lesson-card c${i % 4}`}
            onClick={() => {
              sfx.unlock()
              sfx.tap()
              onPick(l)
            }}
            data-lesson={l.id}
          >
            <span className="lesson-card-emoji">{l.emoji}</span>
            <span className="lesson-card-title">{l.title[lang]}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

type Phase = 'teach' | 'quiz'

export function LessonPlayer({
  lesson,
  onDone,
  onExit,
}: {
  lesson: Lesson
  onDone: (s: SessionSummary) => void
  onExit: () => void
}) {
  const { child, updateChild } = useStore()
  const { w, h } = useViewport()
  const lang = child?.settings.lang ?? 'zh'
  const rate = child?.settings.speechRate ?? 0.9
  const [phase, setPhase] = useState<Phase>('teach')
  const [step, setStep] = useState(0)
  const [talking, setTalking] = useState(false)
  const [qi, setQi] = useState(0)
  const [solved, setSolved] = useState(0)
  const run = useRef(0)
  const correct = useRef(0)
  const firstTry = useRef(0)
  const startedAt = useRef(Date.now())
  const questions = useMemo(() => {
    const recent: string[] = []
    return lesson.quiz.map((d) => {
      const q = generateQuestion(lesson.skill, d, Math.random, recent) as ChoiceQuestion
      recent.push(q.signature)
      return q
    })
  }, [lesson])

  useEffect(
    () => () => {
      run.current++
      stopSpeaking()
    },
    [],
  )

  const startQuiz = useCallback(() => {
    run.current++
    stopSpeaking()
    setTalking(false)
    setPhase('quiz')
  }, [])

  /** 讲这一步，讲完自动到下一步 */
  const teach = useCallback(
    async (i: number) => {
      const my = ++run.current
      setStep(i)
      setTalking(true)
      await speak(lesson.steps[i].say[lang], lang, rate)
      if (run.current !== my) return
      setTalking(false)
      await new Promise((r) => window.setTimeout(r, 900))
      if (run.current !== my) return
      if (i + 1 < lesson.steps.length) void teach(i + 1)
      else startQuiz()
    },
    [lesson, lang, rate, startQuiz],
  )

  useEffect(() => {
    const t = window.setTimeout(() => void teach(0), 500)
    return () => window.clearTimeout(t)
  }, [teach])

  // 每一题出来就念题目
  useEffect(() => {
    if (phase !== 'quiz' || !questions[qi]) return
    const t = window.setTimeout(() => void speak(promptText(questions[qi].prompt, lang), lang, rate), 400)
    return () => window.clearTimeout(t)
  }, [phase, qi, questions, lang, rate])

  const finish = useCallback(() => {
    const coins = coinsFor({ correct: correct.current }) + LESSON_BONUS
    updateChild((c) => ({
      ...c,
      coins: c.coins + coins,
      sessions: [...c.sessions, activityLog('lesson', startedAt.current, questions.length, firstTry.current)].slice(-200),
    }))
    onDone({ stars: correct.current, sticker: null, allCollected: false, rewardReached: null, coins, lesson: lesson.id })
  }, [onDone, lesson.id, questions.length, updateChild])

  const onSolved = ({ firstTry: ft }: { score: number; firstTry: boolean }) => {
    sfx.correct()
    correct.current++
    if (ft) firstTry.current++
    setSolved((n) => n + 1)
    updateChild((c) => ({ ...c, stars: c.stars + 1 }))
    void speak(praise(lang), lang, rate)
    window.setTimeout(() => {
      if (qi + 1 >= questions.length) finish()
      else setQi(qi + 1)
    }, 1400)
  }

  if (!child) return null
  const landscape = w > h
  const s = lesson.steps[step]
  const board = Math.floor(landscape ? Math.min(h - 150, w * 0.6) : Math.min(w - 32, h * 0.5))
  const teacher = Math.round(landscape ? Math.min(h * 0.32, 150) : Math.min(w * 0.26, 120))
  const total = lesson.steps.length + questions.length
  const done = phase === 'teach' ? step : lesson.steps.length + qi

  return (
    <div className={`screen lesson ${landscape ? 'landscape' : ''}`} data-phase={phase} data-step={step}>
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
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`pdot ${i < done ? 'done' : i === done ? 'now' : ''}`} />
          ))}
        </div>
        <div className="session-stars">
          <StarIcon size={26} />
          <span>{solved}</span>
        </div>
      </header>

      {phase === 'teach' ? (
        <div className="lesson-body">
          <div className="lesson-board" style={{ width: board, height: board * (landscape ? 0.92 : 0.9) }}>
            {s.show.map((v) => (
              <VisualView key={v.id} v={v} board={board} />
            ))}
          </div>
          <div className="lesson-side">
            <div className={`lesson-teacher ${talking ? 'talking' : ''} ${s.pose ?? ''}`}>
              <Buddy
                character={child.avatar}
                outfit={child.outfit}
                size={teacher}
                mood={s.pose === 'cheer' ? 'cheer' : s.pose === 'think' ? 'think' : 'happy'}
              />
            </div>
            <button
              type="button"
              className="story-caption lesson-caption"
              onClick={() => void teach(step)}
              data-caption
            >
              <span className="speaker">🔊</span>
              <span>{s.say[lang]}</span>
            </button>
            <button
              type="button"
              className="story-next"
              onClick={() => (step + 1 < lesson.steps.length ? void teach(step + 1) : startQuiz())}
              aria-label="next"
              data-next
            >
              ▶
            </button>
          </div>
        </div>
      ) : (
        <div className="lesson-quiz">
          <button
            type="button"
            className="prompt-bubble"
            onClick={() => void speak(promptText(questions[qi].prompt, lang), lang, rate)}
            data-ask
          >
            🔊 {promptText(questions[qi].prompt, lang)}
          </button>
          <div className="engine-wrap" key={qi}>
            <ChoiceEngine
              q={questions[qi]}
              lang={lang}
              say={(text, r) => void speak(text, lang, r ?? rate)}
              onSolved={onSolved}
            />
          </div>
        </div>
      )}
    </div>
  )
}
