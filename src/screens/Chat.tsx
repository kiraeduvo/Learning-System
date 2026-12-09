// 跟小熊用英文聊天（AI）
//
// 流程：选话题 → 小熊（Claude）说一句、问一个问题 → 自动听孩子说英文（也可以点答案的图）→ 再问 Claude → ……
// 时间到了小熊说再见，照回答的次数给星星（奖励画面跟练习一样）。
// 没听到：先只重复问题再听一次；还是没听到才告诉 AI（它会问更简单的问题）；
//         连续两次没回答就不再自动听，等孩子自己按麦克风（孩子可能走开了）。
// 切到后台会暂停（不算时间），回来按 ▶ 继续。每一句都存给家长看（家长区 → AI 聊天）。
//
// 一个聊天里的东西都放在 ref：async 的流程（说 → 听 → 问 AI）跑很久，不能用旧的 state。
// gen：每次孩子按了什么、或暂停、离开，就加 1；旧的流程看到 gen 变了就停。

import { useEffect, useRef, useState } from 'react'
import {
  CHAT_TOPIC_BY_ID,
  CHAT_TOPICS,
  chatStars,
  cleanName,
  fallbackReply,
  goodbyeReply,
  lastQuestion,
  MAX_CALLS_PER_CHAT,
  parseReply,
  systemPrompt,
  turnText,
  type ChatChoice,
  type ChatMessage,
  type ChatReply,
  type ChatTopic,
  type ChildTurn,
} from '../core/chat'
import { preschoolLevel } from '../core/dates'
import { ui } from '../core/i18n'
import type { Lang } from '../core/types'
import { addUsage, aiErrorText, chatTurn, costUsd, NO_USAGE, toAiError } from '../services/ai'
import { addUsedTime, getApiKey, saveChat, usedToday, type ChatLine } from '../services/chatStore'
import { listen, listenAvailable, stopListening } from '../services/listen'
import { sfx } from '../services/sfx'
import { speak, stopSpeaking } from '../services/speech'
import { useStore } from '../state/store'
import { StarIcon } from '../ui/art'
import { BoboPose } from '../ui/BoboPose'
import { useViewport } from '../ui/hooks'
import type { SessionSummary } from './Session'
import '../engines/speak.css'
import './chat.css'

type Phase = 'loading' | 'noKey' | 'limit' | 'pick' | 'chat'
type Status = 'thinking' | 'speaking' | 'listening' | 'waiting' | 'error' | 'paused' | 'done'

/** 今天剩下不到这么多秒就不开始新的聊天 */
const MIN_CHAT_SECONDS = 45

/** 给家长看的聊天记录里，app 帮孩子说的话 */
const APP_LINES: Record<'silent' | 'help' | 'timeUp', string> = {
  silent: '（没有回答）',
  help: '（按了「?」帮帮我）',
  timeUp: '（时间到了）',
}

/** 读出来，等读完（万一语音引擎没有回应，也不会一直卡住） */
async function say(text: string, lang: Lang, rate: number): Promise<void> {
  if (!text) return
  const guard = 3000 + (text.length * 160) / Math.max(0.5, rate)
  let timer: number | undefined
  await Promise.race([
    // 聊天不用录好的语音：小熊每一句都不一样，一下录音一下手机的声音很奇怪
    speak(text, lang, rate, { clips: false }),
    new Promise<void>((resolve) => {
      timer = window.setTimeout(resolve, guard)
    }),
  ])
  window.clearTimeout(timer)
}

export function Chat({
  onExit,
  onDone,
}: {
  onExit: () => void
  onDone: (summary: SessionSummary, canAgain: boolean) => void
}) {
  const { child, updateChild } = useStore()
  const childRef = useRef(child)
  childRef.current = child
  const { w, h } = useViewport()

  // 一个聊天用同一组设定（中途在家长区改了，下一次聊天才用）
  const [cfg] = useState(() => {
    const s = child?.settings
    const lang: Lang = s?.lang ?? 'zh'
    return {
      lang,
      rate: Math.min(s?.speechRate ?? 0.9, 0.9),
      model: s?.chatModel ?? 'claude-opus-5-5',
      minutes: s?.chatMinutes ?? 5,
      daily: s?.chatDailyMinutes ?? 15,
      helpLang: s?.chatHelp !== false && lang !== 'en' ? lang : null,
    }
  })

  const [phase, setPhaseState] = useState<Phase>('loading')
  const phaseRef = useRef<Phase>('loading')
  const setPhase = (p: Phase) => {
    phaseRef.current = p
    setPhaseState(p)
  }
  const [status, setStatusState] = useState<Status>('thinking')
  const statusRef = useRef<Status>('thinking')
  const setStatus = (s: Status) => {
    statusRef.current = s
    setStatusState(s)
  }
  const [reply, setReply] = useState<ChatReply | null>(null)
  const [heard, setHeard] = useState('')
  const [tapped, setTapped] = useState<string | null>(null)
  const [answers, setAnswers] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [errorText, setErrorText] = useState('')
  const [micBroken, setMicBroken] = useState(false)
  /** 麦克风真的开始听了 */
  const [micReady, setMicReady] = useState(false)
  const levelRef = useRef<HTMLSpanElement | null>(null)
  const setLevel = (v: number) => levelRef.current?.style.setProperty('--level', v.toFixed(2))

  const gen = useRef(0)
  const finished = useRef(false)
  const key = useRef('')
  const system = useRef('')
  const topic = useRef<ChatTopic | null>(null)
  const messages = useRef<ChatMessage[]>([])
  const lines = useRef<ChatLine[]>([])
  const current = useRef<ChatReply | null>(null)
  const pending = useRef<ChildTurn | null>(null)
  const note = useRef('')
  const answersRef = useRef(0)
  const miss = useRef(0)
  const silentStreak = useRef(0)
  const calls = useRef(0)
  const timeUpSent = useRef(false)
  const micBrokenRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)
  const usage = useRef(NO_USAGE)
  const modelUsed = useRef('')
  const flagged = useRef(false)
  const firstError = useRef('')
  const chatId = useRef('')
  const startedAt = useRef(0)
  const usedBefore = useRef(0)
  const budget = useRef(cfg.minutes * 60)
  const activeMs = useRef(0)
  const resumedAt = useRef<number | null>(null)
  const savedFinal = useRef(false)
  const persistQueue = useRef<Promise<void>>(Promise.resolve())

  const buddyName = 'Bobo'

  const activeSeconds = () => (activeMs.current + (resumedAt.current ? Date.now() - resumedAt.current : 0)) / 1000

  const stopClock = () => {
    if (resumedAt.current) {
      activeMs.current += Date.now() - resumedAt.current
      resumedAt.current = null
    }
  }

  /** 存聊天记录（一句一句存，app 被关掉也不会全部不见）；final：加上今天用掉的时间 */
  const persist = (final: boolean) => {
    persistQueue.current = persistQueue.current.then(async () => {
      const c = childRef.current
      const t = topic.current
      if (!c || !t || calls.current === 0) return
      const seconds = activeSeconds()
      if (final) {
        if (savedFinal.current) return
        savedFinal.current = true
        await addUsedTime(c.id, seconds)
      }
      const model = modelUsed.current || cfg.model
      await saveChat({
        id: chatId.current,
        childId: c.id,
        childName: c.name,
        startedAt: startedAt.current,
        durationSec: Math.round(seconds),
        topic: t,
        model,
        lines: lines.current.slice(),
        answers: answersRef.current,
        stars: chatStars(answersRef.current),
        flagged: flagged.current,
        usage: usage.current,
        costUsd: costUsd(model, usage.current),
        error: firstError.current || undefined,
      })
    })
  }

  const finish = () => {
    if (finished.current) return
    finished.current = true
    gen.current++
    abortRef.current?.abort()
    stopListening()
    stopClock()
    setStatus('done')
    persist(true)
    const c = childRef.current
    const stars = chatStars(answersRef.current)
    if (!c || stars <= 0) {
      onExit()
      return
    }
    let rewardReached: SessionSummary['rewardReached'] = null
    if (c.reward) {
      const before = c.stars - c.reward.startStars
      if (before < c.reward.goalStars && before + stars >= c.reward.goalStars)
        rewardReached = { goal: c.reward.goalStars, label: c.reward.label }
    }
    updateChild((ch) => ({ ...ch, stars: ch.stars + stars }))
    const canAgain = cfg.daily * 60 - (usedBefore.current + activeSeconds()) >= MIN_CHAT_SECONDS
    onDone({ stars, sticker: null, allCollected: false, rewardReached }, canAgain)
  }

  const micGone = () => {
    micBrokenRef.current = true
    setMicBroken(true)
    const c = childRef.current
    note.current = `(The microphone stopped working, so ${cleanName(c?.name ?? '')} can only tap now: always give two choices.)`
    setStatus('waiting')
  }

  /** 问 Claude；resend：网路断了、暂停以后再送一次同一句（不重复算回答次数） */
  const send = async (turn: ChildTurn, resend = false) => {
    const my = ++gen.current
    stopListening()
    const c = childRef.current
    if (!c || finished.current || !topic.current) return
    if (calls.current >= MAX_CALLS_PER_CHAT) {
      finish()
      return
    }
    if (!resend) {
      if (turn.kind === 'said' || turn.kind === 'tapped') {
        answersRef.current++
        setAnswers(answersRef.current)
        lines.current.push(
          turn.kind === 'said' ? { who: 'child', text: turn.text } : { who: 'child', text: turn.word, tapped: true },
        )
      } else if (turn.kind !== 'start') lines.current.push({ who: 'app', text: APP_LINES[turn.kind] })
    }
    if (turn.kind === 'timeUp') timeUpSent.current = true
    let content = turnText(turn, c.name)
    if (note.current) {
      content = `${content}\n${note.current}`
      note.current = ''
    }
    messages.current.push({ role: 'user', content })
    calls.current++
    setStatus('thinking')
    const ctrl = new AbortController()
    abortRef.current = ctrl
    try {
      const res = await chatTurn(
        { key: key.current, model: cfg.model, system: system.current, messages: messages.current.slice() },
        ctrl.signal,
      )
      usage.current = addUsage(usage.current, res.usage)
      modelUsed.current = res.model
      let r = res.refused ? null : parseReply(res.text)
      let text = res.text
      if (!r || !r.say) {
        // 被安全检查拒绝、或回答是空的：小熊自己换个话题，聊天继续
        r = turn.kind === 'timeUp' ? goodbyeReply(c.name) : fallbackReply(topic.current)
        text = JSON.stringify(r)
        lines.current.push({ who: 'app', text: res.refused ? '（Claude 没有回答这一句，小熊换了话题）' : '（回答是空的，小熊换了话题）' })
      }
      // 就算中途暂停了，历史也要完整（回来时直接说这一句）
      messages.current.push({ role: 'assistant', content: text })
      current.current = r
      if (r.flag) flagged.current = true
      lines.current.push({ who: 'buddy', text: r.say, help: r.help || undefined, flag: r.flag || undefined })
      persist(false)
      if (my !== gen.current || finished.current) return
      await present(r, my)
    } catch (e) {
      const err = toAiError(e)
      // 这一句没送到：拿掉，之后再送一次
      messages.current.pop()
      pending.current = turn
      if (err.kind === 'aborted' || my !== gen.current || finished.current) return
      const text = aiErrorText(err)
      if (!firstError.current) firstError.current = text
      lines.current.push({ who: 'app', text: `⚠️ ${text}` })
      persist(false)
      setErrorText(text)
      setStatus('error')
      void say(ui('chatOops', cfg.lang, { buddy: buddyName }), cfg.lang, cfg.rate)
    } finally {
      if (abortRef.current === ctrl) abortRef.current = null
    }
  }

  /** 小熊说话（英文 → 需要时用中文帮忙），然后听孩子说 */
  const present = async (r: ChatReply, my: number) => {
    setReply(r)
    setTapped(null)
    setStatus('speaking')
    await say(r.say, 'en', cfg.rate)
    if (my !== gen.current) return
    if (r.help && cfg.helpLang) {
      await say(r.help, cfg.helpLang, cfg.rate)
      if (my !== gen.current) return
    }
    if (r.end || timeUpSent.current) {
      finish()
      return
    }
    if (activeSeconds() >= budget.current) {
      void send({ kind: 'timeUp' })
      return
    }
    if (micBrokenRef.current || silentStreak.current >= 2) {
      setStatus('waiting')
      return
    }
    miss.current = 0
    await autoListen(my)
  }

  const heardIt = (matches: string[]) => {
    const text = matches[0].trim()
    setHeard(text)
    silentStreak.current = 0
    void send({ kind: 'said', text, alternatives: matches.slice(1, 3) })
  }

  /** 听孩子说一句（麦克风真的开了才变红色；圈圈跟着声音动） */
  const listenNow = async () => {
    setMicReady(false)
    setLevel(0)
    const out = await listen({
      lang: 'en-US',
      maxMs: 12000,
      // 小熊给的选择（dog、cat……）很可能就是孩子要说的
      hints: current.current?.choices.map((c) => c.word) ?? [],
      onReady: () => setMicReady(true),
      onLevel: setLevel,
    })
    setMicReady(false)
    setLevel(0)
    return out
  }

  const autoListen = async (my: number) => {
    setStatus('listening')
    const out = await listenNow()
    if (my !== gen.current) return
    if (out.status === 'heard') return heardIt(out.matches)
    if (out.status === 'unavailable' || out.status === 'denied') return micGone()
    if (out.status === 'cancelled') return setStatus('waiting')
    miss.current++
    if (miss.current === 1 && current.current) {
      // 没听到：只重复问题，再听一次
      setStatus('speaking')
      await say(lastQuestion(current.current.say), 'en', cfg.rate)
      if (my !== gen.current) return
      await autoListen(my)
      return
    }
    silentStreak.current++
    void send({ kind: 'silent' })
  }

  // ---------- 孩子按的按钮 ----------

  const startTopic = (t: ChatTopic) => {
    const c = childRef.current
    if (!c) return
    sfx.tap()
    topic.current = t
    system.current = systemPrompt({
      childName: c.name,
      age: preschoolLevel(c.birthYear, Date.now()),
      topic: t,
      helpLang: cfg.helpLang,
      tapOnly: micBrokenRef.current,
    })
    chatId.current = `chat${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
    startedAt.current = Date.now()
    resumedAt.current = Date.now()
    setPhase('chat')
    void speak(`${CHAT_TOPIC_BY_ID[t].en}!`, 'en', cfg.rate, { clips: false })
    void send({ kind: 'start' })
  }

  const tapMic = async () => {
    const st = statusRef.current
    if (st === 'thinking' || st === 'error' || st === 'paused' || finished.current) return
    if (st === 'listening') {
      gen.current++
      stopListening()
      setStatus('waiting')
      return
    }
    const my = ++gen.current
    stopSpeaking()
    sfx.tap()
    setStatus('listening')
    const out = await listenNow()
    if (my !== gen.current) return
    if (out.status === 'heard') return heardIt(out.matches)
    if (out.status === 'unavailable' || out.status === 'denied') return micGone()
    setStatus('waiting')
  }

  const tapChoice = (ch: ChatChoice) => {
    const st = statusRef.current
    if (st === 'thinking' || st === 'error' || st === 'paused' || finished.current) return
    gen.current++
    stopListening()
    sfx.tap()
    setTapped(ch.word)
    silentStreak.current = 0
    // 孩子点了图，也听一次那个字
    void speak(ch.word, 'en', cfg.rate, { clips: false })
    void send({ kind: 'tapped', word: ch.word })
  }

  const repeat = () => {
    const r = current.current
    if (!r || statusRef.current === 'thinking' || finished.current) return
    const my = ++gen.current
    stopListening()
    sfx.tap()
    void present(r, my)
  }

  const askHelp = () => {
    const st = statusRef.current
    if (st === 'thinking' || st === 'error' || st === 'paused' || finished.current) return
    sfx.tap()
    stopSpeaking()
    void send({ kind: 'help' })
  }

  /** 出错 / 暂停以后继续：没送到的那一句再送一次，不然把小熊最后一句再说一次 */
  const carryOn = () => {
    if (finished.current) return
    sfx.tap()
    if (!resumedAt.current) resumedAt.current = Date.now()
    const t = pending.current
    if (t) {
      pending.current = null
      void send(t, true)
    } else if (current.current) {
      const my = ++gen.current
      void present(current.current, my)
    } else void send({ kind: 'start' })
  }

  const pause = () => {
    if (phaseRef.current !== 'chat' || finished.current || statusRef.current === 'paused') return
    stopClock()
    gen.current++
    abortRef.current?.abort()
    stopListening()
    stopSpeaking()
    setStatus('paused')
  }

  const exit = () => {
    sfx.tap()
    stopSpeaking()
    if (phaseRef.current === 'chat' && answersRef.current > 0 && !finished.current) {
      finish()
      return
    }
    finished.current = true
    gen.current++
    abortRef.current?.abort()
    stopListening()
    stopClock()
    persist(true)
    onExit()
  }

  // ---------- effects ----------

  // 开始：有没有 API key、今天还可以聊多久、麦克风能不能用
  useEffect(() => {
    let alive = true
    const c = childRef.current
    if (!c) return
    void (async () => {
      const [k, used, mic] = await Promise.all([getApiKey(), usedToday(c.id), listenAvailable()])
      if (!alive) return
      usedBefore.current = used
      if (!k) {
        setPhase('noKey')
        void say(ui('chatNeedsSetup', cfg.lang), cfg.lang, cfg.rate)
        return
      }
      const left = cfg.daily * 60 - used
      if (left < MIN_CHAT_SECONDS) {
        setPhase('limit')
        void say(ui('chatDoneToday', cfg.lang), cfg.lang, cfg.rate)
        return
      }
      key.current = k
      budget.current = Math.min(cfg.minutes * 60, left)
      if (mic === 'unavailable') {
        micBrokenRef.current = true
        setMicBroken(true)
      }
      setPhase('pick')
      await say('What shall we talk about?', 'en', cfg.rate)
      if (alive && cfg.helpLang && phaseRef.current === 'pick') void say(ui('chatWhatTopic', cfg.helpLang), cfg.helpLang, cfg.rate)
    })()
    return () => {
      alive = false
    }
  }, [cfg])

  // 离开画面（返回键、回主页）：停掉、存起来
  useEffect(() => {
    // 开发模式会先卸载再装一次：装上时要设回 false
    finished.current = false
    return () => {
      gen.current++
      abortRef.current?.abort()
      stopListening()
      stopSpeaking()
      if (!finished.current) {
        finished.current = true
        stopClock()
        persist(true)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 切到后台：暂停（不算时间）
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'hidden') pause()
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 时间条；时间到了孩子又一直没回答（走开了）就结束
  useEffect(() => {
    if (phase !== 'chat') return
    const t = window.setInterval(() => {
      const sec = activeSeconds()
      setElapsed(sec)
      if (!finished.current && statusRef.current === 'waiting' && sec >= budget.current + 20) finish()
    }, 1000)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  if (!child) return null
  const landscape = w > h
  const buddySize = Math.round(landscape ? Math.min(h * 0.34, w * 0.2, 170) : Math.min(h * 0.19, w * 0.36, 170))

  const exitBtn = (
    <button type="button" className="round-btn" onClick={exit} aria-label="home" data-chat-exit>
      ⌂
    </button>
  )

  if (phase === 'loading') return <div className="screen chat" />

  if (phase === 'noKey' || phase === 'limit') {
    return (
      <div className="screen chat">
        <header className="chat-top">{exitBtn}</header>
        <div className="chat-blocked" data-chat-blocked={phase}>
          <BoboPose size={Math.min(h * 0.3, w * 0.5, 210)} pose={phase === 'noKey' ? 'think' : 'wave'} />
          <p>{ui(phase === 'noKey' ? 'chatNeedsSetup' : 'chatDoneToday', cfg.lang)}</p>
        </div>
      </div>
    )
  }

  if (phase === 'pick') {
    const tile = Math.round(landscape ? Math.min(h * 0.3, (w * 0.62) / 3.3, 150) : Math.min(w / 2.5, h / 6, 150))
    return (
      <div className={`screen chat chat-pick ${landscape ? 'landscape' : ''}`}>
        <header className="chat-top">{exitBtn}</header>
        <main className="chat-pick-main">
          <div className="chat-hello">
            <BoboPose size={buddySize} pose="wave" />
            <div className="chat-bubble">
              <p className="chat-say">What shall we talk about?</p>
              {cfg.helpLang && <p className="chat-help">{ui('chatWhatTopic', cfg.helpLang)}</p>}
            </div>
          </div>
          <div className="chat-topics" style={{ gridTemplateColumns: `repeat(${landscape ? 3 : 2}, ${tile}px)` }}>
            {CHAT_TOPICS.map((t, i) => (
              <button
                key={t.id}
                type="button"
                className="chat-topic"
                style={{ width: tile, height: tile, ['--i' as string]: i }}
                onClick={() => startTopic(t.id)}
                data-chat-topic={t.id}
              >
                <span className="chat-emoji" style={{ fontSize: tile * 0.42 }}>
                  {t.emoji}
                </span>
                <span className="chat-topic-label">{t.en}</span>
              </button>
            ))}
          </div>
        </main>
      </div>
    )
  }

  const thinking = status === 'thinking'
  const canTap = status === 'speaking' || status === 'listening' || status === 'waiting'
  const left = Math.max(0, 1 - elapsed / Math.max(1, budget.current))
  const choiceSize = Math.round(landscape ? Math.min(h * 0.27, w * 0.17, 150) : Math.min(w * 0.36, h * 0.17, 150))
  const micSize = Math.round(Math.min(110, h * 0.13, w * 0.26))
  const showChoices = reply && reply.choices.length > 0 && !thinking && status !== 'error' && status !== 'paused'

  return (
    <div className={`screen chat ${landscape ? 'landscape' : ''}`} data-chat-state={status}>
      <header className="chat-top">
        {exitBtn}
        <div className="chat-time" aria-label="time left">
          <span className={left < 0.2 ? 'low' : ''} style={{ width: `${left * 100}%` }} />
        </div>
        <div className="session-stars">
          <StarIcon size={26} />
          <span data-chat-stars>{chatStars(answers)}</span>
        </div>
      </header>

      <main className="chat-main">
        <section className="chat-stage">
          <span className={`chat-buddy ${status === 'speaking' ? 'talking' : ''}`}>
            <BoboPose
              size={buddySize}
              pose={
                status === 'error'
                  ? 'sad'
                  : thinking
                    ? 'think'
                    : tapped || heard
                      ? 'cheer'
                      : status === 'listening'
                        ? 'listen'
                        : 'happy'
              }
              talking={status === 'speaking' && !tapped && !heard}
            />
          </span>
          <div className="chat-bubble" data-chat-bubble>
            {thinking ? (
              <div className="chat-dots" aria-label="thinking">
                <i />
                <i />
                <i />
              </div>
            ) : status === 'error' ? (
              <>
                <div className="chat-emoji big">🙉</div>
                <p className="chat-say">{ui('chatOops', cfg.lang, { buddy: buddyName })}</p>
                <p className="chat-error" data-chat-error>
                  {errorText}
                </p>
              </>
            ) : status === 'paused' ? (
              <div className="chat-emoji big">⏸️</div>
            ) : (
              reply && (
                <button type="button" className="chat-bubble-btn" onClick={repeat} aria-label="say again">
                  {reply.emoji && <span className="chat-emoji big">{reply.emoji}</span>}
                  <span className="chat-say" data-chat-say>
                    {reply.say}
                  </span>
                  {reply.help && cfg.helpLang && (
                    <span className="chat-help" data-chat-help-text>
                      {reply.help}
                    </span>
                  )}
                </button>
              )
            )}
          </div>
        </section>

        <section className="chat-answer">
          {showChoices && (
            <div className="chat-choices">
              {reply.choices.map((ch, i) => (
                <button
                  key={`${ch.word}-${i}`}
                  type="button"
                  className={`chat-choice ${tapped === ch.word ? 'on' : ''}`}
                  style={{ width: choiceSize, height: choiceSize, ['--i' as string]: i }}
                  disabled={!canTap}
                  onClick={() => tapChoice(ch)}
                  data-chat-choice={ch.word}
                >
                  <span className="chat-emoji" style={{ fontSize: choiceSize * 0.42 }}>
                    {ch.emoji}
                  </span>
                  <span className="chat-choice-word">{ch.word}</span>
                </button>
              ))}
            </div>
          )}
          <p className="chat-heard" data-chat-heard={heard || undefined}>
            {heard && !thinking ? `🗣️ “${heard}”` : ' '}
          </p>
          {micBroken && <p className="chat-mic-note">{ui('micNotWorking', cfg.lang)}</p>}
          <div className="chat-controls">
            {status === 'error' || status === 'paused' ? (
              <button
                type="button"
                className="chat-go"
                onClick={carryOn}
                aria-label={ui('chatContinue', cfg.lang)}
                data-chat-continue={status}
              >
                {status === 'error' ? '🔄' : '▶'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="speak-listen"
                  onClick={repeat}
                  disabled={!reply || thinking}
                  aria-label="say again"
                  data-chat-repeat
                >
                  🔁
                </button>
                {micBroken ? (
                  reply && reply.choices.length === 0 ? (
                    <button
                      type="button"
                      className="chat-go"
                      disabled={!canTap}
                      onClick={() => tapChoice({ word: 'OK', emoji: '👍' })}
                      data-chat-ok
                    >
                      👍
                    </button>
                  ) : (
                    <span className="speak-next-space" />
                  )
                ) : (
                  <span
                    className={`speak-mic-wrap ${status === 'listening' && micReady ? 'live' : ''}`}
                    style={{ width: micSize, height: micSize }}
                  >
                    <span className="speak-level" ref={levelRef} aria-hidden="true" />
                    <button
                      type="button"
                      className={`speak-mic chat-mic ${status === 'listening' ? (micReady ? 'listening' : 'waiting') : ''}`}
                      style={{ width: micSize, height: micSize, fontSize: micSize * 0.46 }}
                      disabled={thinking}
                      onClick={() => void tapMic()}
                      aria-label="talk"
                      data-chat-mic
                    >
                      🎤
                    </button>
                  </span>
                )}
                <button
                  type="button"
                  className="speak-listen chat-help-btn"
                  onClick={askHelp}
                  disabled={thinking || !reply}
                  aria-label="help"
                  data-chat-help
                >
                  ?
                </button>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  )
}
