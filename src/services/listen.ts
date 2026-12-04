// 听孩子说话：Android 用手机内建的语音识别（Google 语音服务，不用 API key），浏览器用 Web Speech API。
//
// Android 用自己写的 KidSpeech 插件（android/.../KidSpeechPlugin.java）：
//   - onReady：麦克风真的开始听了（画面这时候才叫孩子说话，第一个字才不会不见）
//   - onLevel：音量 0–1（画面跟着声音动）
//   - isMatch：一边听一边猜，猜到对的字就马上结束，不用等孩子停下来
//   - hints：可能会听到的字（Android 13 以上比较容易猜对短短的 cat、two）
// 麦克风权限还是用 @capacitor-community/speech-recognition 问；万一 KidSpeech 不能用，也用它来听（旧的方法）。
// 小熊说话的时候不听（等它说完），不然会听到小熊自己的声音。
// 测试时可以设定 window.__speechMock，假装听到了什么。

import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { music } from './music'
import { onSpeak, whenQuiet } from './speech'

export type ListenOutcome =
  | { status: 'heard'; matches: string[] }
  /** 没听到 / 听不懂（network：手机的语音识别要上网，网路不好） */
  | { status: 'silent'; reason?: 'network' | 'error' }
  /** 手机没有语音识别 */
  | { status: 'unavailable' }
  /** 没有给麦克风权限 */
  | { status: 'denied' }
  /** app 自己停掉的（stopListening：换题、离开、按了别的按钮） */
  | { status: 'cancelled' }

export interface ListenOptions {
  /** 语言（默认 en-US） */
  lang?: string
  /** 一边听一边猜：这些猜测算对的话马上结束（不用等孩子停下来） */
  isMatch?: (matches: string[]) => boolean
  /** 可能会听到的字 */
  hints?: string[]
  /** 最多听多久（毫秒，默认 8000） */
  maxMs?: number
  /** 停多久算说完（毫秒；有些手机不理这个设定） */
  silenceMs?: number
  /** 麦克风开始听了 */
  onReady?: () => void
  /** 听到声音了 */
  onSpeech?: () => void
  /** 音量 0–1 */
  onLevel?: (level: number) => void
  /** 一边听一边猜的结果 */
  onPartial?: (matches: string[]) => void
}

interface WebAlternative {
  transcript: string
}
interface WebResult extends ArrayLike<WebAlternative> {
  isFinal: boolean
}
interface WebRecognition {
  lang: string
  maxAlternatives: number
  interimResults: boolean
  continuous: boolean
  onaudiostart: (() => void) | null
  onspeechstart: (() => void) | null
  onresult: ((ev: { resultIndex: number; results: ArrayLike<WebResult> }) => void) | null
  onerror: ((ev: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

declare global {
  interface Window {
    /** 测试用：假装听到了什么（丢出 'unavailable' / 'denied' 模拟手机不能听，其他错误算没听到） */
    __speechMock?: (lang: string, opts: { hints: string[] }) => Promise<string[]>
    SpeechRecognition?: new () => WebRecognition
    webkitSpeechRecognition?: new () => WebRecognition
  }
}

// ---------- KidSpeech 插件（Android） ----------

type KidStatus = 'heard' | 'silent' | 'denied' | 'network' | 'unavailable' | 'error' | 'cancelled'

interface KidSpeechPlugin {
  start(o: { language: string; maxResults: number; maxMs: number; silenceMs: number; hints: string[] }): Promise<{
    status: KidStatus
    matches?: string[]
    message?: string
  }>
  stop(): Promise<void>
  cancel(): Promise<void>
  addListener(event: 'ready' | 'speechStart' | 'speechEnd', fn: () => void): Promise<PluginListenerHandle>
  addListener(event: 'level', fn: (e: { db: number }) => void): Promise<PluginListenerHandle>
  addListener(event: 'partial', fn: (e: { matches: string[] }) => void): Promise<PluginListenerHandle>
}

const KidSpeech = registerPlugin<KidSpeechPlugin>('KidSpeech')

/** 现在这一次的回呼（插件的事件只有一组，送给现在这一次） */
interface Session {
  ready(): void
  speech(): void
  level(db: number): void
  partial(matches: string[]): void
}
let session: Session | null = null
let kidListeners: Promise<void> | null = null

function ensureKidListeners(): Promise<void> {
  kidListeners ??= Promise.all([
    KidSpeech.addListener('ready', () => session?.ready()),
    KidSpeech.addListener('speechStart', () => session?.speech()),
    KidSpeech.addListener('level', (e) => session?.level(e.db)),
    KidSpeech.addListener('partial', (e) => session?.partial(e.matches ?? [])),
  ]).then(() => undefined)
  return kidListeners
}

/** Android 的音量（rmsdB，大约 -2 安静 ～ 10 很大声）→ 0–1 */
export function levelFromDb(db: number): number {
  if (!Number.isFinite(db)) return 0
  return Math.max(0, Math.min(1, (db + 2) / 12))
}

const hasText = (m: readonly string[] | undefined): m is string[] => !!m && m.some((s) => s.trim() !== '')

// ---------- 共用 ----------

/** 现在这一次怎么停：cancel（不要了）、stop（说完了，给我听到的） */
interface Control {
  cancel(): void
  stop(): void
}
let active: Control | null = null
let seq = 0
let permissionOk = false

/** 听一次。孩子说完（或猜到对的字）就结束。听的时候背景音乐暂停 */
export async function listen(arg: string | ListenOptions = 'en-US'): Promise<ListenOutcome> {
  const o: ListenOptions = typeof arg === 'string' ? { lang: arg } : arg
  stopListening()
  const my = seq
  // 小熊还在说话：等它说完（最多几秒），不然会听到小熊自己的声音
  await whenQuiet(6000)
  if (my !== seq) return { status: 'cancelled' }
  music.pauseForMic(true)
  try {
    return await listenOnce(o, my)
  } finally {
    if (my === seq) {
      active = null
      music.pauseForMic(false)
    }
  }
}

async function listenOnce(o: ListenOptions, my: number): Promise<ListenOutcome> {
  const lang = o.lang ?? 'en-US'
  if (window.__speechMock) return mockListen(o, lang)
  if (Capacitor.isNativePlatform()) {
    const perm = await nativePermission()
    if (perm !== 'ok') return { status: perm }
    if (my !== seq) return { status: 'cancelled' }
    if (Capacitor.isPluginAvailable('KidSpeech')) {
      try {
        await ensureKidListeners()
        if (my !== seq) return { status: 'cancelled' }
        return await kidListen(o, lang)
      } catch {
        // 插件有问题：用旧的方法
      }
    }
    return communityListen(lang)
  }
  return webListen(o, lang)
}

async function nativePermission(): Promise<'ok' | 'unavailable' | 'denied'> {
  if (permissionOk) return 'ok'
  try {
    const { available } = await SpeechRecognition.available()
    if (!available) return 'unavailable'
    let perm = await SpeechRecognition.checkPermissions()
    if (perm.speechRecognition !== 'granted') perm = await SpeechRecognition.requestPermissions()
    if (perm.speechRecognition !== 'granted') return 'denied'
    permissionOk = true
    return 'ok'
  } catch {
    return 'unavailable'
  }
}

/** 一次的结束：只算第一次 */
function once(resolve: (o: ListenOutcome) => void, cleanup: () => void): (o: ListenOutcome) => void {
  let done = false
  return (out) => {
    if (done) return
    done = true
    cleanup()
    resolve(out)
  }
}

function kidListen(o: ListenOptions, lang: string): Promise<ListenOutcome> {
  return new Promise((resolve) => {
    const maxMs = o.maxMs ?? 8000
    // 插件万一没有回答，JS 自己结束
    const guard = window.setTimeout(() => {
      settle({ status: 'silent', reason: 'error' })
      void KidSpeech.cancel().catch(() => {})
    }, maxMs + 4000)
    const settle = once(resolve, () => {
      window.clearTimeout(guard)
      if (session === s) session = null
      if (active === ctl) active = null
    })
    // 上一次留下来的事件（还在路上）不要算：这一次开始听了才看音量和猜测
    let started = false
    const s: Session = {
      ready() {
        started = true
        o.onReady?.()
      },
      speech() {
        started = true
        o.onSpeech?.()
      },
      level(db) {
        if (started) o.onLevel?.(levelFromDb(db))
      },
      partial(matches) {
        if (!started || !hasText(matches)) return
        o.onPartial?.(matches)
        if (o.isMatch?.(matches)) {
          settle({ status: 'heard', matches })
          void KidSpeech.cancel().catch(() => {})
        }
      },
    }
    const ctl: Control = {
      cancel() {
        settle({ status: 'cancelled' })
        void KidSpeech.cancel().catch(() => {})
      },
      stop() {
        void KidSpeech.stop().catch(() => {})
      },
    }
    session = s
    active = ctl
    KidSpeech.start({ language: lang, maxResults: 5, maxMs, silenceMs: o.silenceMs ?? 0, hints: o.hints ?? [] }).then(
      (r) => settle(fromKid(r.status, r.matches)),
      () => settle({ status: 'silent', reason: 'error' }),
    )
  })
}

function fromKid(status: KidStatus, matches: string[] | undefined): ListenOutcome {
  switch (status) {
    case 'heard':
      return hasText(matches) ? { status: 'heard', matches } : { status: 'silent' }
    case 'denied':
      return { status: 'denied' }
    case 'unavailable':
      return { status: 'unavailable' }
    case 'cancelled':
      return { status: 'cancelled' }
    case 'network':
      return { status: 'silent', reason: 'network' }
    case 'error':
      return { status: 'silent', reason: 'error' }
    default:
      return { status: 'silent' }
  }
}

/** 旧的方法（KidSpeech 不能用的时候）：孩子停下来才知道听到什么 */
function communityListen(lang: string): Promise<ListenOutcome> {
  return new Promise((resolve) => {
    const settle = once(resolve, () => {
      if (active === ctl) active = null
    })
    const ctl: Control = {
      cancel() {
        settle({ status: 'cancelled' })
        SpeechRecognition.stop().catch(() => {})
      },
      stop() {
        SpeechRecognition.stop().catch(() => {})
      },
    }
    active = ctl
    SpeechRecognition.start({ language: lang, maxResults: 5, popup: false, partialResults: false }).then(
      (res) => settle(hasText(res.matches) ? { status: 'heard', matches: res.matches } : { status: 'silent' }),
      // Android 听不到、听不懂时会丢出错误（No match 之类）
      () => settle({ status: 'silent' }),
    )
  })
}

function webListen(o: ListenOptions, lang: string): Promise<ListenOutcome> {
  const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition
  if (!Ctor) return Promise.resolve({ status: 'unavailable' })
  return new Promise((resolve) => {
    let r: WebRecognition | null = null
    let last: string[] | null = null
    const guard = window.setTimeout(() => {
      try {
        r?.stop()
      } catch {
        // ignore
      }
    }, o.maxMs ?? 8000)
    const settle = once(resolve, () => {
      window.clearTimeout(guard)
      if (active === ctl) active = null
    })
    const ctl: Control = {
      cancel() {
        settle({ status: 'cancelled' })
        try {
          r?.abort()
        } catch {
          // ignore
        }
      },
      stop() {
        try {
          r?.stop()
        } catch {
          // ignore
        }
      },
    }
    active = ctl
    try {
      r = new Ctor()
      r.lang = lang
      r.maxAlternatives = 5
      r.interimResults = true
      r.continuous = false
      r.onaudiostart = () => o.onReady?.()
      r.onspeechstart = () => o.onSpeech?.()
      r.onresult = (ev) => {
        const res = ev.results[ev.results.length - 1]
        if (!res) return
        const alts = Array.from(res, (a) => a.transcript).filter((t) => t.trim() !== '')
        if (alts.length === 0) return
        last = alts
        if (res.isFinal) {
          settle({ status: 'heard', matches: alts })
          return
        }
        o.onPartial?.(alts)
        if (o.isMatch?.(alts)) {
          settle({ status: 'heard', matches: alts })
          try {
            r?.abort()
          } catch {
            // ignore
          }
        }
      }
      r.onerror = (ev) => {
        // 没给权限 → denied；没有麦克风、不支持英文 → unavailable；没听到 → silent
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') settle({ status: 'denied' })
        else if (ev.error === 'audio-capture' || ev.error === 'language-not-supported') settle({ status: 'unavailable' })
        else if (ev.error === 'network') settle({ status: 'silent', reason: 'network' })
        else settle(last ? { status: 'heard', matches: last } : { status: 'silent' })
      }
      r.onend = () => settle(last ? { status: 'heard', matches: last } : { status: 'silent' })
      r.start()
    } catch {
      settle({ status: 'unavailable' })
    }
  })
}

function mockListen(o: ListenOptions, lang: string): Promise<ListenOutcome> {
  return new Promise((resolve) => {
    const settle = once(resolve, () => {
      if (active === ctl) active = null
    })
    const ctl: Control = {
      cancel: () => settle({ status: 'cancelled' }),
      stop: () => {},
    }
    active = ctl
    o.onReady?.()
    window.__speechMock!(lang, { hints: o.hints ?? [] }).then(
      (matches) => {
        if (hasText(matches)) o.onPartial?.(matches)
        settle(hasText(matches) ? { status: 'heard', matches } : { status: 'silent' })
      },
      (e: unknown) => {
        const msg = e instanceof Error ? e.message : ''
        settle(msg === 'unavailable' || msg === 'denied' ? { status: msg } : { status: 'silent' })
      },
    )
  })
}

/** 不听了（换题、离开、按了别的按钮）：正在听的那一次回答 cancelled */
export function stopListening(): void {
  seq++
  const a = active
  active = null
  a?.cancel()
  music.pauseForMic(false)
}

// 小熊开始说话：正在听（或等着要听）的那一次停掉，不然会听到小熊自己的声音
onSpeak(stopListening)

/** 孩子说完了（例如按了"说好了"）：停下来，用已经听到的 */
export function finishListening(): void {
  active?.stop()
}

/** 现在有没有在听 */
export function isListening(): boolean {
  return active !== null
}

/** 家长区用：这台手机可以听英文吗 */
export async function listenAvailable(): Promise<'ok' | 'unavailable' | 'denied' | 'ask'> {
  if (window.__speechMock) return 'ok'
  if (Capacitor.isNativePlatform()) {
    try {
      const { available } = await SpeechRecognition.available()
      if (!available) return 'unavailable'
      const perm = await SpeechRecognition.checkPermissions()
      if (perm.speechRecognition === 'granted') return 'ok'
      return perm.speechRecognition === 'denied' ? 'denied' : 'ask'
    } catch {
      return 'unavailable'
    }
  }
  return window.SpeechRecognition || window.webkitSpeechRecognition ? 'ok' : 'unavailable'
}
