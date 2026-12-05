import { describe, expect, it } from 'vitest'
import { praise, PRAISE } from './i18n'
import { balloonRounds, BALLOONS, BALLOON_ROUNDS, MEMORY_PAIRS, memoryDeck, RACE_STEPS, raceRounds } from './minigames'
import { seededRng } from './rng'
import { voiceKey, voicePhraseList, voiceSegments } from './voicePhrases'

const recorded = new Set(voicePhraseList().map(voiceKey))
const allRecorded = (text: string) => voiceSegments(text).every((s) => recorded.has(voiceKey(s)))

describe('小游戏', () => {
  it('翻牌配对：4 对，每一对两张，有图，念的都有录音', () => {
    const rng = seededRng(5)
    for (let i = 0; i < 200; i++) {
      const deck = memoryDeck(rng)
      expect(deck).toHaveLength(MEMORY_PAIRS * 2)
      const count: Record<string, number> = {}
      for (const c of deck) {
        count[c.word] = (count[c.word] ?? 0) + 1
        expect(c.emoji || c.art, c.word).toBeTruthy()
        expect(allRecorded(c.say), c.say).toBe(true)
      }
      expect(Object.values(count).every((n) => n === 2)).toBe(true)
      expect(new Set(deck.map((c) => c.key)).size).toBe(deck.length)
    }
    expect(allRecorded('Find two the same!')).toBe(true)
  })

  it('戳气球：8 题、4 个气球、只有一个对，颜色不一样，念的都有录音', () => {
    const rng = seededRng(8)
    for (let i = 0; i < 200; i++) {
      const rounds = balloonRounds(rng)
      expect(rounds).toHaveLength(BALLOON_ROUNDS)
      expect(new Set(rounds.map((r) => r.word)).size).toBe(rounds.length)
      expect(new Set(rounds.map((r) => r.kind)).size).toBe(3)
      for (const r of rounds) {
        expect(r.balloons).toHaveLength(BALLOONS)
        expect(r.balloons.filter((b) => b.word === r.word)).toHaveLength(1)
        expect(new Set(r.balloons.map((b) => b.word)).size).toBe(BALLOONS)
        expect(new Set(r.balloons.map((b) => b.color)).size).toBe(BALLOONS)
        expect(allRecorded(r.ask), r.ask).toBe(true)
        for (const b of r.balloons) expect(allRecorded(`${b.that} ${r.ask}`), b.that).toBe(true)
      }
    }
    for (const p of PRAISE.en) expect(allRecorded(p)).toBe(true)
    expect(praise('en')).toBeTruthy()
  })

  it('跟怪兽赛跑：题够多（答错不会用完）、三张图、一定有对的', () => {
    const rng = seededRng(13)
    for (let i = 0; i < 200; i++) {
      const rounds = raceRounds(rng)
      expect(rounds.length).toBeGreaterThan(RACE_STEPS)
      for (const r of rounds) {
        expect(r.balloons).toHaveLength(3)
        expect(r.balloons.filter((b) => b.word === r.word)).toHaveLength(1)
      }
    }
    expect(allRecorded('Ready, go!')).toBe(true)
  })
})
