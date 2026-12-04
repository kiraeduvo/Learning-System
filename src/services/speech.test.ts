import { describe, expect, it, vi } from 'vitest'

// 测试在 node 里跑：没有 window
;(globalThis as unknown as { window: typeof globalThis }).window = globalThis

const tts = {
  speak: vi.fn(async (_options: Record<string, unknown>) => {}),
  stop: vi.fn(async () => {}),
  isLanguageSupported: vi.fn(async () => ({ supported: true })),
  getSupportedVoices: vi.fn(async () => ({
    voices: [
      { voiceURI: 'en-us-x-net-network', name: 'en-us-x-net-network', lang: 'en-US', localService: false, default: false },
      { voiceURI: 'en-us-x-tpf-local', name: 'en-us-x-tpf-local', lang: 'en-US', localService: true, default: false },
      { voiceURI: 'zh-cn-x-ssa-local', name: 'zh-cn-x-ssa-local', lang: 'zh-CN', localService: true, default: false },
    ],
  })),
}
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => false } }))
vi.mock('@capacitor-community/text-to-speech', () => ({ TextToSpeech: tts, QueueStrategy: { Flush: 0, Add: 1 } }))
vi.mock('./music', () => ({ music: { duck: vi.fn() } }))

const { clipsFor, configureVoice, englishVoices, onSpeak, speak, stopSpeaking, whenQuiet } = await import('./speech')

describe('录好的语音', () => {
  it('整句话每一句都有录音才用', () => {
    expect(clipsFor("It's a cat. Can you say cat?")).toEqual([
      { slug: 'its-a-cat', text: "It's a cat." },
      { slug: 'can-you-say-cat_q', text: 'Can you say cat?' },
    ])
    expect(clipsFor('Great job!')).toEqual([{ slug: 'great-job_x', text: 'Great job!' }])
    // 有一句没有录音：整句话都用手机的语音（不要一句话两个声音）
    expect(clipsFor("It's a cat. I like cats.")).toBeNull()
    expect(clipsFor('What is your name?')).toBeNull()
    expect(clipsFor('')).toBeNull()
  })
})

describe('说话', () => {
  it('whenQuiet 等小熊说完；stopSpeaking 以后马上好', async () => {
    let finish = () => {}
    const w = window as unknown as { __ttsMock?: (t: string) => Promise<void> }
    w.__ttsMock = () => new Promise<void>((r) => (finish = r))
    await whenQuiet(100)
    let quiet = false
    void speak("It's a cat.", 'en')
    const waiting = whenQuiet(5000).then(() => (quiet = true))
    await new Promise((r) => setTimeout(r, 20))
    expect(quiet).toBe(false)
    finish()
    await waiting
    expect(quiet).toBe(true)

    quiet = false
    void speak('Can you say cat?', 'en')
    const waiting2 = whenQuiet(5000).then(() => (quiet = true))
    stopSpeaking()
    finish()
    await waiting2
    expect(quiet).toBe(true)
    delete w.__ttsMock
  })

  it('开始说话会通知（听孩子说话的要先停）', async () => {
    const hook = vi.fn()
    onSpeak(hook)
    const w = window as unknown as { __ttsMock?: () => Promise<void> }
    w.__ttsMock = async () => {}
    await speak('Hello', 'en')
    expect(hook).toHaveBeenCalledTimes(1)
    delete w.__ttsMock
  })

  it('手机的语音：音调 1.0，家长选的英文语音用它的号码', async () => {
    configureVoice({ natural: false, enVoice: 'en-us-x-tpf-local' })
    await speak("It's a cat.", 'en', 0.9)
    expect(tts.speak).toHaveBeenLastCalledWith(expect.objectContaining({ text: "It's a cat.", pitch: 1, voice: 1 }))
    // 中文不用英文的语音
    await speak('你好', 'zh', 0.9)
    expect(tts.speak.mock.lastCall?.[0]).not.toHaveProperty('voice')
    configureVoice({ natural: true, enVoice: null })
  })

  it('家长区：手机的英文语音，不用上网的放前面', async () => {
    expect((await englishVoices()).map((v) => v.name)).toEqual(['en-us-x-tpf-local', 'en-us-x-net-network'])
  })
})
