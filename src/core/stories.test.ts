import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { faceArt, STORIES, type Face, type Who } from './stories'

describe('2D 小故事', () => {
  it('每个故事有问题；答案、画面里的东西都对得上', () => {
    expect(STORIES.length).toBeGreaterThanOrEqual(3)
    for (const s of STORIES) {
      const asks = s.pages.filter((p) => p.ask)
      expect(asks.length, s.id).toBeGreaterThanOrEqual(2)
      expect(s.pages.at(-1)!.lines.at(-1)!.text).toBe('The end.')
      for (const p of s.pages) {
        expect(p.lines.length).toBeGreaterThan(0)
        for (const a of p.actors) expect(a.x).toBeGreaterThan(0), expect(a.x).toBeLessThan(1)
        // 说话的角色要在画面里
        for (const l of p.lines) if (l.who) expect(p.actors.map((a) => a.who), `${s.id}: ${l.text}`).toContain(l.who)
        if (!p.ask) continue
        const { ask } = p
        expect(ask.answer).toBeLessThan(ask.choices.length)
        expect(ask.choices.length).toBeGreaterThanOrEqual(2)
        for (const c of ask.choices) {
          if (ask.mode === 'scene') expect(p.props?.some((x) => x.id === c.prop), `${s.id}: ${c.prop}`).toBe(true)
          else expect(c.emoji || c.label).toBeTruthy()
        }
      }
    }
  })

  it('要生成的图（docs/story-art.md）都写在文件里', () => {
    const doc = readFileSync(new URL('../../docs/story-art.md', import.meta.url), 'utf8')
    const names = new Set<string>()
    for (const s of STORIES)
      for (const p of s.pages) {
        names.add(`bg-${p.bg}`)
        for (const a of p.actors) {
          for (const f of ['happy', 'talk', a.face, ...p.lines.map((l) => l.face)] as (Face | undefined)[])
            if (f) names.add(faceArt(a.who as Who, f))
        }
      }
    for (const n of names) expect(doc, n).toContain(`\`${n}.png\``)
  })
})
