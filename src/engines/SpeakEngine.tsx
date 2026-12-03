// 题型：看图说英文。按大大的麦克风，说出图里的东西 / 颜色 / 数字。
//
// 说对了：小熊用英文说一遍完整的句子（It's a cat!），然后庆祝。
// 没听到、说得不对：再示范一次（Listen: cat. Your turn!），不算失败，可以一直试。
// 试了两次：图下面出现那个字，也出现"下一题"按钮（不会卡住）。
// 手机不能听（没有语音识别 / 没给麦克风权限）：告诉孩子请大人帮忙，也可以按"我说了"继续。

import { useEffect, useRef, useState } from 'react'
import { heardWord } from '../core/english'
import { enTryAgain, ui } from '../core/i18n'
import type { SpeakQuestion } from '../core/types'
import { listen, stopListening } from '../services/listen'
import { speak, stopSpeaking } from '../services/speech'
import { sfx } from '../services/sfx'
import { ItemArt } from '../ui/art'
import { scoreFor, useViewport } from '../ui/hooks'
import type { EngineProps } from './types'
import './speak.css'

type Phase = 'idle' | 'listening' | 'correct' | 'unavailable'

/** 说对了以后等小熊说完完整的句子，再庆祝 */
const SOLVE_DELAY = 1600

function MicIcon({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <rect x="17" y="6" width="14" height="24" rx="7" fill="currentColor" />
      <path d="M11 22a13 13 0 0 0 26 0" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M24 35v7M17 42h14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function SpeakEngine({ q, lang, say, onSolved }: EngineProps<SpeakQuestion>) {
  const { w, h } = useViewport()
  const [phase, setPhase] = useState<Phase>('idle')
  const [tries, setTries] = useState(0)
  const [heard, setHeard] = useState<string | null>(null)
  const alive = useRef(true)
  const solvedRef = useRef(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      window.clearTimeout(timer.current)
      stopListening()
    }
  }, [])

  const finish = (score: { score: number; firstTry: boolean }, delay: number) => {
    if (solvedRef.current) return
    solvedRef.current = true
    timer.current = window.setTimeout(() => onSolved(score), delay)
  }

  const tapMic = async () => {
    if (phase === 'listening' || solvedRef.current) return
    stopSpeaking()
    sfx.tap()
    setPhase('listening')
    setHeard(null)
    const result = await listen('en-US')
    if (!alive.current || solvedRef.current) return
    if (result.status === 'unavailable' || result.status === 'denied') {
      setPhase('unavailable')
      void speak(ui('micNotWorking', lang), lang)
      return
    }
    if (result.status === 'heard' && heardWord(result.matches, q.accept)) {
      setPhase('correct')
      setHeard(result.matches[0] ?? null)
      say(`${q.model}!`)
      finish(scoreFor(tries), SOLVE_DELAY)
      return
    }
    // 没听到或说得不对：再示范一次，鼓励再试
    setPhase('idle')
    setTries((t) => t + 1)
    if (result.status === 'heard') setHeard(result.matches[0] ?? null)
    sfx.wrong()
    say(enTryAgain(q.word))
  }

  const n = q.count
  const cols = n <= 3 ? n : n <= 4 ? 2 : n <= 6 ? 3 : 5
  const rows = Math.ceil(n / cols)
  const pictureMax = Math.min(w * 0.78, h * 0.36, 420)
  const cell = Math.floor(Math.min(pictureMax / cols, pictureMax / rows, n === 1 ? 260 : 140))
  const mic = Math.round(Math.min(w * 0.3, h * 0.15, 128))
  const showWord = phase === 'correct' || tries >= 2
  const canSkip = tries >= 2 && phase !== 'correct'

  return (
    <div className="engine speak-engine" data-answer={q.word} data-phase={phase}>
      <div className={`speak-picture ${phase === 'correct' ? 'right' : ''}`}>
        <span className="speak-grid" style={{ gridTemplateColumns: `repeat(${cols}, ${cell}px)` }}>
          {Array.from({ length: n }, (_, i) => (
            <span key={i} className="speak-cell" style={{ width: cell, height: cell }}>
              {q.emoji ? (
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
          <span className="speak-word" style={{ fontSize: Math.max(28, Math.min(56, w * 0.11)) }}>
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
            onClick={() => say(`${q.model}.`)}
            aria-label="listen"
            disabled={phase === 'listening' || phase === 'correct'}
          >
            👂
          </button>
          <button
            type="button"
            className={`speak-mic ${phase}`}
            style={{ width: mic, height: mic }}
            onClick={() => void tapMic()}
            data-mic
            aria-label="speak"
            disabled={phase === 'correct'}
          >
            <MicIcon size={mic * 0.5} />
          </button>
          {canSkip ? (
            <button
              type="button"
              className="speak-next"
              onClick={() => {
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
