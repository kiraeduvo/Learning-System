// 换装：选主角、给主角戴东西
// （先放一个简单可用的版本；完整版由负责这个功能的 agent 完成）

import { ui } from '../core/i18n'
import { isItemUnlocked, OUTFIT_ITEMS } from '../core/outfits'
import type { AvatarId } from '../core/types'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import { Avatar } from '../ui/art'
import { Buddy } from '../ui/Buddy'

const CHARACTERS: AvatarId[] = ['bear', 'bunny', 'chick', 'cat']

export function Wardrobe({ onBack }: { onBack: () => void }) {
  const { child, updateChild } = useStore()
  if (!child) return null
  const lang = child.settings.lang

  return (
    <div className="screen wardrobe">
      <header className="session-top">
        <button type="button" className="round-btn" onClick={onBack} aria-label="back">
          ⌂
        </button>
        <h1 className="screen-title">{ui('dressUp', lang)}</h1>
        <span />
      </header>
      <div className="wardrobe-stage">
        <Buddy character={child.avatar} outfit={child.outfit} size={200} />
      </div>
      <div className="wardrobe-row">
        {CHARACTERS.map((c) => (
          <button
            key={c}
            type="button"
            className={`avatar-pick ${child.avatar === c ? 'on' : ''}`}
            onClick={() => {
              sfx.tap()
              updateChild((ch) => ({ ...ch, avatar: c }))
            }}
            data-character={c}
          >
            <Avatar id={c} size={64} />
          </button>
        ))}
      </div>
      <div className="wardrobe-row">
        {OUTFIT_ITEMS.map((it) => {
          const open = isItemUnlocked(it, child.stars)
          const on = child.outfit[it.slot] === it.id
          return (
            <button
              key={it.id}
              type="button"
              className={`btn ${on ? 'primary' : ''}`}
              disabled={!open}
              onClick={() =>
                updateChild((ch) => ({ ...ch, outfit: { ...ch.outfit, [it.slot]: on ? null : it.id } }))
              }
              data-item={it.id}
            >
              {open ? it.nameZh : `⭐${it.stars}`}
            </button>
          )
        })}
      </div>
    </div>
  )
}
