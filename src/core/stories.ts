// 2D 小故事：一页一页播，英文旁白（预先录好），角色说话的时候嘴巴会动，中间停下来问问题（点图回答）。
//
// 角色、背景的图（anime 风格，用 Gemini 生成，docs/story-art.md）放在 public/story/，
// 有的图写在 STORY_ART；还没有的就先用 emoji 代替（故事一样可以玩）。
// 旁白的每一句都要录音（voicePhraseList 会收进去）。

export type Who = 'lily' | 'tom' | 'pip'
export type Face = 'happy' | 'talk' | 'wow' | 'sad'
export type Backdrop = 'park' | 'beach' | 'bedroom'

export interface Actor {
  who: Who
  /** 0–1：站在左右哪里 */
  x: number
  face?: Face
}

export interface Prop {
  id: string
  emoji: string
  /** 0–1：左右、上下（中心点） */
  x: number
  y: number
  /** 占画面宽度的几分之几 */
  size?: number
  /** 答对了才出现 */
  reveal?: boolean
}

export interface Line {
  /** 谁说的（没有 = 旁白） */
  who?: Who
  text: string
  /** 说这句的时候的表情 */
  face?: Face
}

export interface Choice {
  /** 点画面里的东西（Prop id），或下面的卡片 */
  prop?: string
  emoji?: string
  label?: string
}

export interface Ask {
  /** 问题（英文） */
  q: string
  /** scene：点画面里的东西；cards：点下面的卡片 */
  mode: 'scene' | 'cards'
  choices: Choice[]
  answer: number
  /** 答对的时候说 */
  model: string
}

export interface StoryPage {
  bg: Backdrop
  actors: Actor[]
  props?: Prop[]
  lines: Line[]
  ask?: Ask
}

export interface Story {
  id: string
  titleEn: string
  titleZh: string
  cover: string
  pages: StoryPage[]
}

/** public/story/ 里已经有的图（名字，例如 lily-happy、bg-park） */
export const STORY_ART = new Set<string>([
  'bg-park',
  'bg-beach',
  'bg-bedroom',
  ...(['lily', 'tom'] as const).flatMap((w) => ['happy', 'talk', 'wow', 'sad'].map((f) => `${w}-${f}`)),
  'pip-happy',
  'pip-bark',
  'pip-sad',
])

export function artUrl(name: string): string | null {
  return STORY_ART.has(name) ? `${import.meta.env.BASE_URL}story/${name}.webp` : null
}

/** 这个角色这个表情的图名（小狗没有 talk / wow，用 bark） */
export function faceArt(who: Who, face: Face): string {
  if (who === 'pip') return `pip-${face === 'talk' || face === 'wow' ? 'bark' : face}`
  return `${who}-${face}`
}

export const ACTOR_EMOJI: Record<Who, string> = { lily: '👧', tom: '👦', pip: '🐶' }

const L = (x: number, face?: Face): Actor => ({ who: 'lily', x, face })
const T = (x: number, face?: Face): Actor => ({ who: 'tom', x, face })
const P = (x: number, face?: Face): Actor => ({ who: 'pip', x, face })

export const STORIES: Story[] = [
  {
    id: 'lost-ball',
    titleEn: "Pip's Lost Ball",
    titleZh: '小狗的球不见了',
    cover: '🐶',
    pages: [
      {
        bg: 'park',
        actors: [L(0.3), P(0.7)],
        lines: [
          { text: 'This is Lily.' },
          { who: 'lily', text: 'Hello! I am Lily.' },
          { text: 'This is Pip. Pip is a puppy.' },
          { who: 'pip', text: 'Woof woof!' },
        ],
      },
      {
        bg: 'park',
        actors: [L(0.25), P(0.6)],
        props: [{ id: 'ball', emoji: '🔴', x: 0.82, y: 0.82, size: 0.12 }],
        lines: [{ text: 'Pip has a ball.' }],
        ask: {
          q: 'What colour is the ball?',
          mode: 'cards',
          choices: [
            { emoji: '🔴', label: 'red' },
            { emoji: '🔵', label: 'blue' },
            { emoji: '🟡', label: 'yellow' },
          ],
          answer: 0,
          model: "It's red!",
        },
      },
      {
        bg: 'park',
        actors: [L(0.3, 'wow'), P(0.68, 'sad')],
        lines: [
          { text: 'Oh no! The ball is gone.' },
          { who: 'lily', text: 'Where is the ball?', face: 'wow' },
          { text: 'Pip is sad.' },
        ],
      },
      {
        bg: 'park',
        actors: [L(0.22), T(0.55), P(0.82, 'sad')],
        lines: [{ who: 'tom', text: 'Hi! I am Tom. I can help!' }],
      },
      {
        bg: 'park',
        actors: [L(0.12), T(0.88)],
        props: [
          { id: 'tree', emoji: '🌳', x: 0.3, y: 0.55, size: 0.3 },
          { id: 'box', emoji: '📦', x: 0.55, y: 0.8, size: 0.17 },
          { id: 'chair', emoji: '🪑', x: 0.75, y: 0.78, size: 0.15 },
          { id: 'ball', emoji: '🔴', x: 0.55, y: 0.6, size: 0.1, reveal: true },
        ],
        lines: [{ who: 'tom', text: 'The ball is in the box.' }],
        ask: {
          q: 'Where is the box? Tap the box!',
          mode: 'scene',
          choices: [{ prop: 'tree' }, { prop: 'box' }, { prop: 'chair' }],
          answer: 1,
          model: 'Yes! The ball is in the box!',
        },
      },
      {
        bg: 'park',
        actors: [L(0.2), P(0.5), T(0.8)],
        props: [{ id: 'ball', emoji: '🔴', x: 0.5, y: 0.45, size: 0.1 }],
        lines: [
          { who: 'pip', text: 'Woof woof!' },
          { text: 'Pip is happy!' },
          { who: 'lily', text: 'Thank you, Tom!' },
          { text: 'The end.' },
        ],
      },
    ],
  },
  {
    id: 'picnic',
    titleEn: 'Picnic Time',
    titleZh: '去野餐',
    cover: '🧺',
    pages: [
      {
        bg: 'park',
        actors: [L(0.3), T(0.7)],
        lines: [{ text: 'Today is a sunny day.' }, { who: 'tom', text: "Let's have a picnic!" }],
      },
      {
        bg: 'park',
        actors: [L(0.2), T(0.82)],
        props: [
          { id: 'a1', emoji: '🍎', x: 0.42, y: 0.78, size: 0.11 },
          { id: 'a2', emoji: '🍎', x: 0.54, y: 0.78, size: 0.11 },
          { id: 'a3', emoji: '🍎', x: 0.66, y: 0.78, size: 0.11 },
        ],
        lines: [{ who: 'lily', text: 'I have apples.' }],
        ask: {
          q: 'How many apples?',
          mode: 'cards',
          choices: [{ label: 'two' }, { label: 'three' }, { label: 'four' }],
          answer: 1,
          model: 'Three apples!',
        },
      },
      {
        bg: 'park',
        actors: [L(0.14), T(0.86)],
        props: [
          { id: 'banana', emoji: '🍌', x: 0.62, y: 0.78, size: 0.14 },
          { id: 'sandwich', emoji: '🥪', x: 0.38, y: 0.78, size: 0.14 },
          { id: 'apple', emoji: '🍎', x: 0.5, y: 0.6, size: 0.12 },
        ],
        lines: [{ who: 'tom', text: 'I have a banana and a sandwich.' }],
        ask: {
          q: 'Where is the banana? Tap the banana!',
          mode: 'scene',
          choices: [{ prop: 'sandwich' }, { prop: 'banana' }, { prop: 'apple' }],
          answer: 1,
          model: "It's a banana!",
        },
      },
      {
        bg: 'park',
        actors: [P(0.2, 'happy'), L(0.85)],
        props: [
          { id: 'small', emoji: '🍉', x: 0.42, y: 0.8, size: 0.09 },
          { id: 'big', emoji: '🍉', x: 0.62, y: 0.72, size: 0.24 },
        ],
        lines: [{ text: 'Look! Watermelons.' }],
        ask: {
          q: 'Which one is big? Tap it!',
          mode: 'scene',
          choices: [{ prop: 'small' }, { prop: 'big' }],
          answer: 1,
          model: 'This one is big!',
        },
      },
      {
        bg: 'park',
        actors: [L(0.2), P(0.5), T(0.8)],
        lines: [{ text: 'Yum yum! They eat together.' }, { who: 'pip', text: 'Woof woof!' }, { text: 'The end.' }],
      },
    ],
  },
  {
    id: 'beach',
    titleEn: 'At the Beach',
    titleZh: '去海边',
    cover: '🏖️',
    pages: [
      {
        bg: 'beach',
        actors: [L(0.3), T(0.7)],
        lines: [{ text: 'Lily and Tom are at the beach.' }, { who: 'lily', text: 'I love the sea!' }],
      },
      {
        bg: 'beach',
        actors: [L(0.25), T(0.75)],
        props: [{ id: 'sun', emoji: '☀️', x: 0.78, y: 0.16, size: 0.18 }],
        lines: [{ who: 'tom', text: 'Look at the sky!' }],
        ask: {
          q: 'What is in the sky?',
          mode: 'cards',
          choices: [
            { emoji: '🌙', label: 'moon' },
            { emoji: '☀️', label: 'sun' },
            { emoji: '⭐', label: 'star' },
          ],
          answer: 1,
          model: "It's the sun!",
        },
      },
      {
        bg: 'beach',
        actors: [L(0.12, 'wow'), T(0.88)],
        props: [
          { id: 'umbrella', emoji: '⛱️', x: 0.33, y: 0.66, size: 0.22 },
          { id: 'crab', emoji: '🦀', x: 0.6, y: 0.84, size: 0.13 },
          { id: 'shell', emoji: '🐚', x: 0.74, y: 0.8, size: 0.1 },
        ],
        lines: [{ who: 'lily', text: 'Something is moving!', face: 'wow' }],
        ask: {
          q: 'Where is the crab? Tap the crab!',
          mode: 'scene',
          choices: [{ prop: 'umbrella' }, { prop: 'crab' }, { prop: 'shell' }],
          answer: 1,
          model: 'Here is the crab!',
        },
      },
      {
        bg: 'beach',
        actors: [L(0.15), T(0.85)],
        props: [
          { id: 's1', emoji: '🐚', x: 0.38, y: 0.82, size: 0.09 },
          { id: 's2', emoji: '🐚', x: 0.5, y: 0.86, size: 0.09 },
          { id: 's3', emoji: '🐚', x: 0.62, y: 0.82, size: 0.09 },
          { id: 's4', emoji: '🐚', x: 0.5, y: 0.74, size: 0.09 },
        ],
        lines: [{ who: 'tom', text: 'I found shells.' }],
        ask: {
          q: 'How many shells?',
          mode: 'cards',
          choices: [{ label: 'three' }, { label: 'four' }, { label: 'five' }],
          answer: 1,
          model: 'Four shells!',
        },
      },
      {
        bg: 'bedroom',
        actors: [L(0.3), T(0.7)],
        lines: [
          { text: 'Now it is night.' },
          { who: 'lily', text: 'Good night, Tom!' },
          { who: 'tom', text: 'Good night, Lily!' },
          { text: 'The end.' },
        ],
      },
    ],
  },
]

export const STORY_BY_ID: Record<string, Story> = Object.fromEntries(STORIES.map((s) => [s.id, s]))

/** 故事里会念的每一句英文（录音用） */
export function storyPhrases(): string[] {
  return STORIES.flatMap((s) => [
    s.titleEn,
    ...s.pages.flatMap((p) => [...p.lines.map((l) => l.text), ...(p.ask ? [p.ask.q, p.ask.model] : [])]),
  ])
}
