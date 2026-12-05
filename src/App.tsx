import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useEffect, useRef, useState } from 'react'
import type { LevelDef } from './core/levels'
import type { SkillId } from './core/types'
import { Chat } from './screens/Chat'
import { BoxShop } from './screens/BoxShop'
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
  | { name: 'chat'; run: number }
  /** chat：聊天的奖励（"再玩一次"是再聊一次） */
  | { name: 'reward'; summary: SessionSummary; chat?: { canAgain: boolean } }
  | { name: 'stickers' }
  | { name: 'wardrobe' }
  | { name: 'parent' }
  | { name: 'pick' }

export default function App() {
  const { data, child } = useStore()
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
    // 聊天要一直听孩子说话，不放音乐
    else if (screen.name === 'parent' || screen.name === 'chat') music.setMode('off')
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
  const startChat = () => setScreen({ name: 'chat', run: ++runs.current })
  const home = () => setScreen({ name: 'home' })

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
          onDone={(summary) => setScreen({ name: 'reward', summary })}
        />
      )
    case 'chat':
      return (
        <Chat
          key={screen.run}
          onExit={home}
          onDone={(summary, canAgain) => setScreen({ name: 'reward', summary, chat: { canAgain } })}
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
              : lv
              ? startLevel(lv.stars > 0 && lv.next ? lv.next : lv.def)
              : startSession(screen.summary.focusSkill)
          }
          onHome={home}
          onMap={lv ? map : undefined}
        />
      )
    }
    case 'boxes':
      return <BoxShop onBack={home} />
    case 'map':
      return <MapScreen onBack={home} onPlayLevel={startLevel} />
    case 'wardrobe':
      return <Wardrobe onBack={home} />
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
          onStickers={() => setScreen({ name: 'stickers' })}
          onWardrobe={() => setScreen({ name: 'wardrobe' })}
          onParent={() => setScreen({ name: 'parent' })}
          onPickChild={() => setScreen({ name: 'pick' })}
        />
      )
  }
}
