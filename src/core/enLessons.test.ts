import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DISTRACTORS,
  EN_LESSONS,
  acceptFor,
  chestSteps,
  lessonSteps,
} from "./enLessons";

describe("英文微课", () => {
  it("步骤：开场 → 每个字（短片、点图、跟着说）→ 对话 → 结尾 → 报告", () => {
    const l = EN_LESSONS[0];
    const steps = lessonSteps(l);
    expect(steps[0].kind).toBe("video");
    expect(steps.slice(1, 4).map((s) => s.kind)).toEqual([
      "video",
      "tap",
      "say",
    ]);
    expect(steps.at(-1)?.kind).toBe("report");
    expect(steps.at(-2)?.kind).toBe("video");
    expect(steps.length).toBe(1 + l.words.length * 3 + l.chat.length + 2);
  });

  it("每一课的影片、海报都在，对话的选项都是这一课教的字", () => {
    for (const l of EN_LESSONS) {
      const clips = [l.intro.clip, l.outro.clip, ...l.words.map((w) => w.clip)];
      for (const c of clips)
        expect(existsSync(`public/lesson/${c}.webm`), c).toBe(true);
      expect(existsSync(`public/lesson/${l.guest.poster}.webp`)).toBe(true);
      const words = l.words.map((w) => w.word);
      for (const t of l.chat)
        for (const o of t.options) expect(words).toContain(o);
      for (const d of DISTRACTORS) expect(words).not.toContain(d.word);
    }
  });

  it("听到的字：字库里有的用字库，没有就用字本身", () => {
    expect(acceptFor("apple")).toContain("apple");
    expect(acceptFor("zzz")).toEqual(["zzz"]);
  });

  it("宝箱在三分之一、三分之二、最后", () => {
    expect(chestSteps(15)).toEqual([5, 10, 15]);
  });
});
