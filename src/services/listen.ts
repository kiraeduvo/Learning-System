// 听孩子说话：Android 用手机内建的语音识别（Google 语音服务，不用 API key），浏览器用 Web Speech API。
// 测试时可以设定 window.__speechMock，假装听到了什么。

import { Capacitor } from '@capacitor/core'
import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { music } from './music'

export type ListenOutcome =
  | { status: 'heard'; matches: string[] }
  /** 没听到 / 听不懂 */
  | { status: 'silent' }
  /** 手机没有语音识别 */
  | { status: 'unavailable' }
  /** 没有给麦克风权限 */
  | { status: 'denied' }

interface WebRecognition {
  lang: string
  maxAlternatives: number
  interimResults: boolean
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((ev: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
}

declare global {
  interface Window {
    __speechMock?: (lang: string) => Promise<string[]>
    SpeechRecognition?: new () => WebRecognition
    webkitSpeechRecognition?: new () => WebRecognition
  }
}

const isNative = Capacitor.isNativePlatform()
let webRec: WebRecognition | null = null

/** 听一次（孩子说完、停下来就结束）。听的时候背景音乐暂停 */
export async function listen(lang = 'en-US'): Promise<ListenOutcome> {
  music.pauseForMic(true)
  try {
    return await listenOnce(lang)
  } finally {
    music.pauseForMic(false)
  }
}

async function listenOnce(lang: string): Promise<ListenOutcome> {
  if (window.__speechMock) {
    try {
      return { status: 'heard', matches: await window.__speechMock(lang) }
    } catch (e) {
      // 测试：丢出 'unavailable' / 'denied' 模拟手机不能听
      const msg = e instanceof Error ? e.message : ''
      return msg === 'unavailable' || msg === 'denied' ? { status: msg } : { status: 'silent' }
    }
  }

  if (isNative) {
    try {
      const { available } = await SpeechRecognition.available()
      if (!available) return { status: 'unavailable' }
      let perm = await SpeechRecognition.checkPermissions()
      if (perm.speechRecognition !== 'granted') perm = await SpeechRecognition.requestPermissions()
      if (perm.speechRecognition !== 'granted') return { status: 'denied' }
    } catch {
      return { status: 'unavailable' }
    }
    try {
      const res = await SpeechRecognition.start({ language: lang, maxResults: 5, popup: false, partialResults: false })
      const matches = res.matches ?? []
      return matches.length > 0 ? { status: 'heard', matches } : { status: 'silent' }
    } catch {
      // Android 听不到、听不懂时会丢出错误（No match 之类）
      return { status: 'silent' }
    }
  }

  const Ctor = window.SpeechRecognition ?? window.webkitSpeechRecognition
  if (!Ctor) return { status: 'unavailable' }
  return new Promise((resolve) => {
    let done = false
    const finish = (o: ListenOutcome) => {
      if (done) return
      done = true
      webRec = null
      resolve(o)
    }
    try {
      const r = new Ctor()
      webRec = r
      r.lang = lang
      r.maxAlternatives = 5
      r.interimResults = false
      r.onresult = (ev) => {
        const alts = Array.from(ev.results[0] ?? []).map((a) => a.transcript)
        finish(alts.length > 0 ? { status: 'heard', matches: alts } : { status: 'silent' })
      }
      r.onerror = (ev) => {
        // 没给权限 → denied；没有麦克风、没有网络、不支持英文 → unavailable；没听到 → silent
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') finish({ status: 'denied' })
        else if (['audio-capture', 'network', 'language-not-supported'].includes(ev.error)) finish({ status: 'unavailable' })
        else finish({ status: 'silent' })
      }
      r.onend = () => finish({ status: 'silent' })
      r.start()
    } catch {
      finish({ status: 'unavailable' })
    }
  })
}

export function stopListening(): void {
  if (isNative) {
    SpeechRecognition.stop().catch(() => {})
    return
  }
  try {
    webRec?.stop()
  } catch {
    // ignore
  }
}

/** 家长区用：这台手机可以听英文吗 */
export async function listenAvailable(): Promise<'ok' | 'unavailable' | 'denied' | 'ask'> {
  if (window.__speechMock) return 'ok'
  if (isNative) {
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
