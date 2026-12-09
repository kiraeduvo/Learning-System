// 核心类型：技能、题目、孩子资料

export type Lang = 'zh' | 'ms' | 'en'

export type SkillId =
  | 'count5'
  | 'count10'
  | 'numeral5'
  | 'numeral10'
  | 'moreLess'
  | 'size'
  | 'shapes'
  | 'sortColor'
  | 'sortShape'
  | 'pattern'
  | 'trace'
  | 'orderSize'
  | 'orderNumber'
  | 'matchNumber'
  | 'position'
  | 'addition'
  | 'subtraction'
  | 'addition20'
  | 'subtraction20'
  | 'engWords'
  | 'engColors'
  | 'engNumbers'
  | 'engAnimals'
  | 'engFruits'
  | 'engFood'
  | 'engVehicles'
  | 'engSports'
  | 'engBody'
  | 'engThings'
  | 'engNature'
  | 'engArticles'
  | 'engPronouns'
  | 'engLetters'
  | 'engPhonics'
  | 'money'
  | 'clock'
  | 'solids'

export type Difficulty = 1 | 2 | 3

/** 科目：数学、英文 */
export type Subject = 'math' | 'english'

export type ObjectKind =
  | 'apple'
  | 'fish'
  | 'star'
  | 'ball'
  | 'car'
  | 'duck'
  | 'flower'
  | 'balloon'
  | 'cat'

export type ShapeKind = 'circle' | 'triangle' | 'square' | 'rectangle'

/** 立体形状 */
export type SolidKind = 'sphere' | 'cube' | 'cylinder' | 'cone' | 'cuboid'

/** 位置（Kedudukan）：在参考的东西的哪里 */
export type Position = 'on' | 'under' | 'in' | 'outside' | 'nextTo' | 'front' | 'behind'

/** 位置题里当作参考的东西 */
export type RefKind = 'box' | 'table' | 'basket'

export type ColorName = 'red' | 'blue' | 'yellow' | 'green' | 'purple' | 'orange' | 'pink'

/** 画面上的一个东西：物件或形状，可以换颜色、大小 */
export interface Item {
  kind: ObjectKind | ShapeKind
  color?: ColorName
  /** 1 = 正常大小 */
  scale?: number
  /** 旋转角度（形状用） */
  rotate?: number
}

/** 要读出来的题目：文字 key + 参数，三种语言各自组合 */
export type Prompt =
  | { key: 'countHowMany'; kind: ObjectKind }
  | { key: 'findNumber'; n: number }
  | { key: 'whichMore' }
  | { key: 'whichLess' }
  | { key: 'whichBigger' }
  | { key: 'whichSmaller' }
  | { key: 'whichBiggest' }
  | { key: 'whichSmallest' }
  | { key: 'findShape'; shape: ShapeKind }
  /** 哪一个是 5 令吉？ */
  | { key: 'findMoney'; amount: number }
  /** 找出圆柱体 */
  | { key: 'findSolid'; solid: SolidKind }
  /** 哪一个钟是 3 点（半）？ */
  | { key: 'findClock'; hour: number; minute: 0 | 30 }
  | { key: 'sortByColor' }
  | { key: 'sortByShape' }
  | { key: 'whatNext' }
  | { key: 'traceNumber'; n: number }
  | { key: 'orderSmallToBig' }
  | { key: 'orderBigToSmall' }
  | { key: 'orderNumbers' }
  | { key: 'missingNumber' }
  | { key: 'missingNumbers' }
  | { key: 'matchNumbers' }
  | { key: 'whereIs'; pos: Position; kind: ObjectKind; ref: RefKind }
  | { key: 'putIt'; pos: Position; kind: ObjectKind; ref: RefKind }
  | { key: 'addStory'; a: number; b: number; kind: ObjectKind }
  | { key: 'subStory'; a: number; b: number; kind: ObjectKind }
  | { key: 'addEquation'; a: number; b: number }
  | { key: 'subEquation'; a: number; b: number }
  | { key: 'enRepeat'; model: string; word: string }
  | { key: 'enWhatIs' }
  | { key: 'enWhatColour' }
  | { key: 'enHowMany'; kind: ObjectKind }
  /** 听了以后点图：Where is the dog? / Where are the noodles?（are）/ Which one is football?（which） */
  | { key: 'enFind'; word: string; how?: 'which' | 'are' }
  | { key: 'enWhatSport' }
  /** 英文的一句话（文法题：A apple, or an apple? / Where is he?） */
  | { key: 'enSay'; text: string }

export interface BaseQuestion {
  skill: SkillId
  difficulty: Difficulty
  /** 用来避免同一题重复出现 */
  signature: string
  prompt: Prompt
  /** 题目要用哪一种语言读（英文课永远用英文读）；没有就用孩子设定的语言 */
  voiceLang?: Lang
}

export interface CountQuestion extends BaseQuestion {
  engine: 'count'
  item: Item
  count: number
  options: number[]
  /** 数字下面加圆点提示（给还不认识数字的孩子） */
  showDots: boolean
  /** 排成整齐的两行（像十格框），或者散开 */
  layout: 'rows' | 'scatter'
}

export type ChoiceOption =
  | { type: 'numeral'; value: number }
  | { type: 'item'; item: Item }
  | { type: 'group'; item: Item; count: number }
  /** 钱：一张或一叠钞票（令吉） */
  | { type: 'money'; notes: number[] }
  /** 时钟 */
  | { type: 'clock'; hour: number; minute: 0 | 30 }
  /** 立体形状（画出来的） */
  | { type: 'solid'; solid: SolidKind; color: ColorName }
  /** 生活里的东西（emoji） */
  | { type: 'thing'; emoji: string }

export interface ChoiceQuestion extends BaseQuestion {
  engine: 'choice'
  /** 规律题：先显示一排东西，最后一格是问号 */
  sequence?: Item[]
  options: ChoiceOption[]
  answerIndex: number
}

export type SortBinLabel = { type: 'color'; color: ColorName } | { type: 'shape'; shape: ShapeKind }

export interface SortQuestion extends BaseQuestion {
  engine: 'sort'
  bins: SortBinLabel[]
  items: { item: Item; bin: number }[]
}

export interface TraceQuestion extends BaseQuestion {
  engine: 'trace'
  digit: number
}

// 每个新游戏的题目类型放在自己的文件里（多个 agent 可以同时做不同的游戏）
export type { OrderItem, OrderQuestion } from './games/order'
export type { MatchQuestion } from './games/match'
export type { PositionQuestion } from './games/position'
export type { ArithQuestion } from './games/arith'
export type { SpeakQuestion } from './games/english'
import type { OrderQuestion } from './games/order'
import type { MatchQuestion } from './games/match'
import type { PositionQuestion } from './games/position'
import type { ArithQuestion } from './games/arith'
import type { SpeakQuestion } from './games/english'

export type Question =
  | CountQuestion
  | ChoiceQuestion
  | SortQuestion
  | TraceQuestion
  | OrderQuestion
  | MatchQuestion
  | PositionQuestion
  | ArithQuestion
  | SpeakQuestion

/** 每一题做完的结果。score：1 = 第一次就对，0.5 = 错一次，0 = 错很多次 */
export interface QuestionResult {
  skill: SkillId
  score: number
  firstTry: boolean
}

export interface SkillProgress {
  attempts: number
  firstTryCorrect: number
  /** 掌握度 0–1（指数移动平均） */
  score: number
  difficulty: Difficulty
  /** 连续第一次就答对 */
  streak: number
  /** 连续答错 */
  wrongStreak: number
  lastPracticed: number
}

export interface SessionLog {
  /** YYYY-MM-DD（本地时间） */
  date: string
  startedAt: number
  durationSec: number
  questions: number
  firstTryCorrect: number
  skills: SkillId[]
  /** 练习 / 闯关 / 故事 / 小游戏（旧的记录没有 = 练习） */
  kind?: 'practice' | 'level' | 'story' | 'game' | 'lesson'
  /** 每个游戏：做了几题、第一次就对几题（每周报告用；旧的记录没有） */
  bySkill?: Partial<Record<SkillId, [questions: number, firstTry: number]>>
}

export interface ChildSettings {
  lang: Lang
  questionsPerSession: number
  /** 每天最多几次，0 = 不限 */
  dailySessionLimit: number
  speechRate: number
  sound: boolean
  unlockAll: boolean
  /** 主页现在选的科目 */
  subject: Subject
  /** 背景音乐（儿歌） */
  music: boolean
  /** 练习的时候也小声播放 */
  musicInGames: boolean
  /** 音乐音量 0–1 */
  musicVolume: number
  /** AI 聊天用哪个模型 */
  chatModel: ChatModel
  /** 每次聊几分钟 */
  chatMinutes: number
  /** 每天最多聊几分钟 */
  chatDailyMinutes: number
  /** 听不懂时用孩子的语言（中文 / 马来文）帮忙 */
  chatHelp: boolean
  /** 英文课用录好的自然语音（关掉就全部用手机的语音） */
  naturalVoice: boolean
  /** 英文用手机的哪一个语音（名字；null = 手机默认的） */
  enVoice: string | null
  /** 英文要孩子开口说（用麦克风）；关掉的话英文全部是听了以后点图 */
  speakEnglish: boolean
}

/** AI 聊天的模型（Claude） */
export type ChatModel = 'claude-opus-5-5' | 'claude-sonnet-5-5' | 'claude-haiku-5-5'

export interface RewardGoal {
  goalStars: number
  label: string
  /** 设定目标时的星星数，从这里开始算 */
  startStars: number
}

export type AvatarId = 'bear' | 'bunny' | 'chick' | 'cat'

/** 主角的装扮：每个位置放一件（物品的 id），null = 没有 */
export interface Outfit {
  hat: string | null
  glasses: string | null
  neck: string | null
}

export interface ChildProfile {
  id: string
  name: string
  birthYear: number
  /** 主角（也是头像） */
  avatar: AvatarId
  /** 主角的装扮 */
  outfit: Outfit
  settings: ChildSettings
  reward: RewardGoal | null
  stars: number
  stickers: string[]
  progress: Partial<Record<SkillId, SkillProgress>>
  sessions: SessionLog[]
  /** 闯关地图：每一关最好的星星（1–3；没有 = 还没过） */
  levels: Record<string, number>
  /** 金币（开盲盒用） */
  coins: number
  /** 盲盒开到的小动物 */
  collection: string[]
  /** 每日打卡：盖过章的日子（YYYY-MM-DD，排好） */
  checkins: string[]
  /** Bobo 的经验（等级从这里算） */
  xp: number
}

export interface AppData {
  version: 1
  activeChildId: string | null
  children: ChildProfile[]
}
