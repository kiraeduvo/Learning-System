import { xpGain, type XpKind } from './core/xp'
import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useEffect, useRef, useState } from 'react'
import { stampToday } from './core/checkin'
import type { LevelDef } from './core/levels'
import { Checkin } from './screens/Checkin'
import { LESSON_BY_ID, type Lesson } from './core/lessons'
import { LessonList, LessonPlayer } from './screens/LessonPlayer'
import { Songs } from './screens/Songs'
import { EN_LESSON_BY_ID, type EnLesson } from './core/enLessons'
import { EnLessonPlayer } from './screens/EnLessonPlayer'
import type { SkillId } from './core/types'
import { Chat } from './screens/Chat'
import { STORY_BY_ID, type Story } from './core/stories'
import { BoxShop } from './screens/BoxShop'
import { StoryList } from './screens/StoryList'
import { BalloonGame, MemoryGame, MiniGameList, RaceGame } from './screens/MiniGames'
import type { MiniGameId } from './core/minigames'
import { StoryPlayer } from './screens/StoryPlayer'
import { Home } from './screens/Home'
import { MapScreen } from './screens/MapScreen'
import { Parent } from './screens/Parent'
import { PickChild } from './screens/PickChild'
import { Reward } from './screens/Reward'
import { Session, type SessionSummary } from './screens/Session'
import { Setup } from './screens/Setup'
import { Stickers } from './screens/Stickers'
import { Wardrobe } from './screens/Wardrobe'
import { music } from './services/music'
import { configureVoice, stopSpeaking } from './services/speech'
import { useStore } from './state/store'

type Screen =
  | { name: 'home' }
  | { name: 'session'; focusSkill?: SkillId; level?: LevelDef; run: number }
  | { name: 'map' }
  | { name: 'boxes' }
  | { name: 'stories' }
  | { name: 'minigames' }
  | { name: 'minigame'; id: MiniGameId; run: number }
  | { name: 'story'; story: Story; run: number }
  | { name: 'chat'; run: number }
  /** chat：聊天的奖励（"再玩一次"是再聊一次） */
  | { name: 'reward'; summary: SessionSummary; chat?: { canAgain: boolean } }
  | { name: 'checkin' }
  | { name: 'lessons' }
  | { name: 'songs' }
  | { name: 'enlesson'; lesson: EnLesson; run: number }
  | { name: 'lesson'; lesson: Lesson; run: number }
  | { name: 'stickers' }
  | { name: 'wardrobe' }
  | { name: 'parent' }
  | { name: 'pick' }

/** 这一次是哪一种（加经验用） */
function xpKindOf(s: SessionSummary, chat: boolean): XpKind {
  if (chat) return 'chat'
  if (s.enLesson) return 'enLesson'
  if (s.lesson) return 'lesson'
  if (s.story) return 'story'
  if (s.minigame) return 'game'
  return s.level ? 'level' : 'practice'
}

export default function App() {
  const { data, child, updateChild } = useStore()
  const [screen, setScreen] = useState<Screen>(() => (data.children.length > 1 ? { name: 'pick' } : { name: 'home' }))
  const runs = useRef(0)
  const screenRef = useRef(screen)
  screenRef.current = screen

  // 背景音乐：主页这些画面正常播，练习时小声（或不播），家长区、第一次设定不播
  const settings = child?.settings
  useEffect(() => {
    music.configure({ enabled: settings?.music ?? false, volume: settings?.musicVolume ?? 0.3 })
  }, [settings?.music, settings?.musicVolume])
  // 英文的语音：录好的自然语音、手机的哪一个语音
  useEffect(() => {
    configureVoice({ natural: settings?.naturalVoice ?? true, enVoice: settings?.enVoice ?? null })
  }, [settings?.naturalVoice, settings?.enVoice])
  useEffect(() => {
    if (!settings) music.setMode('off')
    else if (screen.name === 'session') music.setMode(settings.musicInGames ? 'game' : 'off')
    // 聊天要一直听孩子说话，不放音乐；儿歌自己唱
    else if (screen.name === 'parent' || screen.name === 'chat' || screen.name === 'songs') music.setMode('off')
    else if (screen.name === 'map') music.setMode('map')
    else if (screen.name === 'stories' || screen.name === 'story') music.setMode('story')
    else if (screen.name === 'minigame' || screen.name === 'lesson' || screen.name === 'enlesson') music.setMode('game')
    else music.setMode('menu')
  }, [screen.name, settings])

  // Android 返回键：回主页；在主页就把 app 放到后台（不会关掉，也不会丢资料）
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const sub = CapApp.addListener('backButton', () => {
      const s = screenRef.current
      if (s.name === 'home') void CapApp.minimizeApp()
      else {
        stopSpeaking()
        // 闯关的时候回地图
        const fromLevel = (s.name === 'session' && s.level) || (s.name === 'reward' && s.summary.level)
        setScreen(fromLevel ? { name: 'map' } : { name: 'home' })
      }
    })
    return () => {
      void sub.then((s) => s.remove())
    }
  }, [])

  if (!child) return <Setup />

  const startSession = (focusSkill?: SkillId) => setScreen({ name: 'session', focusSkill, run: ++runs.current })
  const startLevel = (level: LevelDef) => setScreen({ name: 'session', level, run: ++runs.current })
  const map = () => setScreen({ name: 'map' })
  const startMiniGame = (id: MiniGameId) => setScreen({ name: 'minigame', id, run: ++runs.current })
  const startStory = (story: Story) => setScreen({ name: 'story', story, run: ++runs.current })
  const startLesson = (lesson: Lesson) => setScreen({ name: 'lesson', lesson, run: ++runs.current })
  const startEnLesson = (lesson: EnLesson) => setScreen({ name: 'enlesson', lesson, run: ++runs.current })
  const startChat = () => setScreen({ name: 'chat', run: ++runs.current })
  const home = () => setScreen({ name: 'home' })
  /** 玩完：今天第一次的话盖章（连续满 7 天送金币），再到奖励画面 */
  const toReward = (summary: SessionSummary, chat?: { canAgain: boolean }) => {
    const now = Date.now()
    const stamp = child ? stampToday(child, now).stamp : null
    if (stamp) updateChild((c) => stampToday(c, now).child)
    const gained = xpGain(xpKindOf(summary, !!chat), summary.stars)
    const before = child?.xp ?? 0
    updateChild((c) => ({ ...c, xp: c.xp + gained }))
    setScreen({ name: 'reward', summary: { ...summary, ...(stamp ? { stamp } : {}), xp: { gained, before } }, chat })
  }

  switch (screen.name) {
    case 'pick':
      return <PickChild onPicked={home} />
    case 'session':
      return (
        <Session
          key={screen.run}
          focusSkill={screen.focusSkill}
          level={screen.level}
          onExit={screen.level ? map : home}
          onDone={(summary) => toReward(summary)}
        />
      )
    case 'chat':
      return (
        <Chat
          key={screen.run}
          onExit={home}
          onDone={(summary, canAgain) => toReward(summary, { canAgain })}
        />
      )
    case 'reward': {
      const lv = screen.summary.level
      return (
        <Reward
          summary={screen.summary}
          canAgain={screen.chat?.canAgain}
          onAgain={() =>
            screen.chat
              ? startChat()
              : screen.summary.minigame
              ? startMiniGame(screen.summary.minigame)
              : screen.summary.enLesson && EN_LESSON_BY_ID[screen.summary.enLesson]
              ? startEnLesson(EN_LESSON_BY_ID[screen.summary.enLesson])
              : screen.summary.lesson && LESSON_BY_ID[screen.summary.lesson]
              ? startLesson(LESSON_BY_ID[screen.summary.lesson])
              : screen.summary.story && STORY_BY_ID[screen.summary.story]
              ? startStory(STORY_BY_ID[screen.summary.story])
              : lv
              ? startLevel(lv.stars > 0 && lv.next ? lv.next : lv.def)
              : startSession(screen.summary.focusSkill)
          }
          onHome={home}
          onMap={lv ? map : undefined}
        />
      )
    }
    case 'minigames':
      return <MiniGameList onBack={home} onPick={startMiniGame} />
    case 'minigame': {
      const Game = screen.id === 'memory' ? MemoryGame : screen.id === 'race' ? RaceGame : BalloonGame
      return (
        <Game
          key={screen.run}
          onExit={() => setScreen({ name: 'minigames' })}
          onDone={(summary) => toReward(summary)}
        />
      )
    }
    case 'stories':
      return <StoryList onBack={home} onPick={startStory} />
    case 'story':
      return (
        <StoryPlayer
          key={screen.run}
          story={screen.story}
          onExit={() => setScreen({ name: 'stories' })}
          onDone={(summary) => toReward(summary)}
        />
      )
    case 'boxes':
      return <BoxShop onBack={home} />
    case 'map':
      return <MapScreen onBack={home} onPlayLevel={startLevel} />
    case 'wardrobe':
      return <Wardrobe onBack={home} />
    case 'songs':
      return <Songs onBack={home} />
    case 'lessons':
      return <LessonList onBack={home} onPick={startLesson} onPickEn={startEnLesson} />
    case 'enlesson':
      return (
        <EnLessonPlayer
          key={screen.run}
          lesson={screen.lesson}
          onExit={() => setScreen({ name: 'lessons' })}
          onDone={(summary) => toReward(summary)}
        />
      )
    case 'lesson':
      return (
        <LessonPlayer
          key={screen.run}
          lesson={screen.lesson}
          onExit={() => setScreen({ name: 'lessons' })}
          onDone={(summary) => toReward(summary)}
        />
      )
    case 'checkin':
      return <Checkin onBack={home} />
    case 'stickers':
      return <Stickers onBack={home} />
    case 'parent':
      return <Parent onBack={home} />
    default:
      return (
        <Home
          onPlay={startSession}
          onChat={startChat}
          onMap={map}
          onBoxes={() => setScreen({ name: 'boxes' })}
          onStories={() => setScreen({ name: 'stories' })}
          onMiniGames={() => setScreen({ name: 'minigames' })}
          onStickers={() => setScreen({ name: 'stickers' })}
          onCheckin={() => setScreen({ name: 'checkin' })}
          onLessons={() => setScreen({ name: 'lessons' })}
          onSongs={() => setScreen({ name: 'songs' })}
          onLevel={startLevel}
          onWardrobe={() => setScreen({ name: 'wardrobe' })}
          onParent={() => setScreen({ name: 'parent' })}
          onPickChild={() => setScreen({ name: 'pick' })}
        />
      )
  }
}
