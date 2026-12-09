// 英文微课（照 Dino AI 的课）：看客串朋友的短片 → Bobo 教 → 听音点图 → 跟着说 → 小对话 → 课后小报告
// 课的内容都是资料，加新课只要加资料 + 影片（public/lesson/）。

import { TOPIC_WORDS } from "./englishWords";
import type { Lang } from "./types";

export type Speaker = "bobo" | "guest";

export interface Line {
  who: Speaker;
  /** 英文（永远用英文读） */
  en: string;
  /** Bobo 用孩子的语言补一句（apple 就是苹果） */
  hint?: Partial<Record<Lang, string>>;
}

export interface LessonWord {
  word: string;
  emoji: string;
  /** 这个字的短片 */
  clip: string;
  /** 看短片的时候说的话 */
  lines: Line[];
  /** 孩子的语言怎么说（报告、提示用） */
  meaning: Record<Lang, string>;
}

export interface ChatTurn {
  /** 客串朋友问 */
  ask: string;
  /** 两个答案（要是这一课的字） */
  options: [string, string];
}

export interface EnLesson {
  id: string;
  emoji: string;
  title: Record<Lang, string>;
  guest: { name: string; poster: string };
  intro: { clip: string; lines: Line[] };
  words: LessonWord[];
  chat: ChatTurn[];
  outro: { clip: string; lines: Line[] };
}

/** 课里会出现的步骤（按顺序） */
export type LessonStep =
  | { kind: "video"; clip: string; lines: Line[]; word?: string }
  | { kind: "tap"; word: string }
  | { kind: "say"; word: string }
  | { kind: "chat"; turn: ChatTurn }
  | { kind: "report" };

export function lessonSteps(l: EnLesson): LessonStep[] {
  const steps: LessonStep[] = [
    { kind: "video", clip: l.intro.clip, lines: l.intro.lines },
  ];
  for (const w of l.words) {
    steps.push({ kind: "video", clip: w.clip, lines: w.lines, word: w.word });
    steps.push({ kind: "tap", word: w.word });
    steps.push({ kind: "say", word: w.word });
  }
  for (const turn of l.chat) steps.push({ kind: "chat", turn });
  steps.push({ kind: "video", clip: l.outro.clip, lines: l.outro.lines });
  steps.push({ kind: "report" });
  return steps;
}

/** 听到哪些字算对（用英文字库的，没有的话就是字本身） */
export function acceptFor(word: string): string[] {
  for (const list of Object.values(TOPIC_WORDS)) {
    const w = list.find((t) => t.word === word);
    if (w) return w.accept;
  }
  return [word];
}

/** 点图的时候一起出的别的水果（不会跟这一课的字一样） */
export const DISTRACTORS: { word: string; emoji: string }[] = [
  { word: "orange", emoji: "🍊" },
  { word: "strawberry", emoji: "🍓" },
  { word: "pear", emoji: "🍐" },
];

/** 进度条上的宝箱在第几步 */
export function chestSteps(total: number): number[] {
  return [Math.round(total / 3), Math.round((total * 2) / 3), total];
}

export const COINS_TAP = 1;
export const COINS_SAY = 2;
export const COINS_CHAT = 2;
export const EN_LESSON_BONUS = 5;

export const EN_LESSONS: EnLesson[] = [
  {
    id: "tapi-fruit",
    emoji: "🍉",
    title: {
      zh: "Tapi 的水果摊",
      ms: "Gerai buah Tapi",
      en: "Tapi's Fruit Stall",
    },
    guest: { name: "Tapi", poster: "tapi-stall" },
    intro: {
      clip: "tapi-hello",
      lines: [
        { who: "guest", en: "Hi! I'm Tapi. Welcome to my fruit stall!" },
        {
          who: "bobo",
          en: "Let's learn three fruits with Tapi!",
          hint: {
            zh: "我们跟 Tapi 学三种水果！",
            ms: "Jom belajar tiga buah dengan Tapi!",
          },
        },
      ],
    },
    words: [
      {
        word: "apple",
        emoji: "🍎",
        clip: "tapi-apple",
        meaning: { zh: "苹果", ms: "epal", en: "apple" },
        lines: [
          { who: "guest", en: "Look! A red apple. Crunch, crunch!" },
          {
            who: "bobo",
            en: "It's an apple. Apple!",
            hint: { zh: "apple 就是苹果。", ms: "Apple ialah epal." },
          },
        ],
      },
      {
        word: "banana",
        emoji: "🍌",
        clip: "tapi-banana",
        meaning: { zh: "香蕉", ms: "pisang", en: "banana" },
        lines: [
          { who: "guest", en: "A yellow banana. Yummy!" },
          {
            who: "bobo",
            en: "It's a banana. Banana!",
            hint: { zh: "banana 就是香蕉。", ms: "Banana ialah pisang." },
          },
        ],
      },
      {
        word: "watermelon",
        emoji: "🍉",
        clip: "tapi-watermelon",
        meaning: { zh: "西瓜", ms: "tembikai", en: "watermelon" },
        lines: [
          { who: "guest", en: "A big watermelon. So juicy!" },
          {
            who: "bobo",
            en: "It's a watermelon. Watermelon!",
            hint: {
              zh: "watermelon 就是西瓜。",
              ms: "Watermelon ialah tembikai.",
            },
          },
        ],
      },
    ],
    chat: [
      {
        ask: "Do you want an apple or a banana?",
        options: ["apple", "banana"],
      },
      {
        ask: "Do you want a banana or a watermelon?",
        options: ["banana", "watermelon"],
      },
    ],
    outro: {
      clip: "tapi-bye",
      lines: [
        {
          who: "guest",
          en: "Here you are! An apple, a banana and a watermelon. Bye-bye!",
        },
        {
          who: "bobo",
          en: "Great job! You learned three fruits!",
          hint: {
            zh: "你学会了三种水果，好棒！",
            ms: "Hebat! Kamu belajar tiga buah!",
          },
        },
      ],
    },
  },
];

export const EN_LESSON_BY_ID: Record<string, EnLesson> = Object.fromEntries(
  EN_LESSONS.map((l) => [l.id, l]),
);
