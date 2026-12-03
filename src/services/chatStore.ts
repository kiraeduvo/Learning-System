// AI 聊天要存的东西，全部放在 app 的资料（AppData）外面：
//   - API key：只在这台手机，不会跟着备份分享出去
//   - 聊天记录：给家长看孩子跟小熊说了什么（最近 30 次）
//   - 今天聊了几分钟：每天的上限用
// （备份是用 WhatsApp / Google Drive 分享的文字，所以 key 绝对不能放进 AppData。）

import { Preferences } from '@capacitor/preferences'
import { dateKey } from '../core/dates'
import type { ChatTopic } from '../core/chat'
import type { ChatUsage } from './ai'

const KEY_API = 'ai-api-key'
const KEY_LOG = 'chat-log-v1'
const KEY_USAGE = 'chat-usage-v1'
const MAX_RECORDS = 30

let cachedKey: string | null | undefined

export async function getApiKey(): Promise<string | null> {
  if (cachedKey !== undefined) return cachedKey
  try {
    const { value } = await Preferences.get({ key: KEY_API })
    cachedKey = value && value.trim() ? value.trim() : null
  } catch {
    cachedKey = null
  }
  return cachedKey
}

export async function setApiKey(key: string | null): Promise<void> {
  const k = key?.trim() || null
  cachedKey = k
  try {
    if (k) await Preferences.set({ key: KEY_API, value: k })
    else await Preferences.remove({ key: KEY_API })
  } catch {
    // ignore
  }
}

/** sk-ant-api03-…AbCd（家长区只显示头尾） */
export function maskKey(key: string): string {
  const k = key.trim()
  if (k.length <= 14) return '•'.repeat(k.length)
  return `${k.slice(0, 10)}…${k.slice(-4)}`
}

/** 看起来像不像 Anthropic 的 API key（只是提醒，不挡） */
export function looksLikeKey(key: string): boolean {
  return /^sk-ant-[A-Za-z0-9_-]{20,}$/.test(key.trim())
}

export interface ChatLine {
  who: 'buddy' | 'child' | 'app'
  text: string
  /** 小熊用中文 / 马来文帮忙的那一句 */
  help?: string
  /** 孩子是点图回答的 */
  tapped?: boolean
  /** 这一句让 AI 标记了，家长要看一下 */
  flag?: boolean
}

export interface ChatRecord {
  id: string
  childId: string
  childName: string
  startedAt: number
  durationSec: number
  topic: ChatTopic
  model: string
  lines: ChatLine[]
  /** 孩子回答了几次（说话或点图） */
  answers: number
  stars: number
  flagged: boolean
  usage: ChatUsage
  costUsd: number
  /** 聊天中出过的错（给家长看） */
  error?: string
}

function isRecord(v: unknown): v is ChatRecord {
  if (!v || typeof v !== 'object') return false
  const r = v as Partial<ChatRecord>
  return typeof r.id === 'string' && typeof r.startedAt === 'number' && Array.isArray(r.lines)
}

export async function loadChats(): Promise<ChatRecord[]> {
  try {
    const { value } = await Preferences.get({ key: KEY_LOG })
    if (!value) return []
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter(isRecord) : []
  } catch {
    return []
  }
}

/** 存一次聊天（新的放前面，最多留 30 次） */
export async function saveChat(rec: ChatRecord): Promise<void> {
  const all = (await loadChats()).filter((r) => r.id !== rec.id)
  try {
    await Preferences.set({ key: KEY_LOG, value: JSON.stringify([rec, ...all].slice(0, MAX_RECORDS)) })
  } catch {
    // ignore
  }
}

export async function clearChats(): Promise<void> {
  try {
    await Preferences.remove({ key: KEY_LOG })
  } catch {
    // ignore
  }
}

type UsageMap = Record<string, { date: string; seconds: number }>

async function loadUsage(): Promise<UsageMap> {
  try {
    const { value } = await Preferences.get({ key: KEY_USAGE })
    const parsed: unknown = value ? JSON.parse(value) : {}
    return parsed && typeof parsed === 'object' ? (parsed as UsageMap) : {}
  } catch {
    return {}
  }
}

/** 这个孩子今天聊了几秒 */
export async function usedToday(childId: string, now = Date.now()): Promise<number> {
  const u = (await loadUsage())[childId]
  return u && u.date === dateKey(now) && typeof u.seconds === 'number' ? u.seconds : 0
}

export async function addUsedTime(childId: string, seconds: number, now = Date.now()): Promise<void> {
  if (seconds <= 0) return
  const map = await loadUsage()
  const today = dateKey(now)
  const before = map[childId]?.date === today ? map[childId].seconds : 0
  map[childId] = { date: today, seconds: before + Math.round(seconds) }
  try {
    await Preferences.set({ key: KEY_USAGE, value: JSON.stringify(map) })
  } catch {
    // ignore
  }
}

/** 家长区：今天的时间重新算 */
export async function resetUsedTime(childId: string): Promise<void> {
  const map = await loadUsage()
  delete map[childId]
  try {
    await Preferences.set({ key: KEY_USAGE, value: JSON.stringify(map) })
  } catch {
    // ignore
  }
}
