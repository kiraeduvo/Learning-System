// 立体形状（Bentuk 3D）：找出球体 / 正方体 / 圆柱体 / 圆锥体 / 长方体
//
// 难度 1：球体、正方体、圆柱体，三个选一个（画出来的立体图）
// 难度 2：五种里四个选一个（正方体、长方体太像，难度 2 不放在一起）
// 难度 3：生活里的东西：哪一个是圆柱体？（罐头、球、骰子、雪糕筒、盒子）

import { pick, sample, shuffle, type Rng } from '../rng'
import type { ChoiceQuestion, Difficulty, SolidKind } from '../types'
import { ALL_COLORS } from './common'

export const SOLIDS: SolidKind[] = ['sphere', 'cube', 'cylinder', 'cone', 'cuboid']

/** 生活里的东西（Emoji 12.0 以前的） */
export const SOLID_THINGS: Record<SolidKind, string[]> = {
  sphere: ['⚽', '🏀', '🍊', '🌍'],
  cube: ['🎲', '🧊'],
  cylinder: ['🥫', '🔋', '🥁'],
  cone: ['🍦'],
  cuboid: ['📦', '🧱'],
}

export function solidsQuestion(d: Difficulty, rng: Rng): ChoiceQuestion {
  let kinds: SolidKind[]
  if (d === 1) kinds = ['sphere', 'cube', 'cylinder']
  else {
    kinds = sample(rng, SOLIDS, 4)
  }
  let target = pick(rng, kinds)
  if (d === 2 && kinds.includes('cube') && kinds.includes('cuboid')) {
    // 正方体、长方体太像：拿掉不是答案的那一个，换成另外一个
    const drop: SolidKind = target === 'cube' ? 'cuboid' : 'cube'
    const spare = SOLIDS.find((s) => !kinds.includes(s))!
    kinds = kinds.map((k) => (k === drop ? spare : k))
    if (!kinds.includes(target)) target = pick(rng, kinds)
  }
  kinds = shuffle(rng, kinds)
  const colors = sample(rng, ALL_COLORS, kinds.length)
  return {
    engine: 'choice',
    skill: 'solids',
    difficulty: d,
    signature: `solids:${d}:${target}:${kinds.join(',')}`,
    prompt: { key: 'findSolid', solid: target },
    options: kinds.map((solid, i) =>
      d === 3 ? { type: 'thing', emoji: pick(rng, SOLID_THINGS[solid]) } : { type: 'solid', solid, color: colors[i] },
    ),
    answerIndex: kinds.indexOf(target),
  }
}
