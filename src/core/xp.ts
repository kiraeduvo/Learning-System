// Bobo 的经验和等级：孩子上课、练习、听故事、玩游戏都会加经验，满了 Bobo 就升级、慢慢长大。
// 蛋（1–2 级）→ 宝宝（3–5）→ 小恐龙（6–9）→ 大恐龙（10 级以上）

export type BoboStage = "egg" | "baby" | "kid" | "big";

export const STAGE_EMOJI: Record<BoboStage, string> = {
  egg: "🥚",
  baby: "🐣",
  kid: "🦖",
  big: "🦕",
};

/** 从 n 级升到 n+1 级要几点经验（越后面要越多，但不会太难） */
export function xpToNext(level: number): number {
  return 40 + 20 * (level - 1);
}

export function stageOf(level: number): BoboStage {
  return level >= 10 ? "big" : level >= 6 ? "kid" : level >= 3 ? "baby" : "egg";
}

export interface LevelInfo {
  level: number;
  /** 这一级已经有几点 */
  into: number;
  /** 这一级要几点才升级 */
  need: number;
  stage: BoboStage;
}

export function levelOf(xp: number): LevelInfo {
  let level = 1;
  let left = Math.max(0, Math.floor(xp));
  while (left >= xpToNext(level)) {
    left -= xpToNext(level);
    level++;
  }
  return { level, into: left, need: xpToNext(level), stage: stageOf(level) };
}

export type XpKind =
  | "practice"
  | "level"
  | "story"
  | "game"
  | "lesson"
  | "enLesson"
  | "chat";

/** 做完一次加几点：每一种都有基本分，练习、闯关再按答对的星星加 */
export function xpGain(kind: XpKind, stars = 0): number {
  const s = Math.max(0, Math.round(stars));
  switch (kind) {
    case "practice":
    case "level":
      return 5 + s * 2;
    case "story":
      return 8;
    case "game":
      return 5;
    case "lesson":
      return 15;
    case "enLesson":
      return 20;
    case "chat":
      return 10;
  }
}

/** 旧的资料还没有经验：按以前拿到的星星、玩过的次数估一个，孩子不会从蛋重新开始 */
export function startingXp(stars: number, sessions: number): number {
  return Math.max(0, Math.round(stars)) * 2 + Math.max(0, sessions) * 5;
}
