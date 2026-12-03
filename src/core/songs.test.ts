import { describe, expect, it } from 'vitest'
import { midiToFreq, parseNotes, SONGS, totalBeats } from './songs'

describe('儿歌', () => {
  for (const song of SONGS) {
    it(`${song.name.zh}：旋律和伴奏一样长、音高合理`, () => {
      const melody = parseNotes(song.melody)
      const bass = parseNotes(song.bass)
      expect(melody.length).toBeGreaterThan(10)
      // 伴奏要跟旋律一样长，循环时才对得上
      expect(totalBeats(bass)).toBeCloseTo(totalBeats(melody), 5)
      for (const n of melody) if (n.midi !== null) expect(n.midi >= 55 && n.midi <= 84).toBe(true)
      for (const n of bass) if (n.midi !== null) expect(n.midi >= 36 && n.midi <= 60).toBe(true)
      expect(song.bpm >= 80 && song.bpm <= 140).toBe(true)
    })
  }

  it('音名转换', () => {
    expect(parseNotes('C4 A4:2 R:0.5 F#4 Bb3')).toEqual([
      { midi: 60, beats: 1 },
      { midi: 69, beats: 2 },
      { midi: null, beats: 0.5 },
      { midi: 66, beats: 1 },
      { midi: 58, beats: 1 },
    ])
    expect(midiToFreq(69)).toBeCloseTo(440)
    expect(() => parseNotes('H4')).toThrow()
  })

  it('歌的 id 不重复', () => {
    expect(new Set(SONGS.map((s) => s.id)).size).toBe(SONGS.length)
  })
})
