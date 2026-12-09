import { describe, expect, it } from "vitest";
import { levelOf, startingXp, xpGain, xpToNext } from "./xp";

describe("Bobo 的经验和等级", () => {
  it("从 1 级开始，满了就升级，多的留到下一级", () => {
    expect(levelOf(0)).toEqual({ level: 1, into: 0, need: 40, stage: "egg" });
    expect(levelOf(39).level).toBe(1);
    expect(levelOf(40)).toMatchObject({ level: 2, into: 0, need: 60 });
    expect(levelOf(45)).toMatchObject({ level: 2, into: 5 });
  });
  it("长大：蛋 → 宝宝 → 小恐龙 → 大恐龙", () => {
    const xpAt = (lv: number) =>
      Array.from({ length: lv - 1 }, (_, i) => xpToNext(i + 1)).reduce(
        (a, b) => a + b,
        0,
      );
    expect(levelOf(xpAt(3)).stage).toBe("baby");
    expect(levelOf(xpAt(6)).stage).toBe("kid");
    expect(levelOf(xpAt(10)).stage).toBe("big");
  });
  it("做完一次加的经验：练习按星星加，上课比较多", () => {
    expect(xpGain("practice", 5)).toBe(15);
    expect(xpGain("enLesson")).toBeGreaterThan(xpGain("game"));
  });
  it("旧资料按以前的星星和次数估", () => {
    expect(startingXp(10, 3)).toBe(35);
    expect(startingXp(-1, 0)).toBe(0);
  });
});
