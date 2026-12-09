// 练习做完：星星 + 新贴纸 + 新的装扮 + （家长设的）奖励

import { useEffect, useState } from 'react'
import { ui } from '../core/i18n'
import { outfitText, unlockedBetween } from '../core/outfits'
import { speak } from '../services/speech'
import { music } from '../services/music'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import { CoinIcon, ItemArt, StarIcon } from '../ui/art'
import { BoboPose } from '../ui/BoboPose'
import { Buddy } from '../ui/Buddy'
import { ItemPicture } from '../ui/outfitArt'
import { XpBar } from '../ui/XpBar'
import { useViewport } from '../ui/hooks'
import { levelOf } from '../core/xp'
import { limitReached } from './Home'
import type { SessionSummary } from './Session'
import './wardrobe.css'
import './map.css'
import './boxes.css'
import './checkin.css'

export function Reward({
  summary,
  canAgain: canAgainProp,
  onAgain,
  onHome,
  onMap,
}: {
  summary: SessionSummary
  /** 可不可以再玩一次（没给就看今天练习的次数） */
  canAgain?: boolean
  /** 闯关：过了就是下一关，没过就是再试这一关 */
  onAgain: () => void
  onHome: () => void
  /** 闯关：回地图 */
  onMap?: () => void
}) {
  const { child } = useStore()
  const { w: vw, h: vh } = useViewport()
  const lang = child?.settings.lang ?? 'zh'
  const rate = child?.settings.speechRate ?? 0.9
  // 这一次的星星开放了哪些新的装扮（星星在练习时已经加上去了）
  const [newOutfits] = useState(() => (child ? unlockedBetween(child.stars - summary.stars, child.stars) : []))

  useEffect(() => {
    if (!music.jingle()) sfx.win()
    const lv = summary.level
    const lines = lv
      ? [ui(lv.stars > 0 ? 'levelClear' : 'levelTryAgain', lang, { n: lv.def.number })]
      : [ui('sessionStars', lang, { n: summary.stars })]
    if (summary.coins) lines.push(ui('coinsEarned', lang, { n: summary.coins }))
    if (summary.xp) {
      const after = levelOf(summary.xp.before + summary.xp.gained).level
      if (after > levelOf(summary.xp.before).level) lines.push(ui('boboLevelUp', lang, { n: after }))
    }
    if (summary.stamp)
      lines.push(
        summary.stamp.bonus
          ? ui('streakBonus', lang, { n: summary.stamp.streak, c: summary.stamp.bonus })
          : ui('stampedToday', lang),
      )
    if (summary.sticker) lines.push(ui('newSticker', lang))
    else if (summary.allCollected) lines.push(ui('allStickers', lang))
    if (newOutfits.length > 0) lines.push(outfitText('newOutfit', lang))
    if (summary.rewardReached)
      lines.push(ui('rewardReached', lang, { n: summary.rewardReached.goal, reward: summary.rewardReached.label }))
    const t = window.setTimeout(() => speak(lines.join(' '), lang, rate), 600)
    return () => window.clearTimeout(t)
  }, [summary, lang, rate, newOutfits.length])

  if (!child) return null
  const landscape = vw > vh
  // 横着的手机很矮：人物小一点
  const pairSize = Math.round(Math.max(70, Math.min(140, (landscape ? vh * 0.8 : vh * 0.6) * 0.3)))
  const canAgain = canAgainProp ?? !limitReached(child)
  const lv = summary.level
  const passed = !!lv && lv.stars > 0

  return (
    <div className={`screen reward ${landscape ? 'landscape' : ''}`} data-level-result={lv ? lv.stars : undefined}>
      <div className="reward-col">
        <div className="reward-pair">
          <Buddy character={child.avatar} outfit={child.outfit} size={pairSize * 0.93} mood={lv && !passed ? 'happy' : 'cheer'} />
          <BoboPose size={pairSize} pose={lv && !passed ? 'happy' : 'cheer'} />
        </div>
        <h1 className="reward-title">
          {lv
            ? ui(passed ? 'levelClear' : 'levelTryAgain', lang, { n: lv.def.number })
            : ui('sessionStars', lang, { n: summary.stars })}
        </h1>
        {lv ? (
          <div className="level-stars" aria-label="level stars">
            {[1, 2, 3].map((s) => (
              <span key={s} className={s === 2 ? 'mid' : ''}>
                <span className="pop-star" style={{ animationDelay: `${0.25 * s}s`, display: 'inline-block' }}>
                  <StarIcon size={s === 2 ? 84 : 66} filled={s <= lv.stars} />
                </span>
              </span>
            ))}
          </div>
        ) : (
        <div className="reward-stars">
          {Array.from({ length: Math.min(summary.stars, 12) }, (_, i) => (
            <span key={i} className="pop-star" style={{ animationDelay: `${0.15 * i}s` }}>
              <StarIcon size={Math.min(landscape ? 34 : 44, Math.floor(((landscape ? vw / 2 : vw) - 48) / Math.min(summary.stars, 12)) - 4)} />
            </span>
          ))}
        </div>
        )}
        {!!summary.coins && (
          <div className="reward-coins" data-reward-coins={summary.coins}>
            <CoinIcon size={40} />+{summary.coins}
          </div>
        )}
        {summary.xp && <XpBar from={summary.xp.before} gained={summary.xp.gained} lang={lang} />}
      </div>
      <div className="reward-col">
        {summary.stamp && (
          <div className="reward-stamp" data-reward-stamp={summary.stamp.streak}>
            <span className="reward-stamp-emoji">{summary.stamp.emoji}</span>
            <span className="reward-stamp-text">
              <span>{ui('stampedToday', lang)}</span>
              <span>🔥 {ui('streakDays', lang, { n: summary.stamp.streak })}</span>
            </span>
            {summary.stamp.bonus > 0 && (
              <span className="reward-stamp-bonus" data-stamp-bonus={summary.stamp.bonus}>
                <CoinIcon size={28} />+{summary.stamp.bonus}
              </span>
            )}
          </div>
        )}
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
          {canAgain && (!lv || !passed || lv.next) && (
            <button type="button" className="btn primary big" onClick={onAgain} data-reward-again>
              ▶ {ui(lv ? (passed ? 'nextLevel' : 'playAgain') : 'playAgain', lang)}
            </button>
          )}
          {onMap && (
            <button type="button" className="btn ghost big" onClick={onMap} data-reward-map>
              🗺️ {ui('map', lang)}
            </button>
          )}
          <button type="button" className="btn ghost big" onClick={onHome}>
            ⌂ {ui('goHome', lang)}
          </button>
        </div>
      </div>
    </div>
  )
}
