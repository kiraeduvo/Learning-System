import { englishLetterQuestion } from './games/englishLetters'
import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { englishQuestion } from './games/english'
import { englishGrammarQuestion } from './games/englishGrammar'
import { englishTopicQuestion } from './games/englishTopics'
import { TOPIC_SKILLS } from './englishWords'
import { enTryAgain, PRAISE, promptText } from './i18n'
import { seededRng } from './rng'
import type { Difficulty, SpeakQuestion } from './types'
import { voiceKey, voicePhraseList, voiceSegments, voiceSlug } from './voicePhrases'

const DIR = fileURLToPath(new URL('../../public/voice/', import.meta.url))
const DIFFS: Difficulty[] = [1, 2, 3]

/** 一题里 app 会用英文说的每一句话 */
function utterances(q: SpeakQuestion): string[] {
  const question = promptText(q.prompt, 'en')
  // 点图的题只说题目、点对的句子（It's a dog!）、点错的时候那一张是什么；要开口说的才有示范、再试一次
  const out = q.mode === 'choose' ? [question, `${q.model}!`] : [question, `${q.model}!`, `${q.model}.`, enTryAgain(q.word)]
  for (const c of q.choices ?? []) out.push(`${c.that}. ${question}`)
  return out
}

describe('录好的英文句子', () => {
  it('拆成一句一句，语气（. ! ?）分开', () => {
    expect(voiceSegments("It's a cat. Can you say cat?")).toEqual(["It's a cat.", 'Can you say cat?'])
    expect(voiceSegments('Listen: cat. Your turn!')).toEqual(['Listen: cat.', 'Your turn!'])
    expect(voiceKey('It’s a cat!')).toBe("it's a cat!")
    expect(voiceKey("It's a cat")).toBe(voiceKey("It's a cat."))
    expect(voiceKey("It's a cat.")).not.toBe(voiceKey("It's a cat!"))
    expect(voiceSlug(voiceKey('Where is the dog?'))).toBe('where-is-the-dog_q')
    expect(voiceSlug(voiceKey("It's an ice cream!"))).toBe('its-an-ice-cream_x')
  })

  it('游戏会说的每一句都有录音', () => {
    const have = new Set(voicePhraseList().map(voiceKey))
    const missing = new Set<string>()
    const check = (q: SpeakQuestion) => {
      for (const u of utterances(q)) for (const seg of voiceSegments(u)) if (!have.has(voiceKey(seg))) missing.add(seg)
    }
    for (const d of DIFFS) {
      for (const speak of [true, false]) {
        for (const skill of ['engWords', 'engColors', 'engNumbers'] as const) {
          const rng = seededRng(d * 7 + skill.length)
          for (let i = 0; i < 400; i++) check(englishQuestion(skill, d, rng, speak))
        }
        for (const skill of TOPIC_SKILLS) {
          const rng = seededRng(d * 13 + skill.length)
          for (let i = 0; i < 300; i++) check(englishTopicQuestion(skill, d, rng, speak))
        }
      }
      for (const skill of ['engArticles', 'engPronouns'] as const) {
        const rng = seededRng(d * 17 + skill.length)
        for (let i = 0; i < 400; i++) check(englishGrammarQuestion(skill, d, rng))
      }
      for (const skill of ['engLetters', 'engPhonics'] as const) {
        const rng = seededRng(d * 19 + skill.length)
        for (let i = 0; i < 400; i++) check(englishLetterQuestion(skill, d, rng))
      }
    }
    for (const p of PRAISE.en) if (!have.has(voiceKey(p))) missing.add(p)
    expect([...missing]).toEqual([])
  })

  it('每一句都有录音档，档名不重复，也没有多余的旧档', () => {
    const files = voicePhraseList().map((p) => `${voiceSlug(voiceKey(p))}.ogg`)
    expect(new Set(files).size).toBe(files.length)
    expect(files.filter((f) => !existsSync(`${DIR}${f}`))).toEqual([])
    const extra = readdirSync(DIR).filter((f) => f.endsWith('.ogg') && !files.includes(f))
    expect(extra).toEqual([])
  })
})
