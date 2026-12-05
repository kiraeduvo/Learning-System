import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TOPIC_SKILLS, TOPIC_WORDS } from '../core/englishWords'
import { TopicArtView } from './topicArt'

describe('app 自己画的水果', () => {
  const kinds = TOPIC_SKILLS.flatMap((s) => TOPIC_WORDS[s]).flatMap((w) => (w.art ? [w.art] : []))

  it('每一种都画得出来：有好几个形状、没有算错的座标', () => {
    expect(kinds.length).toBeGreaterThan(0)
    for (const kind of kinds) {
      const svg = renderToStaticMarkup(createElement(TopicArtView, { kind, size: 120 }))
      expect(svg, kind).toMatch(/^<svg [^>]*width="120"[^>]*viewBox="0 0 100 100"/)
      expect(svg.match(/<(path|circle|ellipse|polygon)/g)?.length ?? 0, kind).toBeGreaterThan(5)
      expect(svg, kind).not.toMatch(/NaN|undefined|Infinity/)
    }
  })

  it('每次画都一样（不是真的随机）', () => {
    for (const kind of kinds) {
      const a = renderToStaticMarkup(createElement(TopicArtView, { kind, size: 80 }))
      const b = renderToStaticMarkup(createElement(TopicArtView, { kind, size: 80 }))
      expect(a).toBe(b)
    }
  })
})
