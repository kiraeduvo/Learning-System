// 题型：看图说英文。
//
// choose（英文主题的难度 1）：三张大图，听了以后点对的那一张（Where is the dog? / Which one is football?），不用麦克风。
//   点对：叮一声，小熊说一次完整的句子（It's a dog!），停一下再庆祝。
//   点错：摇一摇，用英文说那一张是什么、再问一次（That's a cat. Where is the dog?），那张图下面出现它的名字。
//   错两次：对的那一张轻轻发亮。
// repeat / answer：说出图里的东西 / 颜色 / 数字。不用按麦克风：小熊问完就自动开始听。
//   麦克风真的开了才变红色（这时候说才听得到），旁边的圈圈跟着声音变大变小。
//   一听到对的字就算对（不用等孩子停下来）：小熊说一遍完整的句子（It's a cat!），然后庆祝、下一题。
//   没听到、说得不对：再示范一次（Listen: cat. Your turn!），说完自动再听；一题自动听 3 次，之后按麦克风再试。
//   试了两次：图下面出现那个字，也出现"下一题"按钮（不会卡住）。
//   手机不能听（没有语音识别 / 没给麦克风权限）：告诉孩子请大人帮忙，也可以按"我说了"继续。
// 👂 按钮：再听一次（choose 再问一次，其他的再示范一次，然后再听孩子说）。

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { heardWord } from '../core/english'
import { enTryAgain, promptText, ui } from '../core/i18n'
import type { SpeakChoice } from '../core/games/english'
import type { SpeakQuestion } from '../core/types'
import { listen, stopListening } from '../services/listen'
import { speak, stopSpeaking } from '../services/speech'
import { sfx } from '../services/sfx'
import { ItemArt } from '../ui/art'
import { TopicArtView } from '../ui/topicArt'
import { scoreFor, useViewport } from '../ui/hooks'
import type { EngineProps } from './types'
import './speak.css'

/** waiting：小熊在说话 / 麦克风准备中；listening：麦克风开了，说吧！；idle：不自动听了，按麦克风再试 */
type Phase = 'waiting' | 'listening' | 'idle' | 'correct' | 'unavailable'

/** 说对了（点对了）以后等小熊说完完整的句子（It's an elephant!），再庆祝 */
const SOLVE_DELAY = 1600
/** 麦克风最小多大（小手指要按得到） */
const MIC_MIN = 72

/** 图里有耳朵的时候，👂 按钮换成 🔊（不然孩子会以为按钮就是耳朵） */
const EAR = '👂'
const listenIcon = (emojis: (string | undefined)[]) => (emojis.includes(EAR) ? '🔊' : EAR)

// ---------- 听了以后点图：排版（纯计算，方便测试） ----------

/** 一张图卡里画 n 个东西（数字题）：排成差不多正方形，东西的大小 */
export function itemGrid(n: number, box: number): { cols: number; size: number } {
  const cols = Math.ceil(Math.sqrt(Math.max(1, n)))
  const rows = Math.ceil(Math.max(1, n) / cols)
  return { cols, size: Math.floor((box / Math.max(cols, rows)) * 0.9) }
}

/** 几个 emoji 拼成一张图（🐻🧒）就画小一点 */
const emojiCount = (s: string) => Array.from(s.replace(/\uFE0F/g, '')).length

export const CHOOSE_SPACING = {
  /** 图卡之间、图卡和 👂 按钮之间 */
  gap: 16,
  /** 👂 按钮 */
  listen: 72,
  /** 图卡下面的阴影 */
  shadow: 8,
}
/** 图卡最大（大平板上不要大得夸张）、最小（小手指要按得到） */
export const CHOICE_MAX = 260
export const CHOICE_MIN = 96

export interface ChooseLayout {
  /** 图卡排一横排还是一直行 */
  dir: 'row' | 'column'
  /** 👂 按钮放在图卡下面还是旁边 */
  listen: 'below' | 'side'
  /** 图卡的边长 */
  card: number
}

/** 选图卡可以最大的排法：直的手机排一直行，平板排一横排，横的手机 👂 放旁边 */
export function layoutChoose(boxW: number, boxH: number, n: number): ChooseLayout {
  const { gap, listen: L, shadow } = CHOOSE_SPACING
  let best: ChooseLayout | null = null
  let bestScore = -1
  for (const dir of ['row', 'column'] as const) {
    for (const listen of ['below', 'side'] as const) {
      const cols = dir === 'row' ? n : 1
      const rows = dir === 'row' ? 1 : n
      const w = boxW - (listen === 'side' ? L + gap : 0)
      const h = boxH - (listen === 'below' ? L + gap : 0)
      const card = Math.floor(
        Math.min((w - gap * (cols - 1)) / cols, (h - gap * (rows - 1) - shadow) / rows, CHOICE_MAX),
      )
      // 👂 放下面、图卡排一横排比较整齐，差不多大的时候用这种
      const score = card * (listen === 'below' ? 1.25 : 1) * (dir === 'row' ? 1.1 : 1)
      if (score > bestScore) {
        best = { dir, listen, card }
        bestScore = score
      }
    }
  }
  return { ...best!, card: Math.max(CHOICE_MIN, best!.card) }
}

/** 量出实际可以用的大小（扣掉上面的按钮、题目、手机的安全区），画之前就量好 */
function useBoxSize(ref: RefObject<HTMLElement | null>): { w: number; h: number } {
  const [box, setBox] = useState({ w: 0, h: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const size = { w: el.clientWidth, h: el.clientHeight }
      setBox((b) => (b.w === size.w && b.h === size.h ? b : size))
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return box
}

function ChooseGame({ q, say, onSolved }: EngineProps<SpeakQuestion>) {
  const { w, h } = useViewport()
  const rootRef = useRef<HTMLDivElement | null>(null)
  const box = useBoxSize(rootRef)
  const choices = q.choices ?? []
  /** 点错过的图（每一张只算一次错；再点一次还是会说它是什么） */
  const [tried, setTried] = useState<string[]>([])
  const [shake, setShake] = useState<{ word: string; n: number } | null>(null)
  const [solved, setSolved] = useState(false)
  const solvedRef = useRef(false)
  const triedRef = useRef<string[]>([])
  const shakeTimer = useRef<number | undefined>(undefined)
  const solveTimer = useRef<number | undefined>(undefined)

  useEffect(
    () => () => {
      window.clearTimeout(shakeTimer.current)
      window.clearTimeout(solveTimer.current)
    },
    [],
  )

  const question = promptText(q.prompt, 'en')

  const tap = (c: SpeakChoice) => {
    if (solvedRef.current) return
    if (c.word === q.word) {
      solvedRef.current = true
      setSolved(true)
      sfx.drop()
      say(`${q.model}!`)
      const mistakes = triedRef.current.length
      solveTimer.current = window.setTimeout(() => onSolved(scoreFor(mistakes)), SOLVE_DELAY)
      return
    }
    if (!triedRef.current.includes(c.word)) {
      triedRef.current = [...triedRef.current, c.word]
      setTried(triedRef.current)
    }
    setShake((s) => ({ word: c.word, n: (s?.n ?? 0) + 1 }))
    window.clearTimeout(shakeTimer.current)
    shakeTimer.current = window.setTimeout(() => setShake(null), 500)
    sfx.wrong()
    // 说那一张是什么，再问一次：That's a cat. Where is the dog?
    say(`${c.that}. ${question}`)
  }

  // 还没量到之前（第一次画）先用画面大小估计
  const layout = layoutChoose(box.w || w - 32, box.h || Math.max(240, h - 200), choices.length)
  const { card } = layout
  const hint = tried.length >= 2 && !solved
  const label = Math.round(Math.max(18, Math.min(32, card * 0.13)))

  return (
    <div
      ref={rootRef}
      className={`engine speak-engine choose listen-${layout.listen}`}
      data-answer={q.word}
      data-mode={q.mode}
      data-mistakes={tried.length}
    >
      <div className={`speak-choices ${layout.dir}`} style={{ gap: CHOOSE_SPACING.gap }}>
        {choices.map((c, i) => {
          const right = c.word === q.word
          const classes = [
            'speak-choice',
            c.label ? 'with-label' : '',
            tried.includes(c.word) ? 'tried' : '',
            shake?.word === c.word ? (shake.n % 2 ? 'shake-a' : 'shake-b') : '',
            solved && right ? 'right' : '',
            hint && right ? 'hint' : '',
          ]
          const showLabel = (solved && right) || tried.includes(c.word)
          // 外面一层负责一张一张跳出来，按钮自己负责摇一摇、发亮（动画分开，摇完不会再跳一次）
          return (
            <span key={c.word} className="speak-choice-slot" style={{ '--i': i } as CSSProperties}>
              <button
                type="button"
                className={classes.filter(Boolean).join(' ')}
                style={{ width: card, height: card }}
                onClick={() => tap(c)}
                data-word={c.word}
                data-correct={right ? 'true' : undefined}
                aria-label={c.word}
              >
                {c.letter ? (
                  <span className="speak-letter" style={{ fontSize: Math.round(card * 0.6) }} aria-hidden="true">
                    {c.letter}
                  </span>
                ) : c.art ? (
                  <TopicArtView kind={c.art} size={Math.round(card * (c.label ? 0.5 : 0.66))} />
                ) : c.item ? (
                  <ChoiceItems item={c.item} n={c.count ?? 1} box={Math.round(card * 0.72)} />
                ) : (
                  <span
                    className="speak-emoji"
                    style={{ fontSize: Math.round((card * (c.label ? 0.42 : 0.56)) / Math.max(1, emojiCount(c.emoji) * 0.7)) }}
                    aria-hidden="true"
                  >
                    {c.emoji}
                  </span>
                )}
                {c.label ? (
                  <span className="speak-choice-label" style={{ fontSize: Math.round(Math.max(20, Math.min(40, card * 0.17))) }}>
                    {c.label}
                  </span>
                ) : showLabel && (
                  <span className="speak-choice-word" style={{ fontSize: label }}>
                    {c.word}
                  </span>
                )}
              </button>
            </span>
          )
        })}
      </div>
      <button
        type="button"
        className="speak-listen"
        onClick={() => say(question)}
        aria-label="listen"
        data-listen
        disabled={solved}
      >
        {listenIcon(choices.map((c) => c.emoji))}
      </button>
    </div>
  )
}

/** 图卡里画 n 个一样的东西 */
function ChoiceItems({ item, n, box }: { item: SpeakChoice['item'] & object; n: number; box: number }) {
  const { cols, size } = itemGrid(n, box)
  return (
    <span className="speak-items" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)` }} aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <ItemArt key={i} item={item} size={size} />
      ))}
    </span>
  )
}

function MicIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect x="17" y="6" width="14" height="24" rx="7" fill="currentColor" />
      <path d="M11 22a13 13 0 0 0 26 0" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M24 35v7M17 42h14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

/** 一题最多自动听几次（第一次 + 没听到 / 说得不对以后再听）；之后按麦克风再试 */
const AUTO_LISTENS = 3
/** 一次最多听多久（毫秒） */
const LISTEN_MS = 7000

/** 告诉语音识别可能会听到哪些字（Android 13 以上比较容易猜对短短的字） */
function hintsFor(q: SpeakQuestion): string[] {
  return [...new Set([q.word, ...q.accept.slice(0, 6), q.model])]
}

function TalkGame({ q, lang, say, onSolved }: EngineProps<SpeakQuestion>) {
  const { w, h } = useViewport()
  const [phase, setPhase] = useState<Phase>('waiting')
  const [tries, setTries] = useState(0)
  const [heard, setHeard] = useState<string | null>(null)
  const alive = useRef(true)
  const solvedRef = useRef(false)
  const triesRef = useRef(0)
  const autoLeft = useRef(AUTO_LISTENS)
  /** 第几次听（旧的那一次回来了就不理） */
  const round = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  const levelRef = useRef<HTMLSpanElement | null>(null)

  const setLevel = (v: number) => levelRef.current?.style.setProperty('--level', v.toFixed(2))

  const finish = (score: { score: number; firstTry: boolean }, delay: number) => {
    if (solvedRef.current) return
    solvedRef.current = true
    timer.current = window.setTimeout(() => onSolved(score), delay)
  }

  /** 听一次：小熊说完才开始听，听到对的字马上算对（不用等孩子停下来） */
  const listenRound = async () => {
    if (!alive.current || solvedRef.current) return
    const my = ++round.current
    const current = () => alive.current && my === round.current && !solvedRef.current
    setPhase('waiting')
    setLevel(0)
    const result = await listen({
      lang: 'en-US',
      isMatch: (m) => heardWord(m, q.accept),
      hints: hintsFor(q),
      maxMs: LISTEN_MS,
      onReady: () => current() && setPhase('listening'),
      onLevel: (v) => current() && setLevel(v),
      onPartial: (m) => current() && setHeard(m[0] ?? null),
    })
    if (!current()) return
    setLevel(0)
    if (result.status === 'cancelled') {
      // 小熊又说话了（例如按了 🔊）：说完再听
      if (autoLeft.current > 0) void listenRound()
      else setPhase('idle')
      return
    }
    if (result.status === 'unavailable' || result.status === 'denied') {
      setPhase('unavailable')
      void speak(ui('micNotWorking', lang), lang)
      return
    }
    if (result.status === 'heard' && heardWord(result.matches, q.accept)) {
      setPhase('correct')
      setHeard(result.matches[0] ?? null)
      say(`${q.model}!`)
      finish(scoreFor(triesRef.current), SOLVE_DELAY)
      return
    }
    // 没听到或说得不对：再示范一次（Listen: cat. Your turn!），说完自动再听
    triesRef.current++
    setTries(triesRef.current)
    if (result.status === 'heard') {
      setHeard(result.matches[0] ?? null)
      sfx.wrong()
    } else setHeard(null)
    autoLeft.current--
    say(enTryAgain(q.word))
    if (autoLeft.current > 0) void listenRound()
    else setPhase('idle')
  }

  useEffect(() => {
    alive.current = true
    // 题目（350ms 后开始读）读完就开始听
    const t = window.setTimeout(() => void listenRound(), 600)
    return () => {
      alive.current = false
      window.clearTimeout(t)
      window.clearTimeout(timer.current)
      stopListening()
    }
    // 只在这一题开始时
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** 按麦克风：马上听（小熊还在说的话先停下来） */
  const tapMic = () => {
    if (phase === 'listening' || solvedRef.current) return
    stopSpeaking()
    sfx.tap()
    autoLeft.current = Math.max(autoLeft.current, 1)
    void listenRound()
  }

  /** 再听一次示范，听完换孩子说 */
  const tapListen = () => {
    if (solvedRef.current) return
    autoLeft.current = Math.max(autoLeft.current, 1)
    say(`${q.model}.`)
    void listenRound()
  }

  const n = q.count
  const cols = n <= 3 ? n : n <= 4 ? 2 : n <= 6 ? 3 : 5
  const rows = Math.ceil(n / cols)
  const pictureMax = Math.min(w * 0.78, h * 0.36, 420)
  const cell = Math.floor(Math.min(pictureMax / cols, pictureMax / rows, n === 1 ? 260 : 140))
  const mic = Math.round(Math.max(MIC_MIN, Math.min(w * 0.3, h * 0.15, 128)))
  const showWord = phase === 'correct' || tries >= 2
  const canSkip = tries >= 2 && phase !== 'correct'

  return (
    <div className="engine speak-engine" data-answer={q.word} data-mode={q.mode} data-phase={phase}>
      <div className={`speak-picture ${phase === 'correct' ? 'right' : ''}`}>
        <span className="speak-grid" style={{ gridTemplateColumns: `repeat(${cols}, ${cell}px)` }}>
          {Array.from({ length: n }, (_, i) => (
            <span key={i} className="speak-cell" style={{ width: cell, height: cell }}>
              {q.art ? (
                <TopicArtView kind={q.art} size={cell * 0.9} />
              ) : q.emoji ? (
                <span className="speak-emoji" style={{ fontSize: cell * 0.78 }}>
                  {q.emoji}
                </span>
              ) : (
                <ItemArt item={q.item} size={cell * 0.9} />
              )}
            </span>
          ))}
        </span>
        {showWord && (
          <span className="speak-word" style={{ fontSize: Math.max(28, Math.min(56, w * 0.11, h * 0.07)) }}>
            {q.word}
          </span>
        )}
      </div>

      {phase === 'unavailable' ? (
        <div className="speak-unavailable">
          <p>{ui('micNotWorking', lang)}</p>
          <button
            type="button"
            className="btn primary big"
            data-selfreport
            onClick={() => {
              sfx.tap()
              finish({ score: 0.5, firstTry: false }, 300)
            }}
          >
            ✓
          </button>
        </div>
      ) : (
        <div className="speak-controls">
          <button
            type="button"
            className="speak-listen"
            onClick={tapListen}
            aria-label="listen"
            data-listen
            disabled={phase === 'correct'}
          >
            {listenIcon([q.emoji])}
          </button>
          <span className={`speak-mic-wrap ${phase === 'listening' ? 'live' : ''}`} style={{ width: mic, height: mic }}>
            {/* 跟着声音变大变小的圈圈：孩子看得到手机有在听 */}
            <span className="speak-level" ref={levelRef} aria-hidden="true" />
            <button
              type="button"
              className={`speak-mic ${phase}`}
              style={{ width: mic, height: mic }}
              onClick={tapMic}
              data-mic
              aria-label="speak"
              disabled={phase === 'correct'}
            >
              <MicIcon size={mic * 0.5} />
            </button>
          </span>
          {canSkip ? (
            <button
              type="button"
              className="speak-next"
              onClick={() => {
                round.current++
                stopListening()
                finish({ score: 0, firstTry: false }, 200)
              }}
              data-next
              aria-label="next"
            >
              ▶
            </button>
          ) : (
            <span className="speak-next-space" />
          )}
        </div>
      )}
      {heard && phase !== 'correct' && <span className="speak-heard">“{heard}”</span>}
    </div>
  )
}

export function SpeakEngine(props: EngineProps<SpeakQuestion>) {
  return props.q.mode === 'choose' ? <ChooseGame {...props} /> : <TalkGame {...props} />
}
