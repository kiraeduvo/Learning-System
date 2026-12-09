// Bobo 的等级和经验条（主页左下角、奖励画面）
// from + gained：先显示加之前的，再慢慢涨上去；升级的话先涨满，再从新的一级开始。
import { useEffect, useState } from "react";
import { ui } from "../core/i18n";
import type { Lang } from "../core/types";
import { STAGE_EMOJI, levelOf } from "../core/xp";
import { sfx } from "../services/sfx";
import "./xp.css";

export function XpBar({
  from,
  gained = 0,
  lang,
  compact = false,
}: {
  from: number;
  gained?: number;
  lang: Lang;
  compact?: boolean;
}) {
  const before = levelOf(from);
  const after = levelOf(from + gained);
  const levelUp = after.level > before.level;
  // 0：加之前；1：涨满（升级时）；2：加完
  const [phase, setPhase] = useState(gained > 0 ? 0 : 2);

  useEffect(() => {
    if (gained <= 0) return;
    const t1 = window.setTimeout(() => setPhase(levelUp ? 1 : 2), 700);
    const t2 = levelUp
      ? window.setTimeout(() => {
          setPhase(2);
          sfx.win();
        }, 1700)
      : 0;
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [gained, levelUp]);

  const shown = phase === 2 ? after : before;
  const pct =
    phase === 0
      ? before.into / before.need
      : phase === 1
        ? 1
        : after.into / after.need;
  return (
    <div
      className={`xp-bar ${compact ? "compact" : ""} ${phase === 2 && levelUp ? "levelup" : ""}`}
      data-xp-level={shown.level}
      data-xp={from + gained}
    >
      <span key={shown.stage} className="xp-stage">
        {STAGE_EMOJI[shown.stage]}
      </span>
      <span className="xp-main">
        <span className="xp-label">
          {ui("boboLevel", lang, { n: shown.level })}
          {gained > 0 && <span className="xp-gain">+{gained}</span>}
        </span>
        <span className="xp-track">
          <span
            key={`${shown.level}-${phase === 2 && levelUp ? "new" : "old"}`}
            className="xp-fill"
            style={{ width: `${Math.max(4, pct * 100)}%` }}
          />
        </span>
      </span>
      {phase === 2 && levelUp && (
        <span className="xp-up">
          {ui("boboLevelUp", lang, { n: after.level })}
        </span>
      )}
    </div>
  );
}
