import { describe, expect, it, vi } from 'vitest'

vi.mock('@capacitor/preferences', () => ({
  Preferences: { get: async () => ({ value: null }), set: async () => {}, remove: async () => {} },
}))

const { DEFAULT_SETTINGS, makeBackup, newChild, normalizeData, parseBackup } = await import('./storage')

const withSettings = (settings: Record<string, unknown>) => {
  const c = newChild('Mia', 2022, 'bear', 'zh')
  return normalizeData({ version: 1, activeChildId: c.id, children: [{ ...c, settings: { ...c.settings, ...settings } }] })!
    .children[0].settings
}

describe('chat settings', () => {
  it('new children get the defaults', () => {
    const s = newChild('Mia', 2022, 'bear', 'zh').settings
    expect(s.chatModel).toBe('claude-opus-5-5')
    expect(s.chatMinutes).toBe(5)
    expect(s.chatDailyMinutes).toBe(15)
    expect(s.chatHelp).toBe(true)
  })

  it('old saves without chat settings get the defaults', () => {
    const s = withSettings({ chatModel: undefined, chatMinutes: undefined, chatDailyMinutes: undefined, chatHelp: undefined })
    expect(s.chatModel).toBe(DEFAULT_SETTINGS.chatModel)
    expect(s.chatMinutes).toBe(DEFAULT_SETTINGS.chatMinutes)
    expect(s.chatDailyMinutes).toBe(DEFAULT_SETTINGS.chatDailyMinutes)
    expect(s.chatHelp).toBe(true)
  })

  it('keeps good values and drops bad ones', () => {
    expect(withSettings({ chatModel: 'claude-haiku-5-5', chatMinutes: 8, chatDailyMinutes: 30, chatHelp: false })).toMatchObject({
      chatModel: 'claude-haiku-5-5',
      chatMinutes: 8,
      chatDailyMinutes: 30,
      chatHelp: false,
    })
    expect(withSettings({ chatModel: 'gpt-4', chatMinutes: 0, chatDailyMinutes: 999, chatHelp: 'yes' })).toMatchObject({
      chatModel: DEFAULT_SETTINGS.chatModel,
      chatMinutes: DEFAULT_SETTINGS.chatMinutes,
      chatDailyMinutes: DEFAULT_SETTINGS.chatDailyMinutes,
      chatHelp: DEFAULT_SETTINGS.chatHelp,
    })
  })

  it('go through a backup and restore', () => {
    const c = newChild('Mia', 2022, 'bear', 'zh')
    c.settings.chatModel = 'claude-sonnet-5-5'
    c.settings.chatMinutes = 10
    const back = parseBackup(makeBackup({ version: 1, activeChildId: c.id, children: [c] }))
    expect(back.children[0].settings).toMatchObject({ chatModel: 'claude-sonnet-5-5', chatMinutes: 10 })
  })
})

describe('voice settings', () => {
  it('new children use the recorded voice and the phone default voice', () => {
    expect(newChild('Mia', 2022, 'bear', 'zh').settings).toMatchObject({ naturalVoice: true, enVoice: null })
  })

  it('keeps good values and drops bad ones', () => {
    expect(withSettings({ naturalVoice: false, enVoice: 'en-us-x-tpf-local' })).toMatchObject({
      naturalVoice: false,
      enVoice: 'en-us-x-tpf-local',
    })
    expect(withSettings({ naturalVoice: 'yes', enVoice: 5 })).toMatchObject({ naturalVoice: true, enVoice: null })
    expect(withSettings({ naturalVoice: undefined, enVoice: '' })).toMatchObject({ naturalVoice: true, enVoice: null })
  })
})
