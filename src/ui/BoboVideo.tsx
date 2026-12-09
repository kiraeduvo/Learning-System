// Bobo 会动：几段 AI 生成的短片（开头、结尾都是同一个画面），照现在的状态换着播
//   idle 呼吸（一直循环）、talk 说话、listen 听、think 想一想：一直循环
//   wave 挥手、cheer 欢呼：播一次，播完回到 idle
// 每一段的开头画面一样，所以换的时候淡入淡出就看不出接缝。

import { useEffect, useRef, useState } from 'react'

export type BoboState = 'idle' | 'wave' | 'talk' | 'listen' | 'think' | 'cheer'

/** 已经有的短片；还没有的用别的代替 */
const CLIPS: BoboState[] = ['idle', 'wave', 'talk', 'listen', 'think', 'cheer']
const FALLBACK: Record<BoboState, BoboState> = {
  idle: 'idle',
  wave: 'wave',
  talk: 'talk',
  listen: 'listen',
  think: 'think',
  cheer: 'cheer',
}
const ONE_SHOT = new Set<BoboState>(['wave', 'cheer'])

function src(s: BoboState): string {
  return `${import.meta.env.BASE_URL}bobo/bobo-${s}.webm`
}

/**
 * state：现在要的样子。pulse 每加一，就再播一次（同一个 wave / cheer 也会重播）。
 */
export function BoboVideo({ state, pulse = 0 }: { state: BoboState; pulse?: number }) {
  const want = FALLBACK[state]
  const [shown, setShown] = useState<BoboState>(want)
  const els = useRef<Partial<Record<BoboState, HTMLVideoElement | null>>>({})

  // 要换的时候：新的从头播、淡入；播一次的播完回 idle
  useEffect(() => {
    setShown(want)
  }, [want, pulse])

  useEffect(() => {
    const el = els.current[shown]
    if (!el) return
    if (shown !== 'idle') el.currentTime = 0
    void el.play().catch(() => {})
    const others = CLIPS.filter((c) => c !== shown)
    const t = window.setTimeout(() => {
      for (const c of others) els.current[c]?.pause()
    }, 300)
    return () => window.clearTimeout(t)
  }, [shown, pulse])

  return (
    <div className="bobo-video" data-bobo={shown}>
      {CLIPS.map((c) => (
        <video
          key={c}
          ref={(el) => {
            els.current[c] = el
          }}
          className={c === shown ? 'on' : ''}
          src={src(c)}
          poster={c === 'idle' ? `${import.meta.env.BASE_URL}bobo/bobo-home.webp` : undefined}
          muted
          playsInline
          autoPlay={c === 'idle'}
          loop={!ONE_SHOT.has(c)}
          preload="auto"
          onEnded={() => {
            if (ONE_SHOT.has(c) && c === shown) setShown('idle')
          }}
        />
      ))}
    </div>
  )
}
