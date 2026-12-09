import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { POSES, shownPose } from "./BoboPose";

describe("Bobo 动作图", () => {
  it("10 张图都在", () => {
    for (const p of POSES)
      expect(existsSync(`public/bobo/bobo-${p}.webp`), p).toBe(true);
  });
  it("说话：平常 ↔ 张嘴；别的动作不换", () => {
    expect(shownPose("happy", true, true, false)).toBe("talk");
    expect(shownPose("happy", true, false, false)).toBe("happy");
    expect(shownPose("cheer", true, true, false)).toBe("cheer");
  });
  it("只有平常站着的时候眨眼", () => {
    expect(shownPose("happy", false, false, true)).toBe("blink");
    expect(shownPose("think", false, false, true)).toBe("think");
  });
});
