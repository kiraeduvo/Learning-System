// 练习做完：星星 + 新贴纸 + 新的装扮 + （家长设的）奖励

import { useEffect, useState } from 'react'
import { ui } from '../core/i18n'
import { outfitText, unlockedBetween } from '../core/outfits'
import { speak } from '../services/speech'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import { ItemArt, StarIcon } from '../ui/art'
import { Buddy } from '../ui/Buddy'
import { ItemPicture } from '../ui/outfitArt'
import { limitReached } from './Home'
import type { SessionSummary } from './Session'
import './wardrobe.css'

export function Reward({
  summary,
  canAgain: canAgainProp,
  onAgain,
  onHome,
}: {
  summary: SessionSummary
  /** 可不可以再玩一次（没给就看今天练习的次数） */
  canAgain?: boolean
  onAgain: () => void
  onHome: () => void
}) {
  const { child } = useStore()
  const lang = child?.settings.lang ?? 'zh'
  const rate = child?.settings.speechRate ?? 0.9
  // 这一次的星星开放了哪些新的装扮（星星在练习时已经加上去了）
  const [newOutfits] = useState(() => (child ? unlockedBetween(child.stars - summary.stars, child.stars) : []))

  useEffect(() => {
    sfx.win()
    const lines = [ui('sessionStars', lang, { n: summary.stars })]
    if (summary.sticker) lines.push(ui('newSticker', lang))
    else if (summary.allCollected) lines.push(ui('allStickers', lang))
    if (newOutfits.length > 0) lines.push(outfitText('newOutfit', lang))
    if (summary.rewardReached)
      lines.push(ui('rewardReached', lang, { n: summary.rewardReached.goal, reward: summary.rewardReached.label }))
    const t = window.setTimeout(() => speak(lines.join(' '), lang, rate), 600)
    return () => window.clearTimeout(t)
  }, [summary, lang, rate, newOutfits.length])

  if (!child) return null
  const canAgain = canAgainProp ?? !limitReached(child)

  return (
    <div className="screen reward">
      <Buddy character={child.avatar} outfit={child.outfit} size={150} mood="cheer" />
      <h1 className="reward-title">{ui('sessionStars', lang, { n: summary.stars })}</h1>
      <div className="reward-stars">
        {Array.from({ length: Math.min(summary.stars, 12) }, (_, i) => (
          <span key={i} className="pop-star" style={{ animationDelay: `${0.15 * i}s` }}>
            <StarIcon size={Math.min(44, Math.floor((window.innerWidth - 48) / Math.min(summary.stars, 12)) - 4)} />
          </span>
        ))}
      </div>
      {(summary.sticker || newOutfits.length > 0) && (
        <div className={`wd-reward-gifts ${summary.sticker && newOutfits.length > 0 ? 'pair' : ''}`}>
          {summary.sticker && (
            <div className="new-sticker">
              <span className="sticker-disc" style={{ background: summary.sticker.bg }}>
                <ItemArt item={{ kind: summary.sticker.kind, color: summary.sticker.color }} size={96} />
              </span>
              <p>{ui('newSticker', lang)}</p>
            </div>
          )}
          {newOutfits.length > 0 && (
            <div className="wd-reward" data-new-outfit>
              <div className="wd-reward-items">
                {newOutfits.slice(-2).map((it) => (
                  <span key={it.id} className="wd-reward-disc" data-new-outfit-item={it.id}>
                    <ItemPicture id={it.id} size={84} className="wd-art" />
                    <span className="wd-new">NEW</span>
                  </span>
                ))}
              </div>
              <p>{outfitText('newOutfit', lang)}</p>
            </div>
          )}
        </div>
      )}
      {summary.allCollected && <p className="note">{ui('allStickers', lang)}</p>}
      {summary.rewardReached && (
        <div className="reward-reached">
          <span className="big-gift">🎁</span>
          <p>{ui('rewardReached', lang, { n: summary.rewardReached.goal, reward: summary.rewardReached.label })}</p>
        </div>
      )}
      <div className="reward-actions">
        {canAgain && (
          <button type="button" className="btn primary big" onClick={onAgain}>
            ▶ {ui('playAgain', lang)}
          </button>
        )}
        <button type="button" className="btn ghost big" onClick={onHome}>
          ⌂ {ui('goHome', lang)}
        </button>
      </div>
    </div>
  )
}
