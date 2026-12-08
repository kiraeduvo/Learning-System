// 动画课：小老师（主角）一步一步讲，旁边的「白板」上东西会跳出来、滚、转（时钟的针会转）。
// 讲完做 4 题（用那个游戏的题目）。每一句三种语言（中文、马来文、英文），用孩子设定的语言念。
//
// 白板上的东西用 id 认：下一步还有同一个 id 的话会留着，位置、时钟的针会慢慢移过去（看起来在动）。

import type { ColorName, Difficulty, Lang, SkillId, SolidKind } from './types'

export type Anim = 'pop' | 'bounce' | 'roll' | 'wiggle' | 'glow' | 'spin'

interface VisualBase {
  id: string
  /** 白板上的中心位置（0–1） */
  x: number
  y: number
  /** 大小（白板宽度的几分之几） */
  size: number
  anim?: Anim
  /** 晚一点出来（秒） */
  delay?: number
}

export type Visual = VisualBase &
  (
    | { kind: 'solid'; solid: SolidKind; color: ColorName }
    | { kind: 'emoji'; emoji: string }
    | { kind: 'clock'; hour: number; minute: number }
    | { kind: 'note'; value: number }
    | { kind: 'text'; text: string }
  )

export type Pose = 'talk' | 'cheer' | 'think'

export interface LessonStep {
  say: Record<Lang, string>
  show: Visual[]
  pose?: Pose
}

export interface Lesson {
  id: string
  skill: SkillId
  emoji: string
  title: Record<Lang, string>
  steps: LessonStep[]
  /** 讲完做的题（这个游戏、这个难度） */
  quiz: Difficulty[]
}

const L = (zh: string, ms: string, en: string): Record<Lang, string> => ({ zh, ms, en })

/** 讲完一堂课多给的金币 */
export const LESSON_BONUS = 5

// ---------- 立体形状 ----------

const SOLID_ROW: Visual[] = [
  { id: 'sphere', kind: 'solid', solid: 'sphere', color: 'red', x: 0.12, y: 0.5, size: 0.18 },
  { id: 'cube', kind: 'solid', solid: 'cube', color: 'blue', x: 0.31, y: 0.5, size: 0.18 },
  { id: 'cylinder', kind: 'solid', solid: 'cylinder', color: 'green', x: 0.5, y: 0.5, size: 0.18 },
  { id: 'cone', kind: 'solid', solid: 'cone', color: 'yellow', x: 0.69, y: 0.5, size: 0.18 },
  { id: 'cuboid', kind: 'solid', solid: 'cuboid', color: 'purple', x: 0.88, y: 0.5, size: 0.18 },
]

const solidsLesson: Lesson = {
  id: 'solids',
  skill: 'solids',
  emoji: '🧊',
  title: L('立体形状', 'Bentuk 3D', '3D shapes'),
  quiz: [1, 1, 2, 3],
  steps: [
    {
      say: L('今天我们来认识立体形状！', 'Hari ini kita belajar bentuk 3D!', "Today let's learn about 3D shapes!"),
      show: SOLID_ROW.map((v, i) => ({ ...v, anim: 'pop', delay: i * 0.15 })),
      pose: 'cheer',
    },
    {
      say: L(
        '这是球体。圆圆的，会滚来滚去。',
        'Ini sfera. Bulat dan boleh bergolek.',
        'This is a sphere. It is round, and it can roll.',
      ),
      show: [{ id: 'sphere', kind: 'solid', solid: 'sphere', color: 'red', x: 0.3, y: 0.42, size: 0.4, anim: 'roll' }],
    },
    {
      say: L('球、橙，都是球体。', 'Bola dan oren ialah sfera.', 'A ball and an orange are spheres.'),
      show: [
        { id: 'sphere', kind: 'solid', solid: 'sphere', color: 'red', x: 0.3, y: 0.42, size: 0.4 },
        { id: 'ball', kind: 'emoji', emoji: '⚽', x: 0.72, y: 0.3, size: 0.22, anim: 'bounce' },
        { id: 'orange', kind: 'emoji', emoji: '🍊', x: 0.72, y: 0.7, size: 0.22, anim: 'bounce', delay: 0.3 },
      ],
    },
    {
      say: L(
        '这是正方体。它有六个一样的正方形的面。',
        'Ini kubus. Ia ada enam muka segi empat sama.',
        'This is a cube. It has six square faces, all the same.',
      ),
      show: [
        { id: 'cube', kind: 'solid', solid: 'cube', color: 'blue', x: 0.3, y: 0.45, size: 0.4, anim: 'wiggle' },
        { id: 'dice', kind: 'emoji', emoji: '🎲', x: 0.72, y: 0.45, size: 0.26, anim: 'bounce', delay: 0.4 },
      ],
    },
    {
      say: L(
        '这是圆柱体。上面和下面都是圆形，像罐头。',
        'Ini silinder. Atas dan bawahnya bulat, macam tin.',
        'This is a cylinder. The top and the bottom are circles, like a can.',
      ),
      show: [
        { id: 'cylinder', kind: 'solid', solid: 'cylinder', color: 'green', x: 0.3, y: 0.45, size: 0.4, anim: 'pop' },
        { id: 'can', kind: 'emoji', emoji: '🥫', x: 0.72, y: 0.45, size: 0.26, anim: 'bounce', delay: 0.4 },
      ],
    },
    {
      say: L(
        '这是圆锥体。下面是圆的，上面尖尖的，像雪糕筒。',
        'Ini kon. Bawahnya bulat dan atasnya tajam, macam kon aiskrim.',
        'This is a cone. It is round at the bottom and pointy at the top, like an ice cream cone.',
      ),
      show: [
        { id: 'cone', kind: 'solid', solid: 'cone', color: 'yellow', x: 0.3, y: 0.45, size: 0.4, anim: 'pop' },
        { id: 'icecream', kind: 'emoji', emoji: '🍦', x: 0.72, y: 0.45, size: 0.26, anim: 'bounce', delay: 0.4 },
      ],
    },
    {
      say: L(
        '这是长方体，长长的，像一个盒子。',
        'Ini kuboid. Ia panjang, macam kotak.',
        'This is a cuboid. It is long, like a box.',
      ),
      show: [
        { id: 'cuboid', kind: 'solid', solid: 'cuboid', color: 'purple', x: 0.3, y: 0.45, size: 0.42, anim: 'pop' },
        { id: 'box', kind: 'emoji', emoji: '📦', x: 0.74, y: 0.45, size: 0.26, anim: 'bounce', delay: 0.4 },
      ],
    },
    {
      say: L(
        '球体、正方体、圆柱体、圆锥体、长方体。我们来玩一玩！',
        'Sfera, kubus, silinder, kon, kuboid. Jom main!',
        "Sphere, cube, cylinder, cone, cuboid. Let's play!",
      ),
      show: SOLID_ROW.map((v, i) => ({ ...v, anim: 'glow', delay: i * 0.6 })),
      pose: 'cheer',
    },
  ],
}

// ---------- 看时钟 ----------

const clock = (hour: number, minute: number, extra: Partial<VisualBase> = {}): Visual => ({
  id: 'clock',
  kind: 'clock',
  hour,
  minute,
  x: 0.5,
  y: 0.48,
  size: 0.6,
  ...extra,
})

const clockLesson: Lesson = {
  id: 'clock',
  skill: 'clock',
  emoji: '⏰',
  title: L('看时钟', 'Membaca jam', 'Telling the time'),
  quiz: [1, 1, 3, 3],
  steps: [
    {
      say: L('这是时钟。它告诉我们现在几点。', 'Ini jam. Ia beritahu kita pukul berapa.', 'This is a clock. It tells us the time.'),
      show: [clock(12, 0, { anim: 'pop' })],
      pose: 'cheer',
    },
    {
      say: L(
        '时钟有两根针。红色的短针，告诉我们几点。',
        'Jam ada dua jarum. Jarum pendek merah beritahu kita pukul berapa.',
        'A clock has two hands. The short red hand tells us the hour.',
      ),
      show: [clock(3, 0)],
    },
    {
      say: L(
        '蓝色的长针指着十二，就是整点。',
        'Bila jarum panjang biru tunjuk dua belas, itu tepat pukul.',
        "When the long blue hand points to twelve, it is o'clock.",
      ),
      show: [clock(3, 0, { anim: 'glow' })],
    },
    {
      say: L(
        '短针指着三，长针指着十二，是三点！',
        'Jarum pendek tunjuk tiga, jarum panjang tunjuk dua belas. Pukul tiga!',
        "The short hand points to three, the long hand points to twelve. It is three o'clock!",
      ),
      show: [clock(3, 0), { id: 'label', kind: 'text', text: '3:00', x: 0.5, y: 0.92, size: 0.12, anim: 'pop' }],
    },
    {
      say: L(
        '长针走一整圈，短针走到四。现在是四点！',
        'Jarum panjang pusing satu kali, jarum pendek ke empat. Sekarang pukul empat!',
        "The long hand goes all the way round, and the short hand moves to four. Now it is four o'clock!",
      ),
      show: [clock(4, 0), { id: 'label', kind: 'text', text: '4:00', x: 0.5, y: 0.92, size: 0.12, anim: 'pop', delay: 1 }],
    },
    {
      say: L(
        '长针走半圈，指着六，就是半点。现在是四点半！',
        'Jarum panjang pusing separuh, tunjuk enam. Itu setengah. Sekarang pukul empat setengah!',
        'The long hand goes half way round and points to six. Now it is half past four!',
      ),
      show: [clock(4, 30), { id: 'label', kind: 'text', text: '4:30', x: 0.5, y: 0.92, size: 0.12, anim: 'pop', delay: 1 }],
    },
    {
      say: L('七点，起床啦！', 'Pukul tujuh, bangun tidur!', "Seven o'clock. Time to wake up!"),
      show: [
        clock(7, 0, { x: 0.34, size: 0.5 }),
        { id: 'sun', kind: 'emoji', emoji: '☀️', x: 0.8, y: 0.45, size: 0.26, anim: 'spin' },
      ],
    },
    {
      say: L('十二点，吃午饭！', 'Pukul dua belas, makan tengah hari!', "Twelve o'clock. Time for lunch!"),
      show: [
        clock(12, 0, { x: 0.34, size: 0.5 }),
        { id: 'lunch', kind: 'emoji', emoji: '🍚', x: 0.8, y: 0.45, size: 0.26, anim: 'bounce' },
      ],
    },
    {
      say: L('八点，睡觉了。晚安！', 'Pukul lapan, masa tidur. Selamat malam!', "Eight o'clock. Time for bed. Good night!"),
      show: [
        clock(8, 0, { x: 0.34, size: 0.5 }),
        { id: 'moon', kind: 'emoji', emoji: '🌙', x: 0.8, y: 0.45, size: 0.26, anim: 'wiggle' },
      ],
    },
    {
      say: L('我们来玩一玩！', 'Jom main!', "Let's play!"),
      show: [clock(9, 0, { anim: 'glow' })],
      pose: 'cheer',
    },
  ],
}

// ---------- 认识钱 ----------

const note = (id: string, value: number, x: number, y: number, extra: Partial<VisualBase> = {}): Visual => ({
  id,
  kind: 'note',
  value,
  x,
  y,
  size: 0.42,
  ...extra,
})

const moneyLesson: Lesson = {
  id: 'money',
  skill: 'money',
  emoji: '💵',
  title: L('认识钱', 'Mengenal wang', 'Learning about money'),
  quiz: [1, 1, 2, 3],
  steps: [
    {
      say: L(
        '这是马来西亚的钱，叫做令吉。',
        'Ini wang Malaysia. Namanya ringgit.',
        'This is Malaysian money. It is called ringgit.',
      ),
      show: [
        note('n1', 1, 0.3, 0.3, { anim: 'pop' }),
        note('n5', 5, 0.7, 0.3, { anim: 'pop', delay: 0.2 }),
        note('n10', 10, 0.5, 0.72, { anim: 'pop', delay: 0.4 }),
      ],
      pose: 'cheer',
    },
    {
      say: L('这是一令吉，蓝色的。', 'Ini satu ringgit. Warnanya biru.', 'This is one ringgit. It is blue.'),
      show: [note('n1', 1, 0.5, 0.45, { size: 0.7, anim: 'wiggle' })],
    },
    {
      say: L('这是五令吉，绿色的。', 'Ini lima ringgit. Warnanya hijau.', 'This is five ringgit. It is green.'),
      show: [note('n5', 5, 0.5, 0.45, { size: 0.7, anim: 'wiggle' })],
    },
    {
      say: L('这是十令吉，红色的。', 'Ini sepuluh ringgit. Warnanya merah.', 'This is ten ringgit. It is red.'),
      show: [note('n10', 10, 0.5, 0.45, { size: 0.7, anim: 'wiggle' })],
    },
    {
      say: L(
        '一张五令吉，跟五张一令吉一样多！',
        'Satu lima ringgit sama dengan lima satu ringgit!',
        'One five ringgit note is the same as five one ringgit notes!',
      ),
      show: [
        note('n5', 5, 0.21, 0.5, { size: 0.34 }),
        { id: 'eq', kind: 'text', text: '=', x: 0.45, y: 0.5, size: 0.18, anim: 'pop', delay: 0.5 },
        ...[0, 1, 2, 3, 4].map((i) =>
          note(`one${i}`, 1, 0.66 + (i % 2) * 0.22, 0.22 + Math.floor(i / 2) * 0.28, { size: 0.2, anim: 'pop', delay: 0.8 + i * 0.3 }),
        ),
      ],
    },
    {
      say: L(
        '一个苹果两令吉。我们给两张一令吉。',
        'Sebiji epal dua ringgit. Kita beri dua keping satu ringgit.',
        'An apple is two ringgit. We pay with two one ringgit notes.',
      ),
      show: [
        { id: 'apple', kind: 'emoji', emoji: '🍎', x: 0.25, y: 0.4, size: 0.28, anim: 'bounce' },
        { id: 'price', kind: 'text', text: 'RM2', x: 0.25, y: 0.75, size: 0.12, anim: 'pop', delay: 0.3 },
        note('one0', 1, 0.7, 0.32, { size: 0.36, anim: 'pop', delay: 1 }),
        note('one1', 1, 0.7, 0.66, { size: 0.36, anim: 'pop', delay: 1.4 }),
      ],
    },
    {
      say: L('我们来玩一玩！', 'Jom main!', "Let's play!"),
      show: [
        note('n1', 1, 0.3, 0.3, { anim: 'glow' }),
        note('n5', 5, 0.7, 0.3, { anim: 'glow', delay: 0.3 }),
        note('n10', 10, 0.5, 0.72, { anim: 'glow', delay: 0.6 }),
      ],
      pose: 'cheer',
    },
  ],
}

export const LESSONS: Lesson[] = [solidsLesson, clockLesson, moneyLesson]
export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]))
