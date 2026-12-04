// 背景音乐播放器：用 Web Audio 即时演奏 songs.ts 的儿歌（音乐盒的声音 + 轻轻的低音 + 一点回音）
//
// 模式：
//   menu：主页、贴纸册、换装……正常音量
//   game：练习的时候，比较小声
//   off ：家长区、第一次设定……不播
// 小熊说话时（duck）音乐压低；孩子对着麦克风说话时（pauseForMic）音乐暂停，手机才不会听错。
// Android（Capacitor）打开就可以播；浏览器要等第一次点画面。

import { midiToFreq, parseNotes, SONGS, type Note } from '../core/songs'

export type MusicMode = 'off' | 'menu' | 'game'

interface Playing {
  index: number
  melody: Note[]
  bass: Note[]
  /** 一拍几秒 */
  spb: number
  mi: number
  bi: number
  /** 下一个音什么时候开始（AudioContext 的时间） */
  mt: number
  bt: number
}

const LOOKAHEAD = 0.3
const TICK_MS = 80
/** 歌和歌之间停一下（拍数） */
const GAP_BEATS = 2

let ctx: AudioContext | null = null
let master: GainNode | null = null
let echoIn: GainNode | null = null
let enabled = true
let baseVolume = 0.3
let mode: MusicMode = 'off'
let ducked = false
let micPaused = false
let timer: number | undefined
let playing: Playing | null = null
let listenersReady = false

function ensureCtx(): AudioContext | null {
  if (ctx) return ctx
  try {
    ctx = new AudioContext()
  } catch {
    return null
  }
  master = ctx.createGain()
  master.gain.value = 0
  // 放大以后几个音叠在一起可能太大声：轻轻压一下，不会破音
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -6
  limiter.knee.value = 6
  limiter.ratio.value = 12
  limiter.attack.value = 0.003
  limiter.release.value = 0.25
  master.connect(limiter)
  limiter.connect(ctx.destination)
  // 回音：一点点就好，让音乐盒比较温暖
  echoIn = ctx.createGain()
  echoIn.gain.value = 0.18
  const delay = ctx.createDelay(1)
  delay.delayTime.value = 0.23
  const feedback = ctx.createGain()
  feedback.gain.value = 0.25
  echoIn.connect(delay)
  delay.connect(feedback)
  feedback.connect(delay)
  delay.connect(master)
  return ctx
}

/** 音乐盒的声音很柔，手机喇叭听起来太小声：整体放大（家长区的「小 / 中 / 大」还是一样用） */
const LOUDNESS = 1.8
/** 练习的时候小声一点（小熊说话时还会再压低，孩子说话时暂停） */
const GAME_LEVEL = 0.6

function targetGain(): number {
  if (!enabled || mode === 'off' || micPaused) return 0
  let g = baseVolume * LOUDNESS * (mode === 'game' ? GAME_LEVEL : 1)
  if (ducked) g *= 0.25
  return Math.min(1, g)
}

function applyGain(fast = false): void {
  if (!ctx || !master) return
  master.gain.setTargetAtTime(targetGain(), ctx.currentTime, fast ? 0.03 : 0.18)
}

/** 音乐盒：正弦波 + 高八度的泛音，敲一下就慢慢变小 */
function bell(midi: number, t: number, dur: number): void {
  if (!ctx || !master || !echoIn) return
  const f = midiToFreq(midi)
  const len = Math.min(1.6, Math.max(0.5, dur * 1.8))
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.45, t + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  const o1 = ctx.createOscillator()
  o1.type = 'sine'
  o1.frequency.setValueAtTime(f, t)
  const o2 = ctx.createOscillator()
  o2.type = 'sine'
  o2.frequency.setValueAtTime(f * 2, t)
  const g2 = ctx.createGain()
  g2.gain.value = 0.22
  o1.connect(g)
  o2.connect(g2).connect(g)
  g.connect(master)
  g.connect(echoIn)
  o1.start(t)
  o2.start(t)
  o1.stop(t + len + 0.05)
  o2.stop(t + len + 0.05)
}

/** 低音：柔柔的三角波 */
function bassNote(midi: number, t: number, dur: number): void {
  if (!ctx || !master) return
  const len = Math.min(1.4, Math.max(0.3, dur * 0.9))
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.2, t + 0.02)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  const o = ctx.createOscillator()
  o.type = 'triangle'
  o.frequency.setValueAtTime(midiToFreq(midi), t)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + len + 0.05)
}

function loadSong(index: number, at: number): Playing {
  const song = SONGS[((index % SONGS.length) + SONGS.length) % SONGS.length]
  return {
    index: SONGS.indexOf(song),
    melody: parseNotes(song.melody),
    bass: parseNotes(song.bass),
    spb: 60 / song.bpm,
    mi: 0,
    bi: 0,
    mt: at,
    bt: at,
  }
}

function tick(): void {
  if (!ctx || !playing) return
  const horizon = ctx.currentTime + LOOKAHEAD
  // 歌唱完了：停一下，接下一首
  for (let guard = 0; guard < 4; guard++) {
    const p = playing
    while (p.mi < p.melody.length && p.mt < horizon) {
      const n = p.melody[p.mi++]
      if (n.midi !== null) bell(n.midi, p.mt, n.beats * p.spb)
      p.mt += n.beats * p.spb
    }
    while (p.bi < p.bass.length && p.bt < horizon) {
      const n = p.bass[p.bi++]
      if (n.midi !== null) bassNote(n.midi, p.bt, n.beats * p.spb)
      p.bt += n.beats * p.spb
    }
    if (p.mi < p.melody.length || p.bi < p.bass.length) break
    playing = loadSong(p.index + 1, Math.max(p.mt, p.bt) + GAP_BEATS * p.spb)
  }
}

function canRun(): boolean {
  return enabled && mode !== 'off' && document.visibilityState !== 'hidden'
}

/** 照现在的设定开始 / 停止 */
function refresh(): void {
  if (!canRun()) {
    applyGain()
    window.clearInterval(timer)
    timer = undefined
    // 模式是 off：下次从新的一首开始；只是切到后台：保留
    if (mode === 'off' || !enabled) playing = null
    if (ctx && ctx.state === 'running' && document.visibilityState === 'hidden') void ctx.suspend()
    return
  }
  const c = ensureCtx()
  if (!c) return
  if (c.state === 'suspended') void c.resume().catch(() => {})
  if (!playing) playing = loadSong(Math.floor(Math.random() * SONGS.length), c.currentTime + 0.15)
  // 切回来的时候时间已经过了：从现在接着排
  if (playing.mt < c.currentTime) {
    playing.mt = c.currentTime + 0.1
    playing.bt = playing.mt
  }
  if (timer === undefined) timer = window.setInterval(tick, TICK_MS)
  tick()
  applyGain()
}

function setupListeners(): void {
  if (listenersReady) return
  listenersReady = true
  // 浏览器规定要先点一下才能出声
  const unlock = () => {
    if (ctx && ctx.state === 'suspended' && canRun()) void ctx.resume().catch(() => {})
    refresh()
  }
  document.addEventListener('pointerdown', unlock, { capture: true })
  document.addEventListener('visibilitychange', refresh)
}

export const music = {
  /** 家长设定：开 / 关、音量（0–1） */
  configure(opts: { enabled: boolean; volume: number }): void {
    enabled = opts.enabled
    baseVolume = Math.max(0, Math.min(1, opts.volume))
    setupListeners()
    refresh()
  },
  setMode(next: MusicMode): void {
    if (next === mode) return
    mode = next
    setupListeners()
    refresh()
  },
  /** 换下一首（主页的 🎵 按钮） */
  next(): void {
    if (!ctx || !canRun()) return
    playing = loadSong((playing?.index ?? -1) + 1, ctx.currentTime + 0.1)
    tick()
  },
  /** 小熊说话时压低 */
  duck(on: boolean): void {
    if (ducked === on) return
    ducked = on
    applyGain(on)
  },
  /** 孩子对着麦克风说话时暂停 */
  pauseForMic(on: boolean): void {
    if (micPaused === on) return
    micPaused = on
    applyGain(true)
  },
  /** 现在在播哪一首（测试、显示用） */
  current(): string | null {
    return playing && canRun() ? SONGS[playing.index].id : null
  },
}

// 测试用：看现在有没有在播（不影响 app）
declare global {
  interface Window {
    __music?: { current: () => string | null }
  }
}
if (typeof window !== 'undefined') window.__music = { current: music.current }
