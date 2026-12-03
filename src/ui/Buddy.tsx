// 主角：孩子选的角色（小熊、小兔、小鸡、小猫）＋装扮。主页、练习、奖励画面都用它。
// （先放一个简单可用的版本；完整版由负责这个功能的 agent 完成：四个角色都有表情、画上装扮）

import type { AvatarId, Outfit } from '../core/types'
import { Avatar, Mascot, type Mood } from './art'

export function Buddy({
  character,
  outfit,
  mood = 'happy',
  size,
}: {
  character: AvatarId
  outfit: Outfit
  mood?: Mood
  size: number
}) {
  void outfit
  if (character === 'bear') return <Mascot size={size} mood={mood} />
  return <Avatar id={character} size={size} />
}
