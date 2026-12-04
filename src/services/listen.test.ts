import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// 测试在 node 里跑：没有 window
;(globalThis as unknown as { window: typeof globalThis }).window = globalThis

type Handler = (e: unknown) => void
const handlers = new Map<string, Handler>()
let finishStart: ((r: { status: string; matches?: string[] }) => void) | null = null

const plugin = {
  start: vi.fn(
    () =>
      new Promise<{ status: string; matches?: string[] }>((resolve) => {
        finishStart = resolve
      }),
  ),
  stop: vi.fn(async () => {}),
  cancel: vi.fn(async () => {
    finishStart?.({ status: 'cancelled' })
  }),
  addListener: vi.fn(async (event: string, fn: Handler) => {
    handlers.set(event, fn)
    return { remove: async () => {} }
  }),
}

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true, isPluginAvailable: (name: string) => name === 'KidSpeech' },
  registerPlugin: () => plugin,
}))
vi.mock('@capacitor-community/speech-recognition', () => ({
  SpeechRecognition: {
    available: async () => ({ available: true }),
    checkPermissions: async () => ({ speechRecognition: 'granted' }),
    requestPermissions: async () => ({ speechRecognition: 'granted' }),
    start: vi.fn(),
    stop: vi.fn(async () => {}),
  },
}))
vi.mock('./speech', () => ({ whenQuiet: async () => {}, onSpeak: () => {} }))
vi.mock('./music', () => ({ music: { pauseForMic: vi.fn() } }))

const { levelFromDb, listen, stopListening } = await import('./listen')

const emit = (event: string, data: unknown = {}) => handlers.get(event)?.(data)
const started = () => vi.waitFor(() => expect(plugin.start).toHaveBeenCalled())

beforeEach(() => {
  plugin.start.mockClear()
  plugin.cancel.mockClear()
  finishStart = null
})
afterEach(() => {
  vi.useRealTimers()
  stopListening()
})

describe('听孩子说话（Android 的 KidSpeech 插件）', () => {
  it('一边听一边猜：猜到对的字马上结束，麦克风也关掉', async () => {
    const onReady = vi.fn()
    const p = listen({ isMatch: (m) => m.includes('cat'), onReady, hints: ['cat'] })
    await started()
    expect(plugin.start.mock.calls[0]).toEqual([expect.objectContaining({ language: 'en-US', hints: ['cat'] })])
    emit('ready')
    expect(onReady).toHaveBeenCalled()
    emit('partial', { matches: ['cap'] })
    emit('partial', { matches: ['cat'] })
    await expect(p).resolves.toEqual({ status: 'heard', matches: ['cat'] })
    expect(plugin.cancel).toHaveBeenCalled()
  })

  it('还没开始听之前的猜测不算（上一次留下来的）', async () => {
    const p = listen({ isMatch: () => true })
    await started()
    emit('partial', { matches: ['cat'] })
    finishStart?.({ status: 'silent' })
    await expect(p).resolves.toEqual({ status: 'silent' })
  })

  it('音量换成 0–1，开始听了才送出来', async () => {
    const levels: number[] = []
    const p = listen({ onLevel: (v) => levels.push(v) })
    await started()
    emit('level', { db: 10 })
    emit('ready')
    emit('level', { db: 4 })
    finishStart?.({ status: 'heard', matches: ['hello'] })
    await expect(p).resolves.toEqual({ status: 'heard', matches: ['hello'] })
    expect(levels).toEqual([0.5])
    expect(levelFromDb(-5)).toBe(0)
    expect(levelFromDb(20)).toBe(1)
    expect(levelFromDb(Number.NaN)).toBe(0)
  })

  it('插件的结果', async () => {
    const cases: [{ status: string; matches?: string[] }, unknown][] = [
      [{ status: 'heard', matches: ['dog'] }, { status: 'heard', matches: ['dog'] }],
      [{ status: 'heard', matches: [''] }, { status: 'silent' }],
      [{ status: 'silent' }, { status: 'silent' }],
      [{ status: 'network' }, { status: 'silent', reason: 'network' }],
      [{ status: 'error' }, { status: 'silent', reason: 'error' }],
      [{ status: 'denied' }, { status: 'denied' }],
      [{ status: 'unavailable' }, { status: 'unavailable' }],
    ]
    for (const [r, want] of cases) {
      plugin.start.mockClear()
      const p = listen('en-US')
      await started()
      finishStart?.(r)
      await expect(p).resolves.toEqual(want)
    }
  })

  it('stopListening：正在听的那一次回答 cancelled', async () => {
    const p = listen('en-US')
    await started()
    stopListening()
    await expect(p).resolves.toEqual({ status: 'cancelled' })
    expect(plugin.cancel).toHaveBeenCalled()
  })

  it('插件一直没有回答，JS 自己结束', async () => {
    vi.useFakeTimers()
    const p = listen({ maxMs: 1000 })
    await vi.waitFor(() => expect(plugin.start).toHaveBeenCalled())
    await vi.advanceTimersByTimeAsync(5500)
    await expect(p).resolves.toEqual({ status: 'silent', reason: 'error' })
  })
})

describe('测试用的假麦克风', () => {
  it('__speechMock 听到什么就是什么；丢出 denied 就是没有权限', async () => {
    const w = window as unknown as { __speechMock?: (lang: string) => Promise<string[]> }
    w.__speechMock = async () => ['a cat']
    const onReady = vi.fn()
    await expect(listen({ onReady })).resolves.toEqual({ status: 'heard', matches: ['a cat'] })
    expect(onReady).toHaveBeenCalled()
    w.__speechMock = async () => {
      throw new Error('denied')
    }
    await expect(listen('en-US')).resolves.toEqual({ status: 'denied' })
    w.__speechMock = async () => []
    await expect(listen('en-US')).resolves.toEqual({ status: 'silent' })
    delete w.__speechMock
  })
})
