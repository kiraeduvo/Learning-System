// 儿歌：家长用 AI 生成的原创儿歌（歌词是我们自己写的，见 docs/music-prompts.md）

import type { Lang } from './types'
import type { SongId } from '../services/music'

export interface Song {
  id: SongId
  emoji: string
  title: Record<Lang, string>
  lyrics: string[]
}

export const SONGS: Song[] = [
  {
    id: 'song-abc',
    emoji: '🔤',
    title: { zh: '字母歌', ms: 'Lagu ABC', en: 'The ABC Song' },
    lyrics: [
      'A, B, C, D, E, F, G,',
      'Sing the letters, sing with me!',
      'H, I, J, K, L, M, N,',
      "Let's sing it again and again!",
      'O, P, Q, R, S, T, U,',
      'I can sing, and you can too!',
      'V, W, X, Y, Z,',
      'Now I know my A, B, C!',
    ],
  },
  {
    id: 'song-count',
    emoji: '🔢',
    title: { zh: '数数歌', ms: 'Lagu Mengira', en: 'The Counting Song' },
    lyrics: [
      'One, two, three, clap with me!',
      'Four, five, six, pick up sticks!',
      "Seven, eight, don't be late!",
      "Nine and ten, let's count again!",
      'One, two, three, four, five,',
      'Six, seven, eight, nine, ten!',
    ],
  },
  {
    id: 'song-colors',
    emoji: '🌈',
    title: { zh: '颜色歌', ms: 'Lagu Warna', en: 'The Colour Song' },
    lyrics: [
      'Red like an apple, yellow like the sun,',
      'Blue like the sea, colours are fun!',
      'Green like a leaf, orange like a ball,',
      'Purple and pink, I love them all!',
    ],
  },
]
