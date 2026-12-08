// 闯关地图：一关一关走。每一关 = 一个游戏的一个难度、5 题；过关得 1–3 颗星，开放下一关。
//
// 地图分成几个区（动物森林、水果农场……），每个区是 1–3 个游戏，每个游戏三关（难度 1、2、3），
// 区的最后一关是 👑 挑战关。英文、数学各一张地图（英文为主，打开先看到英文的）。
// 跟主页的游戏图块分开：图块还是可以自由玩；闯关自己记录过了哪些关。

import type { Difficulty, SkillId, Subject } from './types'

export interface AreaDef {
  id: string
  subject: Subject
  nameZh: string
  nameEn: string
  emoji: string
  /** 地图上这一区的底色 */
  color: string
  skills: SkillId[]
}

export interface LevelDef {
  /** 不会变的 id（存档用）：区 + 游戏 + 难度 */
  id: string
  subject: Subject
  area: string
  skill: SkillId
  difficulty: Difficulty
  /** 第几关（每张地图从 1 开始） */
  number: number
  /** 这一区的最后一关 */
  crown: boolean
}

/** 每一关几题 */
export const LEVEL_QUESTIONS = 5

export const AREAS: AreaDef[] = [
  // 英文
  { id: 'forest', subject: 'english', nameZh: '动物森林', nameEn: 'Animal Forest', emoji: '🌳', color: '#d9f2c7', skills: ['engAnimals'] },
  { id: 'farm', subject: 'english', nameZh: '水果农场', nameEn: 'Fruit Farm', emoji: '🍉', color: '#ffe3d6', skills: ['engFruits'] },
  {
    id: 'rainbow',
    subject: 'english',
    nameZh: '彩虹山',
    nameEn: 'Rainbow Hill',
    emoji: '🌈',
    color: '#e8ddff',
    skills: ['engWords', 'engColors', 'engNumbers'],
  },
  { id: 'abc', subject: 'english', nameZh: '字母谷', nameEn: 'ABC Valley', emoji: '🔤', color: '#fde2c4', skills: ['engLetters', 'engPhonics'] },
  { id: 'town', subject: 'english', nameZh: '美食小镇', nameEn: 'Food Town', emoji: '🍕', color: '#fff1c2', skills: ['engFood'] },
  { id: 'city', subject: 'english', nameZh: '交通城市', nameEn: 'Vehicle City', emoji: '🚗', color: '#d6ecff', skills: ['engVehicles'] },
  { id: 'body', subject: 'english', nameZh: '身体乐园', nameEn: 'My Body', emoji: '👃', color: '#ffe0ea', skills: ['engBody'] },
  { id: 'park', subject: 'english', nameZh: '运动公园', nameEn: 'Sports Park', emoji: '⚽', color: '#dcf5e8', skills: ['engSports'] },
  { id: 'home', subject: 'english', nameZh: '我的家', nameEn: 'My Home', emoji: '🏠', color: '#f3e6d3', skills: ['engThings'] },
  { id: 'nature', subject: 'english', nameZh: '大自然', nameEn: 'Nature', emoji: '🌋', color: '#d2f1f4', skills: ['engNature'] },
  {
    id: 'castle',
    subject: 'english',
    nameZh: '文法城堡',
    nameEn: 'Grammar Castle',
    emoji: '🏰',
    color: '#e3e1f7',
    skills: ['engArticles', 'engPronouns'],
  },
  // 数学
  {
    id: 'count',
    subject: 'math',
    nameZh: '数数村',
    nameEn: 'Counting Village',
    emoji: '🔢',
    color: '#fff1c2',
    skills: ['count5', 'numeral5'],
  },
  {
    id: 'compare',
    subject: 'math',
    nameZh: '比一比',
    nameEn: 'Compare',
    emoji: '⚖️',
    color: '#d9f2c7',
    skills: ['size', 'moreLess'],
  },
  {
    id: 'shapes',
    subject: 'math',
    nameZh: '形状王国',
    nameEn: 'Shape Kingdom',
    emoji: '🔺',
    color: '#d6ecff',
    skills: ['shapes', 'position'],
  },
  {
    id: 'solids',
    subject: 'math',
    nameZh: '立体城',
    nameEn: '3D Town',
    emoji: '🧊',
    color: '#e0e7ff',
    skills: ['solids'],
  },
  {
    id: 'sort',
    subject: 'math',
    nameZh: '分类和规律',
    nameEn: 'Sort & Pattern',
    emoji: '🧺',
    color: '#ffe0ea',
    skills: ['sortColor', 'sortShape', 'pattern'],
  },
  {
    id: 'order',
    subject: 'math',
    nameZh: '排队和配对',
    nameEn: 'Order & Match',
    emoji: '🧩',
    color: '#e8ddff',
    skills: ['orderSize', 'orderNumber', 'matchNumber'],
  },
  {
    id: 'ten',
    subject: 'math',
    nameZh: '数到 10',
    nameEn: 'Up to 10',
    emoji: '🔟',
    color: '#dcf5e8',
    skills: ['count10', 'numeral10', 'trace'],
  },
  {
    id: 'life',
    subject: 'math',
    nameZh: '钱和时间',
    nameEn: 'Money & Time',
    emoji: '⏰',
    color: '#fbe6c8',
    skills: ['money', 'clock'],
  },
  {
    id: 'plus',
    subject: 'math',
    nameZh: '加减法岛',
    nameEn: 'Plus & Minus Island',
    emoji: '🏝️',
    color: '#d2f1f4',
    skills: ['addition', 'subtraction'],
  },
  {
    id: 'plus20',
    subject: 'math',
    nameZh: '20 以内',
    nameEn: 'Up to 20',
    emoji: '🚀',
    color: '#ffe3d6',
    skills: ['addition20', 'subtraction20'],
  },
]

function buildLevels(): LevelDef[] {
  const out: LevelDef[] = []
  const counter: Record<Subject, number> = { english: 0, math: 0 }
  for (const area of AREAS) {
    // 同一区：先每个游戏的难度 1，再难度 2、3（不会一个游戏连着玩三关）
    const inArea: LevelDef[] = []
    for (const d of [1, 2, 3] as Difficulty[]) {
      for (const skill of area.skills) {
        inArea.push({
          id: `${area.id}:${skill}:${d}`,
          subject: area.subject,
          area: area.id,
          skill,
          difficulty: d,
          number: ++counter[area.subject],
          crown: false,
        })
      }
    }
    inArea[inArea.length - 1].crown = true
    out.push(...inArea)
  }
  return out
}

export const LEVELS: LevelDef[] = buildLevels()

export const LEVEL_BY_ID: Record<string, LevelDef> = Object.fromEntries(LEVELS.map((l) => [l.id, l]))

export const AREA_BY_ID: Record<string, AreaDef> = Object.fromEntries(AREAS.map((a) => [a.id, a]))

export function levelsFor(subject: Subject): LevelDef[] {
  return LEVELS.filter((l) => l.subject === subject)
}

/** 每一关最好的星星（0 = 还没过） */
export type LevelStars = Record<string, number>

/** 过关几颗星：第一次就对的题 5 题全对 3 颗、错 1 题 2 颗，其他 1 颗 */
export function starsFor(firstTry: number, questions: number): number {
  const miss = questions - firstTry
  return miss <= 0 ? 3 : miss === 1 ? 2 : 1
}

/** 开放了吗：第一关，或前一关过了 */
export function levelOpen(level: LevelDef, stars: LevelStars): boolean {
  const list = levelsFor(level.subject)
  const i = list.findIndex((l) => l.id === level.id)
  return i <= 0 || (stars[list[i - 1].id] ?? 0) > 0
}

/** 现在要玩的一关：第一个还没过的；全部过了就是最后一关 */
export function currentLevel(subject: Subject, stars: LevelStars): LevelDef {
  const list = levelsFor(subject)
  return list.find((l) => !(stars[l.id] > 0)) ?? list[list.length - 1]
}

/** 下一关（没有就是 null） */
export function nextLevel(level: LevelDef): LevelDef | null {
  const list = levelsFor(level.subject)
  const i = list.findIndex((l) => l.id === level.id)
  return list[i + 1] ?? null
}

/** 这张地图总共拿了几颗星、最多几颗 */
export function mapStars(subject: Subject, stars: LevelStars): { got: number; max: number } {
  const list = levelsFor(subject)
  return { got: list.reduce((s, l) => s + (stars[l.id] ?? 0), 0), max: list.length * 3 }
}
