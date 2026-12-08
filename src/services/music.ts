// 背景音乐：播 public/music/ 里的音乐档（家长用 AI 生成的原创音乐，压成 ogg）
//
// 模式（每一种有自己的音乐，一直循环播）：
//   menu ：主页、贴纸册、换装……（4 首轮流，🎵 按钮换下一首）
//   map  ：闯关地图
//   story：故事
//   game ：练习、小游戏、动画课（比较小声）
//   off  ：家长区、聊天、第一次设定……不播
// 小熊说话时（duck）音乐压低；孩子对着麦克风说话时（pauseForMic）音乐暂停，手机才不会听错。
// 儿歌（有人唱）另外播：playSong 的时候背景音乐先停。
// 每一首记得播到哪里：从故事回到主页，主页的音乐接着播。

export type MusicMode = 'off' | 'menu' | 'map' | 'story' | 'game'

export const TRACKS: Record<Exclude<MusicMode, 'off'>, string[]> = {
  menu: ['bgm-home-1', 'bgm-home-2', 'bgm-home-3', 'bgm-home-4'],
  map: ['bgm-map'],
  story: ['bgm-story'],
  game: ['bgm-game'],
}

export const SONG_IDS = ['song-abc', 'song-count', 'song-colors'] as const
export type SongId = (typeof SONG_IDS)[number]

/** 练习的时候小声一点 */
const GAME_LEVEL = 0.6
/** 音量变化的速度（每 50 毫秒走多少） */
const STEP_MS = 50
const FADE_PER_STEP = 0.06

let enabled = true
let baseVolume = 0.3
let mode: MusicMode = 'off'
let ducked = false
let micPaused = false
let menuIndex = Math.floor(Math.random() * TRACKS.menu.length)
let song: { id: SongId; el: HTMLAudioElement; onEnd?: () => void } | null = null
let listenersReady = false
let timer: number | undefined

const els = new Map<string, HTMLAudioElement>()

function url(id: string): string {
  return `${import.meta.env.BASE_URL}music/${id}.ogg`
}

function element(id: string, loop = true): HTMLAudioElement {
  let el = els.get(id)
  if (!el) {
    el = new Audio(url(id))
    el.loop = loop
    el.preload = 'auto'
    el.volume = 0
    els.set(id, el)
  }
  return el
}

function trackFor(m: MusicMode): string | null {
  if (m === 'off') return null
  return m === 'menu' ? TRACKS.menu[menuIndex % TRACKS.menu.length] : TRACKS[m][0]
}

function hidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden'
}

function targetVolume(id: string): number {
  if (!enabled || hidden() || micPaused || song) return 0
  if (id !== trackFor(mode)) return 0
  let v = baseVolume * (mode === 'game' ? GAME_LEVEL : 1)
  if (ducked) v *= 0.25
  return Math.max(0, Math.min(1, v))
}

/** 每一首慢慢走到该有的音量；变成 0 的就暂停 */
function step(): void {
  let moving = false
  for (const [id, el] of els) {
    if (song && el === song.el) continue
    const want = targetVolume(id)
    if (want > 0 && el.paused) void el.play().catch(() => {})
    const diff = want - el.volume
    if (Math.abs(diff) > 0.001) {
      el.volume = Math.abs(diff) <= FADE_PER_STEP ? want : el.volume + Math.sign(diff) * FADE_PER_STEP
      moving = true
    }
    if (el.volume <= 0.001 && want === 0 && !el.paused) el.pause()
  }
  if (!moving) {
    window.clearInterval(timer)
    timer = undefined
  }
}

function refresh(fast = false): void {
  const id = trackFor(mode)
  if (id && enabled && !hidden()) element(id)
  if (fast) {
    // 压低 / 暂停要马上
    for (const [tid, el] of els) {
      if (song && el === song.el) continue
      const want = targetVolume(tid)
      if (want < el.volume) el.volume = want
    }
  }
  if (timer === undefined) timer = window.setInterval(step, STEP_MS)
  step()
}

function setupListeners(): void {
  if (listenersReady || typeof document === 'undefined') return
  listenersReady = true
  // 浏览器规定要先点一下才能出声
  document.addEventListener('pointerdown', () => refresh(), { capture: true })
  document.addEventListener('visibilitychange', () => {
    if (hidden() && song) song.el.pause()
    else if (song) void song.el.play().catch(() => {})
    refresh(true)
  })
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
    if (mode !== 'menu') return
    const old = els.get(trackFor('menu') ?? '')
    menuIndex = (menuIndex + 1) % TRACKS.menu.length
    const el = element(trackFor('menu')!)
    el.currentTime = 0
    if (old) old.volume = 0
    refresh()
  },
  /** 小熊说话时压低 */
  duck(on: boolean): void {
    if (ducked === on) return
    ducked = on
    refresh(on)
  },
  /** 孩子对着麦克风说话时暂停 */
  pauseForMic(on: boolean): void {
    if (micPaused === on) return
    micPaused = on
    refresh(true)
    if (song) {
      if (on) song.el.pause()
      else void song.el.play().catch(() => {})
    }
  },
  /** 唱儿歌（背景音乐先停）；唱完叫 onEnd */
  playSong(id: SongId, onEnd?: () => void): void {
    music.stopSong()
    const el = new Audio(url(id))
    el.volume = 1
    song = { id, el, onEnd }
    el.onended = () => {
      if (song?.el !== el) return
      song = null
      refresh()
      onEnd?.()
    }
    refresh(true)
    void el.play().catch(() => {})
  },
  stopSong(): void {
    if (!song) return
    song.el.pause()
    song.el.onended = null
    song = null
    refresh()
  },
  /** 唱到第几秒（歌词跟着亮） */
  songTime(): number {
    return song ? song.el.currentTime : 0
  },
  /** 过关的小音乐（几秒，跟背景音乐一起没关系） */
  jingle(): boolean {
    if (!enabled) return false
    const el = new Audio(url('jingle-clear'))
    el.volume = Math.min(1, baseVolume * 1.6)
    void el.play().catch(() => {})
    window.setTimeout(() => {
      // 只要开头那一段：慢慢变小再停
      const fade = window.setInterval(() => {
        el.volume = Math.max(0, el.volume - 0.05)
        if (el.volume <= 0) {
          window.clearInterval(fade)
          el.pause()
        }
      }, 60)
    }, 3500)
    return true
  },
  /** 现在在播哪一首（测试、显示用） */
  current(): string | null {
    if (song) return song.id
    const id = trackFor(mode)
    return id && targetVolume(id) > 0 ? id : null
  },
}

// 测试用：看现在有没有在播（不影响 app）
declare global {
  interface Window {
    __music?: { current: () => string | null }
  }
}
if (typeof window !== 'undefined') window.__music = { current: music.current }
