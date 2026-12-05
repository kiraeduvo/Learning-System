// 盲盒：用金币开盲盒，收集小动物。每一套一个盒子，旁边是这一套的 6 格（还没有的是 ?）。
// 买了马上存（开到一半离开也不会不见）；点三下盒子才打开；开到的念英文 Wow! A fox!
// 收集到的小动物点一下也会念英文名字。

import { useState } from 'react'
import {
  BOX_PRICE,
  collectibleSay,
  missingIn,
  openBox,
  SERIES,
  seriesItems,
  type Collectible,
  type SeriesDef,
} from '../core/collection'
import { ui } from '../core/i18n'
import { defaultRng } from '../core/rng'
import type { Lang } from '../core/types'
import { speak } from '../services/speech'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import { CoinIcon, GiftBox } from '../ui/art'
import './boxes.css'

const TAPS = 3

function seriesName(s: SeriesDef, lang: Lang): string {
  return lang === 'zh' ? s.nameZh : lang === 'ms' ? s.nameMs : s.nameEn
}

export function BoxShop({ onBack }: { onBack: () => void }) {
  const { child, updateChild } = useStore()
  const [shake, setShake] = useState<string | null>(null)
  const [opening, setOpening] = useState<{ series: SeriesDef; item: Collectible; taps: number } | null>(null)
  if (!child) return null
  const lang = child.settings.lang
  const rate = child.settings.speechRate

  const buy = (s: SeriesDef) => {
    sfx.unlock()
    if (!missingIn(s.id, child.collection).length) {
      speak(ui('seriesDone', lang), lang, rate)
      return
    }
    if (child.coins < BOX_PRICE) {
      setShake(s.id)
      window.setTimeout(() => setShake(null), 500)
      sfx.wrong()
      speak(ui('notEnoughCoins', lang), lang, rate)
      return
    }
    const item = openBox(s.id, child.collection, defaultRng)
    if (!item) return
    sfx.tap()
    updateChild((c) => ({ ...c, coins: c.coins - BOX_PRICE, collection: [...c.collection, item.id] }))
    setOpening({ series: s, item, taps: 0 })
    speak(ui('tapToOpen', lang), lang, rate)
  }

  const tapBox = () => {
    if (!opening || opening.taps >= TAPS) return
    const taps = opening.taps + 1
    setOpening({ ...opening, taps })
    if (taps < TAPS) sfx.tap()
    else {
      sfx.win()
      window.setTimeout(() => speak(`Wow! ${collectibleSay(opening.item)}`, 'en', rate), 300)
    }
  }

  return (
    <div className="screen box-shop">
      <header className="session-top">
        <button type="button" className="round-btn" onClick={onBack} aria-label="back">
          ⌂
        </button>
        <h1 className="screen-title">🎁 {ui('mysteryBox', lang)}</h1>
        <span className="coin-pill" data-coins>
          <CoinIcon size={28} />
          <span>{child.coins}</span>
        </span>
      </header>

      <div className="box-list">
        {SERIES.map((s) => {
          const items = seriesItems(s.id)
          const got = items.filter((c) => child.collection.includes(c.id)).length
          const done = got === items.length
          return (
            <section key={s.id} className="box-row" style={{ ['--box' as string]: s.color }} data-series={s.id}>
              <button
                type="button"
                className={`box-buy ${shake === s.id ? 'shake' : ''} ${done ? 'done' : ''}`}
                onClick={() => buy(s)}
                data-buy={s.id}
              >
                <GiftBox size={86} color={s.color} dark={s.dark} />
                {done ? (
                  <span className="box-price done">✓</span>
                ) : (
                  <span className="box-price">
                    <CoinIcon size={22} />
                    {BOX_PRICE}
                  </span>
                )}
              </button>
              <div className="box-side">
                <div className="box-title">
                  <span>{s.emoji}</span> {seriesName(s, lang)}
                  <span className="box-count">
                    {got}/{items.length}
                  </span>
                </div>
                <div className="box-slots">
                  {items.map((c) => {
                    const owned = child.collection.includes(c.id)
                    return (
                      <button
                        key={c.id}
                        type="button"
                        className={`box-slot ${owned ? 'owned' : ''} ${c.rarity}`}
                        onClick={() => owned && speak(collectibleSay(c), 'en', rate)}
                        data-collectible={c.id}
                        data-owned={owned || undefined}
                        aria-label={owned ? c.en : '?'}
                      >
                        {owned ? <span className="box-emoji">{c.emoji}</span> : <span className="box-q">?</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            </section>
          )
        })}
      </div>

      {opening && (
        <div className={`box-open ${opening.taps >= TAPS ? 'revealed' : ''} ${opening.item.rarity}`} data-opening={opening.item.id}>
          {opening.taps < TAPS ? (
            <>
              <button
                type="button"
                className={`box-big tap${opening.taps}`}
                key={opening.taps}
                onClick={tapBox}
                data-open-box
              >
                <GiftBox size={220} color={opening.series.color} dark={opening.series.dark} />
              </button>
              <p className="box-hint">{ui('tapToOpen', lang)}</p>
              <div className="box-dots">
                {Array.from({ length: TAPS }, (_, i) => (
                  <span key={i} className={i < opening.taps ? 'on' : ''} />
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="box-rays" aria-hidden="true" />
              {opening.item.rarity !== 'common' && (
                <span className={`box-rarity ${opening.item.rarity}`}>
                  {ui(opening.item.rarity === 'super' ? 'superRare' : 'rare', lang)}
                </span>
              )}
              <button
                type="button"
                className="box-reveal"
                onClick={() => speak(collectibleSay(opening.item), 'en', rate)}
                data-revealed={opening.item.id}
              >
                {opening.item.emoji}
              </button>
              <p className="box-name">{opening.item.en}</p>
              <p className="box-hint">{ui('newFriend', lang)}</p>
              <button type="button" className="btn primary big" onClick={() => setOpening(null)} data-box-done>
                {ui('yay', lang)}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
