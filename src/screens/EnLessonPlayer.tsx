// 英文微课（照 Dino AI 的课）：
//   看客串朋友（Tapi）的短片 → Bobo 教这个字 → 听音点图 → 跟着说 → 跟朋友小对话 → 再见 → 课后小报告
// 上面的进度条有 3 个宝箱；孩子点对、开口说对就马上加金币（金币跳一下）。
// Bobo 在左下角的小圆圈里（说话、听、欢呼会换影片）。

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  acceptFor,
  chestSteps,
  COINS_CHAT,
  COINS_SAY,
  COINS_TAP,
  DISTRACTORS,
  EN_LESSON_BONUS,
  lessonSteps,
  type ChatTurn,
  type EnLesson,
  type Line,
} from "../core/enLessons";
import { heardWord } from "../core/english";
import { praise, promptText, ui } from "../core/i18n";
import { activityLog } from "../core/report";
import type { SpeakQuestion } from "../core/types";
import type { SpeakChoice } from "../core/games/english";
import { SpeakEngine } from "../engines/SpeakEngine";
import { listen, stopListening } from "../services/listen";
import { speak, stopSpeaking } from "../services/speech";
import { sfx } from "../services/sfx";
import { useStore } from "../state/store";
import { CoinIcon } from "../ui/art";
import { BoboVideo, type BoboState } from "../ui/BoboVideo";
import { useViewport } from "../ui/hooks";
import type { SessionSummary } from "./Session";
import "./enlesson.css";

const media = (name: string, ext: string) =>
  `${import.meta.env.BASE_URL}lesson/${name}.${ext}`;
const article = (w: string) => (/^[aeiou]/.test(w) ? "an" : "a");

function wordInfo(lesson: EnLesson, word: string) {
  return (
    lesson.words.find((w) => w.word === word) ?? {
      word,
      emoji: DISTRACTORS.find((d) => d.word === word)?.emoji ?? "❓",
    }
  );
}

/** 听音点图的题（三张图：这个字 + 两个别的水果） */
function tapQuestion(lesson: EnLesson, word: string): SpeakQuestion {
  const others = lesson.words
    .filter((w) => w.word !== word)
    .map((w) => ({ word: w.word, emoji: w.emoji }));
  const pool = [...others, ...DISTRACTORS].slice(0, 2);
  const choices: SpeakChoice[] = [
    { word, emoji: wordInfo(lesson, word).emoji },
    ...pool,
  ]
    .sort(() => Math.random() - 0.5)
    .map((c) => ({
      word: c.word,
      emoji: c.emoji,
      that: `That's ${article(c.word)} ${c.word}`,
    }));
  return {
    engine: "speak",
    skill: "engWords",
    difficulty: 1,
    voiceLang: "en",
    mode: "choose",
    signature: `lesson:tap:${word}`,
    prompt: { key: "enFind", word },
    item: { kind: "apple" },
    emoji: wordInfo(lesson, word).emoji,
    count: 1,
    word,
    model: `It's ${article(word)} ${word}`,
    accept: acceptFor(word),
    choices,
  };
}

/** 跟着说的题 */
function sayQuestion(lesson: EnLesson, word: string): SpeakQuestion {
  const model = `It's ${article(word)} ${word}`;
  return {
    engine: "speak",
    skill: "engWords",
    difficulty: 1,
    voiceLang: "en",
    mode: "repeat",
    signature: `lesson:say:${word}`,
    prompt: { key: "enRepeat", model, word },
    item: { kind: "apple" },
    emoji: wordInfo(lesson, word).emoji,
    count: 1,
    word,
    model,
    accept: acceptFor(word),
  };
}

export function EnLessonPlayer({
  lesson,
  onDone,
  onExit,
}: {
  lesson: EnLesson;
  onDone: (s: SessionSummary) => void;
  onExit: () => void;
}) {
  const { child, updateChild } = useStore();
  const { w, h } = useViewport();
  const lang = child?.settings.lang ?? "zh";
  const rate = child?.settings.speechRate ?? 0.9;
  const steps = useMemo(() => lessonSteps(lesson), [lesson]);
  const [i, setI] = useState(0);
  const [bobo, setBobo] = useState<BoboState>("idle");
  const [pulse, setPulse] = useState(0);
  const [caption, setCaption] = useState<Line | null>(null);
  const [coins, setCoins] = useState(0);
  const [coinPop, setCoinPop] = useState(0);
  const spoken = useRef(0);
  const firstTry = useRef(0);
  const asked = useRef(0);
  const startedAt = useRef(Date.now());
  const alive = useRef(true);
  const step = steps[i];

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stopSpeaking();
      stopListening();
    };
  }, []);

  const next = useCallback(() => {
    if (!alive.current) return;
    setCaption(null);
    setBobo("idle");
    setI((n) => Math.min(n + 1, steps.length - 1));
  }, [steps.length]);

  const addCoins = (n: number) => {
    setCoins((c) => c + n);
    setCoinPop((p) => p + 1);
    updateChild((c) => ({ ...c, coins: c.coins + n, stars: c.stars + 1 }));
  };

  const cheer = () => {
    setBobo("cheer");
    setPulse((p) => p + 1);
  };

  const finish = () => {
    sfx.tap();
    updateChild((c) => ({
      ...c,
      coins: c.coins + EN_LESSON_BONUS,
      sessions: [
        ...c.sessions,
        activityLog(
          "lesson",
          startedAt.current,
          asked.current,
          firstTry.current,
        ),
      ].slice(-200),
    }));
    onDone({
      stars: firstTry.current,
      sticker: null,
      allCollected: false,
      rewardReached: null,
      coins: coins + EN_LESSON_BONUS,
      enLesson: lesson.id,
    });
  };

  if (!child) return null;
  const landscape = w > h;
  const chests = chestSteps(steps.length - 1);
  const pct = (i / (steps.length - 1)) * 100;
  const teacher = Math.round(
    landscape ? Math.min(h * 0.3, 130) : Math.min(w * 0.26, 110),
  );

  return (
    <div
      className={`screen enlesson ${landscape ? "landscape" : ""}`}
      data-step={i}
      data-kind={step.kind}
      style={{ "--teacher": `${teacher}px` } as CSSProperties}
    >
      <header className="session-top">
        <button
          type="button"
          className="round-btn"
          onClick={() => {
            alive.current = false;
            stopSpeaking();
            stopListening();
            onExit();
          }}
          aria-label="back"
        >
          ⌂
        </button>
        <div className="el-progress" aria-label="progress">
          <span className="el-progress-fill" style={{ width: `${pct}%` }} />
          {chests.map((c, k) => (
            <span
              key={k}
              className={`el-chest ${i >= c ? "open" : ""}`}
              style={{ left: `${(c / (steps.length - 1)) * 100}%` }}
            >
              {i >= c ? "🎉" : "🎁"}
            </span>
          ))}
        </div>
        <div className="coin-pill el-coins" data-lesson-coins={coins}>
          <CoinIcon size={26} />
          <span key={coinPop} className={coinPop ? "el-coin-pop" : ""}>
            {coins}
          </span>
        </div>
      </header>

      <main className="el-main">
        {step.kind === "video" && (
          <VideoStep
            key={i}
            clip={step.clip}
            lines={step.lines}
            lang={lang}
            rate={rate}
            onLine={(l) => {
              setCaption(l);
              setBobo(l && l.who === "bobo" ? "talk" : "idle");
            }}
            onDone={next}
          />
        )}
        {(step.kind === "tap" || step.kind === "say") && (
          <QuizStep
            key={i}
            q={
              step.kind === "tap"
                ? tapQuestion(lesson, step.word)
                : sayQuestion(lesson, step.word)
            }
            lang={lang}
            rate={rate}
            onListening={(on) => setBobo(on ? "listen" : "idle")}
            onSolved={(ft) => {
              asked.current++;
              if (ft) firstTry.current++;
              if (step.kind === "say") spoken.current++;
              addCoins(step.kind === "tap" ? COINS_TAP : COINS_SAY);
              cheer();
              window.setTimeout(next, 1200);
            }}
          />
        )}
        {step.kind === "chat" && (
          <ChatStep
            key={i}
            lesson={lesson}
            turn={step.turn}
            rate={rate}
            onListening={(on) => setBobo(on ? "listen" : "idle")}
            onAnswered={(byVoice) => {
              asked.current++;
              if (byVoice) {
                spoken.current++;
                firstTry.current++;
              }
              addCoins(COINS_CHAT);
              cheer();
              window.setTimeout(next, 2600);
            }}
          />
        )}
        {step.kind === "report" && (
          <ReportStep
            lesson={lesson}
            lang={lang}
            rate={rate}
            spoken={spoken.current}
            coins={coins + EN_LESSON_BONUS}
            onDone={finish}
          />
        )}
      </main>

      <div
        className="el-teacher"
        style={{ width: teacher, height: teacher }}
        data-teacher={bobo}
      >
        <BoboVideo state={bobo} pulse={pulse} />
      </div>
      {caption && (
        <div className={`el-caption ${caption.who}`} data-caption={caption.who}>
          <span className="el-caption-who">
            {caption.who === "bobo" ? "Bobo" : lesson.guest.name}
          </span>
          <span>{caption.en}</span>
        </div>
      )}
    </div>
  );
}

/** 看短片：一边播一边说话（字幕），说完、播完就下一步；▶ 可以跳过 */
function VideoStep({
  clip,
  lines,
  lang,
  rate,
  onLine,
  onDone,
}: {
  clip: string;
  lines: Line[];
  lang: "zh" | "ms" | "en";
  rate: number;
  onLine: (l: Line | null) => void;
  onDone: () => void;
}) {
  const [talked, setTalked] = useState(false);
  const [ended, setEnded] = useState(false);
  const run = useRef(0);

  useEffect(() => {
    const my = ++run.current;
    const t = window.setTimeout(async () => {
      for (const l of lines) {
        if (run.current !== my) return;
        onLine(l);
        await speak(l.en, "en", rate);
        const hint = l.hint?.[lang];
        if (hint && lang !== "en" && run.current === my)
          await speak(hint, lang, rate);
        if (run.current !== my) return;
        await new Promise((r) => window.setTimeout(r, 400));
      }
      if (run.current !== my) return;
      onLine(null);
      setTalked(true);
    }, 700);
    return () => {
      run.current++;
      window.clearTimeout(t);
    };
    // 每一段短片开始一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (talked && ended) onDone();
  }, [talked, ended, onDone]);

  return (
    <div className="el-video-wrap">
      <video
        className="el-video"
        src={media(clip, "webm")}
        poster={media("tapi-stall", "webp")}
        autoPlay
        muted
        playsInline
        onEnded={() => setEnded(true)}
        onError={() => setEnded(true)}
        data-clip={clip}
      />
      <button
        type="button"
        className="story-next el-skip"
        onClick={() => {
          run.current++;
          stopSpeaking();
          onLine(null);
          onDone();
        }}
        aria-label="next"
        data-next
      >
        ▶
      </button>
    </div>
  );
}

/** 听音点图 / 跟着说：用练习的 SpeakEngine */
function QuizStep({
  q,
  lang,
  rate,
  onListening,
  onSolved,
}: {
  q: SpeakQuestion;
  lang: "zh" | "ms" | "en";
  rate: number;
  onListening: (on: boolean) => void;
  onSolved: (firstTry: boolean) => void;
}) {
  const done = useRef(false);
  useEffect(() => {
    const t = window.setTimeout(
      () => void speak(promptText(q.prompt, "en"), "en", rate),
      350,
    );
    // 跟着说：麦克风开着的时候 Bobo 做「在听」
    if (q.mode === "repeat") onListening(true);
    return () => {
      window.clearTimeout(t);
      onListening(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="el-quiz">
      <button
        type="button"
        className="prompt-bubble"
        onClick={() => void speak(promptText(q.prompt, "en"), "en", rate)}
        data-ask
      >
        🔊 {promptText(q.prompt, lang === "en" ? "en" : "en")}
      </button>
      <div className="engine-wrap">
        <SpeakEngine
          q={q}
          lang={lang}
          say={(text, r) => void speak(text, "en", r ?? rate)}
          onSolved={({ firstTry }) => {
            if (done.current) return;
            done.current = true;
            onListening(false);
            onSolved(firstTry);
          }}
        />
      </div>
    </div>
  );
}

/** 小对话：朋友问「apple 还是 banana？」孩子说出来（或点图），朋友把水果拿给孩子 */
function ChatStep({
  lesson,
  turn,
  rate,
  onListening,
  onAnswered,
}: {
  lesson: EnLesson;
  turn: ChatTurn;
  rate: number;
  onListening: (on: boolean) => void;
  onAnswered: (byVoice: boolean) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [mic, setMic] = useState<"wait" | "on" | "off">("wait");
  const doneRef = useRef(false);

  const answer = useCallback(
    (word: string, byVoice: boolean) => {
      if (doneRef.current) return;
      doneRef.current = true;
      stopListening();
      setMic("off");
      onListening(false);
      setPicked(word);
      sfx.correct();
      void speak(
        `Here you are! ${article(word) === "an" ? "An" : "A"} ${word}! ${praise("en")}`,
        "en",
        rate,
      );
      onAnswered(byVoice);
    },
    [onAnswered, onListening, rate],
  );

  useEffect(() => {
    let alive = true;
    const run = async () => {
      await speak(turn.ask, "en", rate);
      for (let tries = 0; tries < 2 && alive && !doneRef.current; tries++) {
        onListening(true);
        const r = await listen({
          lang: "en-US",
          isMatch: (m) => turn.options.some((o) => heardWord(m, acceptFor(o))),
          hints: [...turn.options],
          maxMs: 7000,
          onReady: () => alive && setMic("on"),
        });
        if (!alive || doneRef.current) return;
        if (r.status === "heard") {
          const hit = turn.options.find((o) =>
            heardWord(r.matches, acceptFor(o)),
          );
          if (hit) return answer(hit, true);
        }
        if (r.status === "unavailable" || r.status === "denied") break;
        // 没听到：再问一次（简单一点）
        setMic("wait");
        onListening(false);
        if (tries === 0)
          await speak(`${turn.options[0]}, or ${turn.options[1]}?`, "en", rate);
      }
      if (alive && !doneRef.current) {
        setMic("off");
        onListening(false);
      }
    };
    void run();
    return () => {
      alive = false;
      stopListening();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="el-chat">
      <div className="el-chat-guest">
        <img src={media(lesson.guest.poster, "webp")} alt={lesson.guest.name} />
        <div className="el-chat-ask">🔊 {turn.ask}</div>
      </div>
      <div className="el-chat-options">
        {turn.options.map((o) => (
          <button
            key={o}
            type="button"
            className={`el-chat-option ${picked === o ? "picked" : picked ? "faded" : ""}`}
            onClick={() => answer(o, false)}
            data-option={o}
          >
            <span className="el-chat-emoji">{wordInfo(lesson, o).emoji}</span>
            <span className="el-chat-word">{o}</span>
          </button>
        ))}
      </div>
      <div className={`el-chat-mic ${mic}`} data-mic={mic}>
        🎤 {mic === "on" ? ui("sayIt", "en") : ""}
      </div>
    </div>
  );
}

/** 课后小报告（给家长看，也念给孩子听） */
function ReportStep({
  lesson,
  lang,
  rate,
  spoken,
  coins,
  onDone,
}: {
  lesson: EnLesson;
  lang: "zh" | "ms" | "en";
  rate: number;
  spoken: number;
  coins: number;
  onDone: () => void;
}) {
  useEffect(() => {
    sfx.correct();
    const t = window.setTimeout(
      () =>
        void speak(
          ui("lessonLearned", lang, { n: lesson.words.length }),
          lang,
          rate,
        ),
      400,
    );
    return () => window.clearTimeout(t);
  }, [lesson, lang, rate]);
  return (
    <div className="el-report" data-report>
      <h2>
        {lesson.emoji} {lesson.title[lang]}
      </h2>
      <div className="el-report-words">
        {lesson.words.map((w) => (
          <button
            type="button"
            key={w.word}
            className="el-report-word"
            onClick={() => void speak(w.word, "en", rate)}
          >
            <span className="el-report-emoji">{w.emoji}</span>
            <b>{w.word}</b>
            <small>{w.meaning[lang]}</small>
          </button>
        ))}
      </div>
      <p className="el-report-line">
        🗣️ {ui("lessonSpoken", lang, { n: spoken })}
      </p>
      <p className="el-report-line">
        <CoinIcon size={22} /> +{coins}
      </p>
      <p className="el-report-tip">
        💡{" "}
        {ui("lessonTip", lang, {
          words: lesson.words.map((w) => w.word).join(", "),
        })}
      </p>
      <button
        type="button"
        className="play-btn el-done"
        onClick={onDone}
        data-done
      >
        <span className="play-tri">✓</span>
        <span>{ui("lessonDone", lang)}</span>
      </button>
    </div>
  );
}
