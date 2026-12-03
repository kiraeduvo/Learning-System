// 换装：选主角（也是孩子的头像）、给主角戴东西（帽子、眼镜、脖子上的）。
// 东西集到一定的星星就开放（星星不会用掉）。上次打开衣柜以后才开放的东西有 NEW。
// 孩子还不认识字：全部用图、颜色；点一下会读出名字。

import { useEffect, useRef, useState } from 'react'
import { ui } from '../core/i18n'
import {
  CHARACTER_NAMES,
  CHARACTERS,
  isItemUnlocked,
  itemsForSlot,
  OUTFIT_BY_ID,
  OUTFIT_ITEMS,
  OUTFIT_SLOTS,
  outfitText,
  unseenItems,
  wornItem,
  type OutfitItem,
  type OutfitSlot,
} from '../core/outfits'
import type { AvatarId, ChildProfile, Outfit } from '../core/types'
import { speak } from '../services/speech'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import { StarIcon } from '../ui/art'
import { Buddy } from '../ui/Buddy'
import { useViewport } from '../ui/hooks'
import { ItemPicture } from '../ui/outfitArt'
import './wardrobe.css'

const NO_OUTFIT: Outfit = { hat: null, glasses: null, neck: null }

/** 每个位置的小图（分页按钮、"不戴"的卡片） */
const SLOT_ICON: Record<OutfitSlot, string> = { hat: 'party-hat', glasses: 'round-glasses', neck: 'red-bow' }

// ---------- 看过哪些东西（存在这台机器的 localStorage；只是方便用，坏了也没关系） ----------

const SEEN_KEY = 'learning-system-wardrobe-seen-v1:'

/** 这个孩子在衣柜里看过的东西；读不到就是 null（那就不显示 NEW） */
export function loadSeenOutfits(childId: string): string[] | null {
  try {
    const raw = window.localStorage.getItem(SEEN_KEY + childId)
    if (raw === null) return []
    const v: unknown = JSON.parse(raw)
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return null
  }
}

/** 打开衣柜：现在开放的东西都算看过了 */
export function markOutfitsSeen(childId: string, totalStars: number): void {
  try {
    const before = loadSeenOutfits(childId) ?? []
    const open = OUTFIT_ITEMS.filter((it) => isItemUnlocked(it, totalStars)).map((it) => it.id)
    const all = [...new Set([...before, ...open])]
    if (all.length !== before.length) window.localStorage.setItem(SEEN_KEY + childId, JSON.stringify(all))
  } catch {
    // 存不了就算了
  }
}

/** 有没有开放了、还没看过的东西（主页的换装格子上显示 NEW） */
export function hasUnseenOutfits(childId: string, totalStars: number): boolean {
  const seen = loadSeenOutfits(childId)
  return seen !== null && unseenItems(totalStars, seen).length > 0
}

// ---------- 小图 ----------

function Padlock({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7.5 11V8a4.5 4.5 0 0 1 9 0v3" stroke="#9C8B79" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <rect x="4.5" y="10" width="15" height="11.5" rx="3.2" fill="#C2AE96" />
      <circle cx="12" cy="15" r="1.9" fill="#fff" />
      <path d="M12 15v3" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

/** 不戴：淡淡的小图上面一个"禁止"的圈 */
function NoneIcon({ slot }: { slot: OutfitSlot }) {
  return (
    <span className="wd-none-icon">
      <ItemPicture id={SLOT_ICON[slot]} size={64} className="wd-art faded" />
      <svg className="wd-none-slash" viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="38" fill="none" stroke="#F2545B" strokeWidth="9" />
        <path d="M23 23 77 77" stroke="#F2545B" strokeWidth="9" strokeLinecap="round" />
      </svg>
    </span>
  )
}

// ---------- 画面 ----------

export function Wardrobe({ onBack }: { onBack: () => void }) {
  const { child, updateChild } = useStore()
  if (!child) return null
  return <Closet child={child} updateChild={updateChild} onBack={onBack} />
}

function Closet({
  child,
  updateChild,
  onBack,
}: {
  child: ChildProfile
  updateChild: (fn: (c: ChildProfile) => ChildProfile) => void
  onBack: () => void
}) {
  const lang = child.settings.lang
  const rate = child.settings.speechRate
  const { w, h } = useViewport()
  // 这一次打开时才有的 NEW（点过就拿掉）
  const [fresh, setFresh] = useState<string[]>(() => {
    const seen = loadSeenOutfits(child.id)
    return seen === null ? [] : unseenItems(child.stars, seen).map((it) => it.id)
  })
  const [slot, setSlot] = useState<OutfitSlot>(() => {
    // 先看有新东西的那一页（最新开放的那件）；新来的孩子（只有一开始就有的东西）从帽子开始
    const newest = OUTFIT_ITEMS.filter((it) => fresh.includes(it.id)).pop()
    return newest && newest.stars > 0 ? newest.slot : 'hat'
  })
  const [pop, setPop] = useState(0)
  const [cheer, setCheer] = useState(false)
  const [shake, setShake] = useState<{ id: string; n: number } | null>(null)
  const cheerTimer = useRef<number | undefined>(undefined)
  const gridRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    markOutfitsSeen(child.id, child.stars)
  }, [child.id, child.stars])

  useEffect(() => () => window.clearTimeout(cheerTimer.current), [])

  // 换页时，有新东西就让它出现在看得到的地方
  useEffect(() => {
    gridRef.current?.querySelector('.wd-card.fresh')?.scrollIntoView({ block: 'nearest' })
  }, [slot])

  const say = (text: string) => void speak(text, lang, rate)

  /** 换了东西：主角跳一下、笑一下 */
  const celebrate = () => {
    setPop((p) => p + 1)
    setCheer(true)
    window.clearTimeout(cheerTimer.current)
    cheerTimer.current = window.setTimeout(() => setCheer(false), 1000)
  }

  const pickCharacter = (c: AvatarId) => {
    sfx.tap()
    say(CHARACTER_NAMES[c][lang])
    if (c === child.avatar) return
    updateChild((ch) => ({ ...ch, avatar: c }))
    celebrate()
  }

  const pickSlot = (s: OutfitSlot) => {
    sfx.tap()
    say(outfitText(s, lang))
    setSlot(s)
  }

  const tapItem = (it: OutfitItem) => {
    sfx.tap()
    if (!isItemUnlocked(it, child.stars)) {
      setShake((prev) => ({ id: it.id, n: (prev?.n ?? 0) + 1 }))
      say(outfitText('locked', lang, { n: it.stars }))
      return
    }
    const wearing = wornItem(child.outfit, it.slot)?.id === it.id
    updateChild((ch) => ({ ...ch, outfit: { ...ch.outfit, [it.slot]: wearing ? null : it.id } }))
    setFresh((f) => f.filter((id) => id !== it.id))
    if (wearing) setPop((p) => p + 1)
    else {
      say(it.name[lang])
      celebrate()
    }
  }

  const takeOff = (s: OutfitSlot) => {
    sfx.tap()
    if (child.outfit[s] === null) return
    updateChild((ch) => ({ ...ch, outfit: { ...ch.outfit, [s]: null } }))
    setPop((p) => p + 1)
  }

  const wide = w > h && w >= 640
  // 平板（横的、直的都是）：卡片、主角大一点
  const roomy = Math.min(w, h) >= 600
  const stage = Math.round(wide ? Math.min(h * 0.5, w * 0.3, 280) : Math.min(w * 0.56, h * 0.26, roomy ? 300 : 240))
  const charSize = wide && h < 520 ? 64 : 72
  const items = itemsForSlot(slot)
  // 现在戴着的（旧资料里不认识的东西当作没戴）
  const wornId = wornItem(child.outfit, slot)?.id ?? null

  return (
    <div className={`screen wd ${wide ? 'wd-wide' : ''} ${roomy ? 'wd-roomy' : ''}`}>
      <header className="session-top">
        <button type="button" className="round-btn" onClick={onBack} aria-label="back">
          ⌂
        </button>
        <h1 className="screen-title">{ui('dressUp', lang)}</h1>
        <span className="wd-stars" aria-label="stars">
          <StarIcon size={26} />
          <span>{child.stars}</span>
        </span>
      </header>

      <div className="wd-body">
        <section className="wd-side">
          <button
            type="button"
            className="wd-stage"
            style={{ width: stage, height: stage }}
            aria-label={CHARACTER_NAMES[child.avatar][lang]}
            onClick={() => {
              // 点主角：笑一下、说出自己的名字
              sfx.tap()
              say(CHARACTER_NAMES[child.avatar][lang])
              celebrate()
            }}
          >
            <span key={pop} className={`wd-buddy ${pop > 0 ? 'wd-pop' : ''}`}>
              <Buddy character={child.avatar} outfit={child.outfit} size={stage} mood={cheer ? 'cheer' : 'happy'} />
            </span>
            {pop > 0 && cheer && (
              <span
                key={`s${pop}`}
                className="wd-sparkles"
                style={{ ['--d' as string]: `${Math.round(stage * 0.46)}px` }}
                aria-hidden="true"
              >
                {Array.from({ length: 6 }, (_, i) => (
                  <span key={i} className="wd-sparkle" style={{ ['--i' as string]: i }}>
                    <StarIcon size={Math.round(stage * 0.13)} />
                  </span>
                ))}
              </span>
            )}
          </button>
          <div className="wd-chars" role="radiogroup" aria-label="character">
            {CHARACTERS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={child.avatar === c}
                aria-label={CHARACTER_NAMES[c][lang]}
                className={`wd-char ${child.avatar === c ? 'on' : ''}`}
                style={{ width: charSize, height: charSize }}
                onClick={() => pickCharacter(c)}
                data-character={c}
              >
                <Buddy character={c} outfit={NO_OUTFIT} size={Math.round(charSize * 1.08)} />
              </button>
            ))}
          </div>
        </section>

        <section className="wd-panel">
          <div className="wd-tabs" role="tablist">
            {OUTFIT_SLOTS.map((s) => {
              const hasNew = fresh.some((id) => OUTFIT_BY_ID[id]?.slot === s)
              return (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={slot === s}
                  aria-label={outfitText(s, lang)}
                  className={`wd-tab wd-tab-${s} ${slot === s ? 'on' : ''}`}
                  onClick={() => pickSlot(s)}
                  data-slot={s}
                >
                  <ItemPicture id={SLOT_ICON[s]} size={52} className="wd-tab-icon" />
                  {hasNew && <span className="wd-dot" />}
                </button>
              )
            })}
          </div>

          <div key={slot} ref={gridRef} className={`wd-grid wd-grid-${slot}`} role="tabpanel">
            <button
              type="button"
              className={`wd-card wd-none ${wornId === null ? 'on' : ''}`}
              aria-label={outfitText('none', lang)}
              aria-pressed={wornId === null}
              onClick={() => takeOff(slot)}
              data-none={slot}
            >
              <NoneIcon slot={slot} />
            </button>
            {items.map((it) => {
              const open = isItemUnlocked(it, child.stars)
              const on = wornId === it.id
              const isNew = open && fresh.includes(it.id)
              const shaking = shake?.id === it.id
              return (
                <button
                  key={shaking ? `${it.id}-${shake.n}` : it.id}
                  type="button"
                  className={`wd-card ${on ? 'on' : ''} ${open ? '' : 'locked'} ${isNew ? 'fresh' : ''} ${shaking ? 'shake' : ''}`}
                  aria-label={open ? it.name[lang] : `${it.name[lang]} ⭐ ${it.stars}`}
                  aria-pressed={open ? on : undefined}
                  onClick={() => tapItem(it)}
                  data-item={it.id}
                  data-locked={open ? undefined : 'true'}
                >
                  <ItemPicture id={it.id} size={72} className="wd-art" />
                  {!open && (
                    <>
                      <span className="wd-lock">
                        <Padlock size={30} />
                      </span>
                      <span className="wd-need">⭐ {it.stars}</span>
                    </>
                  )}
                  {on && <span className="wd-check">✓</span>}
                  {isNew && <span className="wd-new">NEW</span>}
                </button>
              )
            })}
          </div>
        </section>
      </div>
    </div>
  )
}
