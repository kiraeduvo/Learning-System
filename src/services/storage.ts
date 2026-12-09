// 存档：全部存在手机里（不需要上网）。也可以导出/还原备份。

import { startingXp } from '../core/xp'
import { checkinsFromSessions } from '../core/checkin'
import { COLLECTIBLE_BY_ID, START_COINS } from '../core/collection'
import { Preferences } from '@capacitor/preferences'
import type { AppData, AvatarId, ChatModel, ChildProfile, ChildSettings, Lang, Outfit } from '../core/types'

const KEY = 'learning-system-data-v1'
const BACKUP_TAG = 'learning-system-backup'

export const DEFAULT_SETTINGS: ChildSettings = {
  lang: 'zh',
  questionsPerSession: 8,
  dailySessionLimit: 0,
  speechRate: 0.9,
  sound: true,
  unlockAll: false,
  subject: 'english',
  music: true,
  musicInGames: true,
  musicVolume: 0.3,
  chatModel: 'claude-opus-5-5',
  chatMinutes: 5,
  chatDailyMinutes: 15,
  chatHelp: true,
  naturalVoice: true,
  enVoice: null,
  speakEnglish: false,
}

const CHAT_MODELS: ChatModel[] = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5']
const num = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && v >= min && v <= max ? v : fallback

export const NO_OUTFIT: Outfit = { hat: null, glasses: null, neck: null }

function normalizeOutfit(raw: unknown): Outfit {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Outfit, unknown>>
  const slot = (v: unknown) => (typeof v === 'string' && v.length > 0 && v.length < 40 ? v : null)
  return { hat: slot(o.hat), glasses: slot(o.glasses), neck: slot(o.neck) }
}

export function emptyData(): AppData {
  return { version: 1, activeChildId: null, children: [] }
}

export function newChild(name: string, birthYear: number, avatar: AvatarId, lang: Lang): ChildProfile {
  return {
    id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name,
    birthYear,
    avatar,
    outfit: { ...NO_OUTFIT },
    settings: { ...DEFAULT_SETTINGS, lang },
    reward: null,
    stars: 0,
    stickers: [],
    progress: {},
    sessions: [],
    levels: {},
    coins: START_COINS,
    collection: [],
    checkins: [],
    xp: 0,
  }
}

const AVATARS: AvatarId[] = ['bear', 'bunny', 'chick', 'cat']
const LANGS: Lang[] = ['zh', 'ms', 'en']

function normalizeLevels(raw: unknown): Record<string, number> {
  const out: Record<string, number> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [k, v] of Object.entries(raw as Record<string, unknown>))
    if (typeof v === 'number' && v >= 1 && v <= 3 && k.length < 80) out[k] = Math.round(v)
  return out
}

/** 读进来的资料补齐缺少的栏位（以后加新功能时，旧资料也能用） */
function normalizeChild(raw: unknown): ChildProfile | null {
  if (!raw || typeof raw !== 'object') return null
  const c = raw as Partial<ChildProfile>
  if (typeof c.id !== 'string' || typeof c.name !== 'string') return null
  const s = (c.settings ?? {}) as Partial<ChildSettings>
  return {
    id: c.id,
    name: c.name,
    birthYear: typeof c.birthYear === 'number' ? c.birthYear : new Date().getFullYear() - 4,
    avatar: AVATARS.includes(c.avatar as AvatarId) ? (c.avatar as AvatarId) : 'bear',
    outfit: normalizeOutfit(c.outfit),
    settings: {
      ...DEFAULT_SETTINGS,
      ...s,
      lang: LANGS.includes(s.lang as Lang) ? (s.lang as Lang) : DEFAULT_SETTINGS.lang,
      subject: s.subject === 'math' ? 'math' : 'english',
      music: typeof s.music === 'boolean' ? s.music : DEFAULT_SETTINGS.music,
      musicInGames: typeof s.musicInGames === 'boolean' ? s.musicInGames : DEFAULT_SETTINGS.musicInGames,
      musicVolume:
        typeof s.musicVolume === 'number' && s.musicVolume >= 0 && s.musicVolume <= 1
          ? s.musicVolume
          : DEFAULT_SETTINGS.musicVolume,
      chatModel: CHAT_MODELS.includes(s.chatModel as ChatModel) ? (s.chatModel as ChatModel) : DEFAULT_SETTINGS.chatModel,
      chatMinutes: num(s.chatMinutes, 1, 30, DEFAULT_SETTINGS.chatMinutes),
      chatDailyMinutes: num(s.chatDailyMinutes, 1, 120, DEFAULT_SETTINGS.chatDailyMinutes),
      chatHelp: typeof s.chatHelp === 'boolean' ? s.chatHelp : DEFAULT_SETTINGS.chatHelp,
      naturalVoice: typeof s.naturalVoice === 'boolean' ? s.naturalVoice : DEFAULT_SETTINGS.naturalVoice,
      speakEnglish: typeof s.speakEnglish === 'boolean' ? s.speakEnglish : DEFAULT_SETTINGS.speakEnglish,
      enVoice: typeof s.enVoice === 'string' && s.enVoice.length > 0 && s.enVoice.length < 200 ? s.enVoice : null,
    },
    reward: c.reward && typeof c.reward.goalStars === 'number' ? c.reward : null,
    stars: typeof c.stars === 'number' ? c.stars : 0,
    stickers: Array.isArray(c.stickers) ? c.stickers.filter((x) => typeof x === 'string') : [],
    progress: c.progress && typeof c.progress === 'object' ? c.progress : {},
    sessions: Array.isArray(c.sessions) ? c.sessions.slice(-200) : [],
    levels: normalizeLevels(c.levels),
    coins: typeof c.coins === 'number' && c.coins >= 0 ? Math.floor(c.coins) : START_COINS,
    collection: Array.isArray(c.collection)
      ? [...new Set(c.collection.filter((id): id is string => typeof id === 'string' && id in COLLECTIBLE_BY_ID))]
      : [],
    checkins: Array.isArray(c.checkins)
      ? checkinsFromSessions(c.checkins.map((date) => ({ date })))
      : checkinsFromSessions(Array.isArray(c.sessions) ? c.sessions : []),
    xp:
      typeof c.xp === 'number' && c.xp >= 0
        ? Math.floor(c.xp)
        : startingXp(typeof c.stars === 'number' ? c.stars : 0, Array.isArray(c.sessions) ? c.sessions.length : 0),
  }
}

export function normalizeData(raw: unknown): AppData | null {
  if (!raw || typeof raw !== 'object') return null
  const d = raw as Partial<AppData>
  if (d.version !== 1 || !Array.isArray(d.children)) return null
  const children = d.children.map(normalizeChild).filter((c): c is ChildProfile => c !== null)
  const activeChildId = children.some((c) => c.id === d.activeChildId) ? d.activeChildId! : (children[0]?.id ?? null)
  return { version: 1, activeChildId, children }
}

/** 打开 app 的时候主页先到英文（英文为主；数学切过去就有） */
export function startOnEnglish(data: AppData): AppData {
  return { ...data, children: data.children.map((c) => ({ ...c, settings: { ...c.settings, subject: 'english' } })) }
}

export async function loadData(): Promise<AppData> {
  try {
    const { value } = await Preferences.get({ key: KEY })
    const data = value ? normalizeData(JSON.parse(value)) : null
    if (data) return startOnEnglish(data)
  } catch {
    // 资料坏了就从头开始（家长可以用备份还原）
  }
  return emptyData()
}

export async function saveData(data: AppData): Promise<void> {
  try {
    await Preferences.set({ key: KEY, value: JSON.stringify(data) })
  } catch {
    // ignore
  }
}

export function makeBackup(data: AppData): string {
  return JSON.stringify({ app: BACKUP_TAG, exportedAt: new Date().toISOString(), data })
}

/** 还原备份；格式不对会丢出错误 */
export function parseBackup(text: string): AppData {
  const parsed = JSON.parse(text.trim()) as { app?: string; data?: unknown }
  if (parsed.app !== BACKUP_TAG) throw new Error('不是这个 app 的备份')
  const data = normalizeData(parsed.data)
  if (!data) throw new Error('备份资料不完整')
  return data
}
