import { beforeEach, describe, expect, it, vi } from 'vitest'

// 手机的 Preferences 换成记忆体里的
const store = new Map<string, string>()
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: async ({ key }: { key: string }) => ({ value: store.get(key) ?? null }),
    set: async ({ key, value }: { key: string; value: string }) => {
      store.set(key, value)
    },
    remove: async ({ key }: { key: string }) => {
      store.delete(key)
    },
  },
}))

const {
  addUsedTime,
  clearChats,
  getApiKey,
  loadChats,
  looksLikeKey,
  maskKey,
  resetUsedTime,
  saveChat,
  setApiKey,
  usedToday,
} = await import('./chatStore')
const { addUsage, costUsd, NO_USAGE } = await import('./ai')

type Rec = Parameters<typeof saveChat>[0]
const rec = (id: string, startedAt = 1): Rec => ({
  id,
  childId: 'c1',
  childName: 'Mia',
  startedAt,
  durationSec: 60,
  topic: 'animals',
  model: 'claude-opus-5-5',
  lines: [{ who: 'buddy', text: 'Hi!' }],
  answers: 1,
  stars: 1,
  flagged: false,
  usage: NO_USAGE,
  costUsd: 0,
})

beforeEach(() => store.clear())

describe('API key', () => {
  it('is kept on its own (not in the app data), trimmed, and can be removed', async () => {
    await setApiKey('  sk-ant-api03-abcdefghijklmnopqrstuvwxyz  ')
    expect(await getApiKey()).toBe('sk-ant-api03-abcdefghijklmnopqrstuvwxyz')
    expect(store.get('ai-api-key')).toBe('sk-ant-api03-abcdefghijklmnopqrstuvwxyz')
    expect(store.has('learning-system-data-v1')).toBe(false)
    await setApiKey(null)
    expect(await getApiKey()).toBeNull()
    expect(store.has('ai-api-key')).toBe(false)
  })

  it('is masked for the parent area', () => {
    expect(maskKey('sk-ant-api03-abcdefghijklmnopqrstuvwxyz-WXYZ')).toBe('sk-ant-api…WXYZ')
    expect(maskKey('short')).toBe('•••••')
  })

  it('warns about keys that do not look right', () => {
    expect(looksLikeKey('sk-ant-api03-abcdefghijklmnopqrstuvwxyz')).toBe(true)
    expect(looksLikeKey('AIzaSyD-abcdefghijklmnop')).toBe(false)
    expect(looksLikeKey('sk-ant-short')).toBe(false)
  })
})

describe('chat log', () => {
  it('replaces the same chat, puts new ones first and keeps 30', async () => {
    await saveChat(rec('a'))
    await saveChat({ ...rec('a'), answers: 5 })
    expect(await loadChats()).toHaveLength(1)
    expect((await loadChats())[0].answers).toBe(5)
    for (let i = 0; i < 35; i++) await saveChat(rec(`r${i}`, i))
    const all = await loadChats()
    expect(all).toHaveLength(30)
    expect(all[0].id).toBe('r34')
    await clearChats()
    expect(await loadChats()).toEqual([])
  })

  it('survives broken data', async () => {
    store.set('chat-log-v1', '{oops')
    expect(await loadChats()).toEqual([])
    store.set('chat-log-v1', JSON.stringify([{ id: 'x' }, rec('ok')]))
    expect((await loadChats()).map((r) => r.id)).toEqual(['ok'])
  })
})

describe('daily time', () => {
  const day1 = new Date(2026, 11, 3, 10).getTime()
  const day2 = new Date(2026, 11, 4, 10).getTime()

  it('adds up today and starts again tomorrow', async () => {
    await addUsedTime('c1', 60, day1)
    await addUsedTime('c1', 30.4, day1)
    await addUsedTime('c2', 100, day1)
    expect(await usedToday('c1', day1)).toBe(90)
    expect(await usedToday('c2', day1)).toBe(100)
    expect(await usedToday('c1', day2)).toBe(0)
    await addUsedTime('c1', 20, day2)
    expect(await usedToday('c1', day2)).toBe(20)
    await resetUsedTime('c1')
    expect(await usedToday('c1', day2)).toBe(0)
    expect(await usedToday('c2', day1)).toBe(100)
  })
})

describe('cost', () => {
  it('counts cache writes at 1.25× and cache reads cheaply', () => {
    const u = addUsage(NO_USAGE, { input: 1_000_000, output: 0, cacheRead: 0, cacheWrite: 0 })
    expect(costUsd('claude-opus-5-5', u)).toBeCloseTo(4)
    expect(costUsd('claude-opus-5-5', { input: 0, output: 1_000_000, cacheRead: 1_000_000, cacheWrite: 1_000_000 })).toBeCloseTo(20 + 0.2 + 5)
    expect(costUsd('claude-haiku-5-5', { input: 1_000_000, output: 1_000_000, cacheRead: 0, cacheWrite: 0 })).toBeCloseTo(0.6)
    // 不认识的模型：用默认的价钱（不会是 0）
    expect(costUsd('unknown', u)).toBeCloseTo(4)
  })
})
