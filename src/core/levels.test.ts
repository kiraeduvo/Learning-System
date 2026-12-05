import { describe, expect, it } from 'vitest'
import { layoutMap } from '../screens/MapScreen'
import {
  AREAS,
  currentLevel,
  LEVEL_BY_ID,
  LEVELS,
  levelOpen,
  levelsFor,
  mapStars,
  nextLevel,
  starsFor,
  type LevelStars,
} from './levels'
import { SKILLS, skillSubject, SKILL_BY_ID } from './skills'

describe('闯关地图', () => {
  it('每个游戏都在地图上，三个难度各一关，科目对', () => {
    for (const s of SKILLS) {
      const ls = LEVELS.filter((l) => l.skill === s.id)
      expect(ls.map((l) => l.difficulty).sort(), s.id).toEqual([1, 2, 3])
      for (const l of ls) expect(l.subject).toBe(skillSubject(SKILL_BY_ID[l.skill]))
    }
    for (const a of AREAS) for (const s of a.skills) expect(skillSubject(SKILL_BY_ID[s]), s).toBe(a.subject)
    expect(Object.keys(LEVEL_BY_ID)).toHaveLength(LEVELS.length)
  })

  it('每张地图从第 1 关开始连着数，每一区最后一关是 👑', () => {
    for (const sub of ['english', 'math'] as const) {
      const list = levelsFor(sub)
      list.forEach((l, i) => expect(l.number).toBe(i + 1))
      for (const a of AREAS.filter((x) => x.subject === sub)) {
        const inArea = list.filter((l) => l.area === a.id)
        expect(inArea).toHaveLength(a.skills.length * 3)
        expect(inArea.filter((l) => l.crown)).toEqual([inArea[inArea.length - 1]])
        // 先每个游戏的难度 1，再 2、3
        expect(inArea.map((l) => l.difficulty)).toEqual(inArea.map((l) => l.difficulty).sort())
      }
    }
    expect(levelsFor('english')[0].skill).toBe('engAnimals')
  })

  it('星星：全对 3 颗、错 1 题 2 颗、其他 1 颗', () => {
    expect(starsFor(5, 5)).toBe(3)
    expect(starsFor(4, 5)).toBe(2)
    expect(starsFor(3, 5)).toBe(1)
    expect(starsFor(0, 5)).toBe(1)
  })

  it('过了前一关才开下一关；现在这一关是第一个还没过的', () => {
    const list = levelsFor('english')
    const stars: LevelStars = {}
    expect(levelOpen(list[0], stars)).toBe(true)
    expect(levelOpen(list[1], stars)).toBe(false)
    expect(currentLevel('english', stars)).toBe(list[0])
    stars[list[0].id] = 1
    expect(levelOpen(list[1], stars)).toBe(true)
    expect(levelOpen(list[2], stars)).toBe(false)
    expect(currentLevel('english', stars)).toBe(list[1])
    expect(nextLevel(list[0])).toBe(list[1])
    expect(nextLevel(list[list.length - 1])).toBeNull()
    for (const l of list) stars[l.id] = 3
    expect(currentLevel('english', stars)).toBe(list[list.length - 1])
    expect(mapStars('english', stars)).toEqual({ got: list.length * 3, max: list.length * 3 })
    // 数学的地图不受影响
    expect(currentLevel('math', stars)).toBe(levelsFor('math')[0])
  })

  it('地图排版：关卡不会超出地图、一关一关往下', () => {
    for (const width of [300, 360, 520]) {
      const { nodes, bands, height } = layoutMap(levelsFor('math'), width)
      for (let i = 0; i < nodes.length; i++) {
        expect(nodes[i].x - 38).toBeGreaterThanOrEqual(0)
        expect(nodes[i].x + 38).toBeLessThanOrEqual(width)
        if (i) expect(nodes[i].y).toBeGreaterThan(nodes[i - 1].y + 76)
      }
      expect(bands).toHaveLength(AREAS.filter((a) => a.subject === 'math').length)
      expect(height).toBeGreaterThan(nodes[nodes.length - 1].y)
    }
  })
})
