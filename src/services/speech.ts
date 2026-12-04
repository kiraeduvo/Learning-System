// 语音：英文课的固定句子用预先录好的自然语音（public/voice/，Kokoro 录的，清单在 core/voicePhrases.ts），
// 其他的用手机内建的"文字转语音"（浏览器用 speechSynthesis）。
//
// - 一句话拆成一句一句：每一句都有录音才用录音，不然整句话都用手机的语音（不要一句话两个声音）
// - 录音照家长设定的说话速度播快 / 播慢（音调不变）
// - whenQuiet()：等小熊说完（要听孩子说话之前用，不然麦克风会听到小熊自己的声音）

import { Capacitor } from '@capacitor/core'
import { QueueStrategy, TextToSpeech } from '@capacitor-community/text-to-speech'
import { VOICE_LANGS } from '../core/i18n'
import { voiceKey, voicePhraseList, voiceSegments, voiceSlug } from '../core/voicePhrases'
import { music } from './music'
import type { Lang } from '../core/types'

const isNative = Capacitor.isNativePlatform()
const resolved = new Map<Lang, string | null>()
let seq = 0

// 测试用：设定 window.__ttsMock 就不用真的读出来（可以记下读了什么）
declare global {
  interface Window {
    __ttsMock?: (text: string, lang: Lang) => Promise<void>
  }
}

export type VoiceStatus = 'ok' | 'fallback' | 'missing'

export interface SpeakOptions {
  /** 用录好的自然语音（默认：有录音就用）。AI 聊天不用：小熊的话每次不一样，一下录音一下手机的声音很奇怪 */
  clips?: boolean
  /** 用手机的哪一个语音（名字；家长区试听用） */
  voiceName?: string
}

// ---------- 家长设定 ----------

let natural = true
let enVoice: string | null = null

/** 英文用不用录好的自然语音、英文用手机的哪一个语音 */
export function configureVoice(o: { natural: boolean; enVoice: string | null }): void {
  natural = o.natural
  enVoice = o.enVoice
}

// ---------- 录好的语音 ----------

/** 说话速度 0.9（正常）= 录音原来的速度 */
const CLIP_BASE_RATE = 0.9
/** 两句之间停一下（毫秒） */
const CLIP_GAP_MS = 140

let clipSlugs: Set<string> | null = null

/** 整句话都有录音的话，回传每一句的录音档名字 */
export function clipsFor(text: string): { slug: string; text: string }[] | null {
  clipSlugs ??= new Set(voicePhraseList().map((p) => voiceSlug(voiceKey(p))))
  const segs = voiceSegments(text)
  if (segs.length === 0) return null
  const out: { slug: string; text: string }[] = []
  for (const s of segs) {
    const slug = voiceSlug(voiceKey(s))
    if (!clipSlugs.has(slug)) return null
    out.push({ slug, text: s })
  }
  return out
}

export function clipUrl(slug: string): string {
  return `./voice/${slug}.ogg`
}

const clipRate = (rate: number) => Math.max(0.75, Math.min(1.3, rate / CLIP_BASE_RATE))

let stopClip: (() => void) | null = null

/** 播一个录音；播不出来回传 false（就改用手机的语音） */
function playClip(slug: string, rate: number): Promise<boolean> {
  return new Promise((resolve) => {
    let el: HTMLAudioElement
    try {
      el = new Audio(clipUrl(slug))
    } catch {
      resolve(false)
      return
    }
    let done = false
    let guard: number | undefined
    const end = (ok: boolean) => {
      if (done) return
      done = true
      window.clearTimeout(guard)
      el.onended = null
      el.onerror = null
      if (stopClip === stop) stopClip = null
      resolve(ok)
    }
    const stop = () => {
      try {
        el.pause()
      } catch {
        // ignore
      }
      end(true)
    }
    stopClip = stop
    el.preservesPitch = true
    el.playbackRate = clipRate(rate)
    el.onended = () => end(true)
    el.onerror = () => end(false)
    // 万一一直没有播完（卡住了）：最多等几秒
    guard = window.setTimeout(stop, 8000)
    el.play().catch(() => end(false))
  })
}

const pause = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms))

/** 一句一句播；回传播完几句（中间播不出来就停在那里） */
async function playClips(clips: { slug: string }[], rate: number, my: number): Promise<number> {
  for (let i = 0; i < clips.length; i++) {
    if (my !== seq) return clips.length
    if (!(await playClip(clips[i].slug, rate))) return i
    if (i < clips.length - 1 && my === seq) await pause(CLIP_GAP_MS / clipRate(rate))
  }
  return clips.length
}

// ---------- 手机的语音 ----------

async function resolveLang(lang: Lang): Promise<string | null> {
  if (resolved.has(lang)) return resolved.get(lang) ?? null
  for (const code of VOICE_LANGS[lang]) {
    try {
      const { supported } = await TextToSpeech.isLanguageSupported({ lang: code })
      if (supported) {
        resolved.set(lang, code)
        return code
      }
    } catch {
      // 继续试下一个
    }
  }
  // 浏览器里语音列表可能还没载入，直接用第一个试试看
  const fallback = isNative ? null : VOICE_LANGS[lang][0]
  resolved.set(lang, fallback)
  return fallback
}

export interface DeviceVoice {
  /** 语音的名字（例如 en-us-x-tpf-local） */
  name: string
  lang: string
  /** 不用上网 */
  local: boolean
}

let voiceCache: DeviceVoice[] | null = null

/** 手机有哪些语音（插件用 voice 的号码指定：照名字排的顺序） */
async function deviceVoices(): Promise<DeviceVoice[]> {
  if (voiceCache) return voiceCache
  try {
    const { voices } = await TextToSpeech.getSupportedVoices()
    const list = voices.map((v) => ({ name: v.voiceURI || v.name, lang: v.lang, local: v.localService }))
    // 浏览器一开始可能还没载入：空的不要记住
    if (list.length > 0) voiceCache = list
    return list
  } catch {
    return []
  }
}

/** 家长区用：手机的英文语音（不用上网的放前面） */
export async function englishVoices(): Promise<DeviceVoice[]> {
  const list = (await deviceVoices()).filter((v) => /^en/i.test(v.lang))
  return list.sort((a, b) => Number(b.local) - Number(a.local) || a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name))
}

let ttsActive = false

async function deviceSpeak(text: string, lang: Lang, rate: number, my: number, voiceName: string | null): Promise<void> {
  const code = await resolveLang(lang)
  if (my !== seq || !code) return
  const voice = voiceName ? (await deviceVoices()).findIndex((v) => v.name === voiceName) : -1
  if (my !== seq) return
  music.duck(true)
  ttsActive = true
  try {
    await TextToSpeech.speak({
      text,
      lang: code,
      rate,
      // 1.0 最自然（调高会像机器人）
      pitch: 1,
      volume: 1,
      queueStrategy: QueueStrategy.Flush,
      ...(voice >= 0 ? { voice } : {}),
    })
  } catch {
    // 没有语音也可以继续玩
  } finally {
    if (my === seq) {
      ttsActive = false
      // 只有最后一句说完才把音乐调回来
      music.duck(false)
    }
  }
}

// ---------- 说话 ----------

/** 现在正在说的那一句（说完变 null） */
let current: Promise<void> | null = null
let speakHook: (() => void) | null = null

/** 开始说话的时候通知（listen.ts 用：小熊说话的时候不要听，不然会听到小熊自己的声音） */
export function onSpeak(cb: () => void): void {
  speakHook = cb
}

/** 读出一句话（会打断上一句）；说完才 resolve，不会丢出错误 */
export function speak(text: string, lang: Lang, rate = 0.9, opts: SpeakOptions = {}): Promise<void> {
  speakHook?.()
  const my = ++seq
  stopClip?.()
  const run = speakNow(text, lang, rate, my, opts)
  current = run
  void run.then(() => {
    if (current === run) current = null
  })
  return run
}

async function speakNow(text: string, lang: Lang, rate: number, my: number, opts: SpeakOptions): Promise<void> {
  try {
    if (window.__ttsMock) {
      await window.__ttsMock(text, lang).catch(() => {})
      return
    }
    let rest = text
    const clips = lang === 'en' && natural && opts.clips !== false && !opts.voiceName ? clipsFor(text) : null
    if (clips) {
      // 手机的语音还在说（例如上一句中文）：先停掉
      if (ttsActive) {
        ttsActive = false
        TextToSpeech.stop().catch(() => {})
      }
      music.duck(true)
      let played = 0
      try {
        played = await playClips(clips, rate, my)
      } finally {
        if (my === seq) music.duck(false)
      }
      if (played >= clips.length || my !== seq) return
      // 录音播不出来：剩下的用手机的语音
      rest = clips
        .slice(played)
        .map((c) => c.text)
        .join(' ')
    }
    await deviceSpeak(rest, lang, rate, my, opts.voiceName ?? (lang === 'en' ? enVoice : null))
  } catch {
    // 说不出来也可以继续玩
  }
}

/** 等小熊说完（最多等 maxMs）；没有在说就马上好 */
export async function whenQuiet(maxMs = 8000): Promise<void> {
  const deadline = performance.now() + maxMs
  while (current) {
    const c = current
    const left = deadline - performance.now()
    if (left <= 0) return
    let timer: number | undefined
    await Promise.race([c, new Promise<void>((r) => (timer = window.setTimeout(r, left)))])
    window.clearTimeout(timer)
    // 还是同一句：等太久了，不等了
    if (current === c) return
  }
}

/** 现在有没有在说话 */
export function isSpeaking(): boolean {
  return current !== null
}

export function stopSpeaking(): void {
  seq++
  current = null
  stopClip?.()
  ttsActive = false
  music.duck(false)
  TextToSpeech.stop().catch(() => {})
}

/** 家长区用：检查这种语言有没有语音 */
export async function voiceStatus(lang: Lang): Promise<VoiceStatus> {
  resolved.delete(lang)
  for (const [i, code] of VOICE_LANGS[lang].entries()) {
    try {
      const { supported } = await TextToSpeech.isLanguageSupported({ lang: code })
      if (supported) return i === 0 ? 'ok' : 'fallback'
    } catch {
      // ignore
    }
  }
  return 'missing'
}

/** 打开 Android 的语音资料安装画面 */
export async function openVoiceInstall(): Promise<boolean> {
  if (!isNative) return false
  try {
    await TextToSpeech.openInstall()
    return true
  } catch {
    return false
  }
}
