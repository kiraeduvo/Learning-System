// 认识钱（马币）、看时钟。都用选择题（ChoiceEngine）。
//
// 钱 money：哪一个是 5 令吉？
//   难度 1：RM1 / RM5 / RM10 三张钞票选一张
//   难度 2：RM1 / RM5 / RM10 / RM20 / RM50 四张选一张
//   难度 3：数钱：哪一个是 7 令吉？（RM5 + RM1 + RM1），四叠钱选一叠（2–10 令吉）
// 时钟 clock：哪一个钟是 3 点？
//   难度 1：整点，三个钟；难度 2：整点，四个钟；难度 3：整点和半点，四个钟（同一个小时的整点、半点会一起出）

import { pick, sample, shuffle, type Rng } from '../rng'
import type { ChoiceOption, ChoiceQuestion, Difficulty } from '../types'

export const NOTES = [1, 5, 10, 20, 50] as const
export type Note = (typeof NOTES)[number]

/** 用 RM5 和 RM1 凑出来（小孩子比较好数） */
export function notesFor(amount: number): Note[] {
  const fives = Math.floor(amount / 5)
  return [...Array<Note>(fives).fill(5), ...Array<Note>(amount - fives * 5).fill(1)]
}

export function moneyQuestion(d: Difficulty, rng: Rng): ChoiceQuestion {
  let amounts: number[]
  let options: ChoiceOption[]
  if (d === 3) {
    const target = 2 + Math.floor(rng() * 9)
    const others = sample(
      rng,
      Array.from({ length: 10 }, (_, i) => i + 1).filter((n) => n !== target && Math.abs(n - target) <= 4),
      3,
    )
    amounts = shuffle(rng, [target, ...others])
    options = amounts.map((n) => ({ type: 'money', notes: notesFor(n) }))
    return {
      engine: 'choice',
      skill: 'money',
      difficulty: d,
      signature: `money:${target}`,
      prompt: { key: 'findMoney', amount: target },
      options,
      answerIndex: amounts.indexOf(target),
    }
  }
  const pool: number[] = d === 1 ? [1, 5, 10] : [...NOTES]
  amounts = shuffle(rng, d === 1 ? pool : sample(rng, pool, 4))
  const target = pick(rng, amounts)
  options = amounts.map((n) => ({ type: 'money', notes: [n as Note] }))
  return {
    engine: 'choice',
    skill: 'money',
    difficulty: d,
    signature: `money:${target}:${amounts.join(',')}`,
    prompt: { key: 'findMoney', amount: target },
    options,
    answerIndex: amounts.indexOf(target),
  }
}

interface Time {
  hour: number
  minute: 0 | 30
}

const same = (a: Time, b: Time) => a.hour === b.hour && a.minute === b.minute

export function clockQuestion(d: Difficulty, rng: Rng): ChoiceQuestion {
  const n = d === 1 ? 3 : 4
  const hours = Array.from({ length: 12 }, (_, i) => i + 1)
  let times: Time[]
  let target: Time
  if (d === 3) {
    const hour = pick(rng, hours)
    // 同一个小时的整点、半点一定一起出（要看长针）
    const pair: Time[] = [
      { hour, minute: 0 },
      { hour, minute: 30 },
    ]
    const others = sample(
      rng,
      hours.filter((h) => h !== hour),
      2,
    ).map((h): Time => ({ hour: h, minute: rng() < 0.5 ? 0 : 30 }))
    times = shuffle(rng, [...pair, ...others])
    target = pick(rng, pair)
  } else {
    // 时针要分得开：每两个钟至少差 2 个小时
    let picked: number[] = []
    for (let tries = 0; tries < 50; tries++) {
      picked = sample(rng, hours, n)
      const ok = picked.every((a, i) =>
        picked.every((b, j) => i === j || Math.min(Math.abs(a - b), 12 - Math.abs(a - b)) >= 2),
      )
      if (ok) break
    }
    times = picked.map((hour) => ({ hour, minute: 0 }))
    target = pick(rng, times)
  }
  return {
    engine: 'choice',
    skill: 'clock',
    difficulty: d,
    signature: `clock:${target.hour}:${target.minute}`,
    prompt: { key: 'findClock', hour: target.hour, minute: target.minute },
    options: times.map((t) => ({ type: 'clock', hour: t.hour, minute: t.minute })),
    answerIndex: times.findIndex((t) => same(t, target)),
  }
}
