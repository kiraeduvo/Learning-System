// 背景音乐：公版（public domain）的经典儿歌旋律，用音乐盒的声音在 app 里演奏（没有版权问题、不用上网）
//
// 写法：音名＋八度（C4 = 中央 C），冒号后面是拍数（没写是 1 拍），R 是休止符，| 只是方便看的小节线。

import type { Lang } from './types'

export interface Song {
  id: string
  name: Record<Lang, string>
  /** 每分钟几拍 */
  bpm: number
  melody: string
  /** 低音（伴奏） */
  bass: string
}

export const SONGS: Song[] = [
  {
    id: 'twinkle',
    name: { zh: '小星星', ms: 'Twinkle Twinkle Little Star', en: 'Twinkle Twinkle Little Star' },
    bpm: 104,
    melody:
      'C4 C4 G4 G4 | A4 A4 G4:2 | F4 F4 E4 E4 | D4 D4 C4:2 | G4 G4 F4 F4 | E4 E4 D4:2 | G4 G4 F4 F4 | E4 E4 D4:2 | C4 C4 G4 G4 | A4 A4 G4:2 | F4 F4 E4 E4 | D4 D4 C4:2',
    bass: 'C3:2 C3:2 | F3:2 C3:2 | F3:2 C3:2 | G2:2 C3:2 | C3:2 G2:2 | C3:2 G2:2 | C3:2 G2:2 | C3:2 G2:2 | C3:2 C3:2 | F3:2 C3:2 | F3:2 C3:2 | G2:2 C3:2',
  },
  {
    id: 'frere-jacques',
    name: { zh: '两只老虎', ms: 'Frère Jacques', en: 'Frère Jacques' },
    bpm: 112,
    melody:
      'C4 D4 E4 C4 | C4 D4 E4 C4 | E4 F4 G4:2 | E4 F4 G4:2 | G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 | G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 | C4 G3 C4:2 | C4 G3 C4:2',
    bass: 'C3:4 | C3:4 | C3:4 | C3:4 | C3:4 | C3:4 | C3:2 G2:2 | C3:4',
  },
  {
    id: 'old-macdonald',
    name: { zh: '王老先生有块地', ms: 'Old MacDonald', en: 'Old MacDonald Had a Farm' },
    bpm: 116,
    melody:
      'G4 G4 G4 D4 | E4 E4 D4:2 | B4 B4 A4 A4 | G4:3 D4 | G4 G4 G4 D4 | E4 E4 D4:2 | B4 B4 A4 A4 | G4:4',
    bass: 'G2:4 | C3:2 G2:2 | D3:2 D3:2 | G2:4 | G2:4 | C3:2 G2:2 | D3:2 D3:2 | G2:4',
  },
  {
    id: 'row-your-boat',
    name: { zh: '划船歌', ms: 'Row Row Row Your Boat', en: 'Row, Row, Row Your Boat' },
    bpm: 100,
    melody:
      'C4:1.5 C4:1.5 | C4 D4:0.5 E4:1.5 | E4 D4:0.5 E4 F4:0.5 | G4:3 | C5:0.5 C5:0.5 C5:0.5 G4:0.5 G4:0.5 G4:0.5 | E4:0.5 E4:0.5 E4:0.5 C4:0.5 C4:0.5 C4:0.5 | G4 F4:0.5 E4 D4:0.5 | C4:3',
    bass: 'C3:3 | C3:3 | C3:3 | C3:3 | C3:3 | C3:3 | G2:3 | C3:3',
  },
  {
    id: 'mary-lamb',
    name: { zh: '玛丽有只小羊羔', ms: 'Mary Had a Little Lamb', en: 'Mary Had a Little Lamb' },
    bpm: 112,
    melody: 'E4 D4 C4 D4 | E4 E4 E4:2 | D4 D4 D4:2 | E4 G4 G4:2 | E4 D4 C4 D4 | E4 E4 E4 E4 | D4 D4 E4 D4 | C4:4',
    bass: 'C3:4 | C3:4 | G2:4 | C3:4 | C3:4 | C3:4 | G2:4 | C3:4',
  },
  {
    id: 'london-bridge',
    name: { zh: '伦敦桥', ms: 'London Bridge', en: 'London Bridge Is Falling Down' },
    bpm: 112,
    melody: 'G4:1.5 A4:0.5 G4 F4 | E4 F4 G4:2 | D4 E4 F4:2 | E4 F4 G4:2 | G4:1.5 A4:0.5 G4 F4 | E4 F4 G4:2 | D4:2 G4:2 | E4 C4:3',
    bass: 'C3:4 | C3:4 | G2:4 | C3:4 | C3:4 | C3:4 | G2:4 | C3:4',
  },
  {
    id: 'ode-to-joy',
    name: { zh: '欢乐颂', ms: 'Ode to Joy', en: 'Ode to Joy' },
    bpm: 108,
    melody:
      'E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | E4:1.5 D4:0.5 D4:2 | E4 E4 F4 G4 | G4 F4 E4 D4 | C4 C4 D4 E4 | D4:1.5 C4:0.5 C4:2',
    bass: 'C3:2 G2:2 | C3:2 G2:2 | C3:2 F2:2 | C3:2 G2:2 | C3:2 G2:2 | C3:2 G2:2 | C3:2 F2:2 | G2:2 C3:2',
  },
]

export interface Note {
  /** MIDI 音高（60 = 中央 C）；休止符是 null */
  midi: number | null
  beats: number
}

const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** 把一行音符变成 [{ midi, beats }] */
export function parseNotes(line: string): Note[] {
  return line
    .split(/[\s|]+/)
    .filter(Boolean)
    .map((tok) => {
      const [name, len] = tok.split(':')
      const beats = len ? Number(len) : 1
      if (!(beats > 0)) throw new Error(`拍数不对：${tok}`)
      if (name === 'R') return { midi: null, beats }
      const m = /^([A-G])([#b]?)(\d)$/.exec(name)
      if (!m) throw new Error(`音名不对：${tok}`)
      const acc = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0
      return { midi: 12 * (Number(m[3]) + 1) + STEPS[m[1]] + acc, beats }
    })
}

export function totalBeats(notes: Note[]): number {
  return notes.reduce((a, n) => a + n.beats, 0)
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12)
}
