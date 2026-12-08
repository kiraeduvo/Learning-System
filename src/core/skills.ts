// 技能地图：学前数学（Matematik Awal）
//
// 分类参考 KSPK / KP2027 学前课纲的 Matematik Awal：
//   Pranombor（数前概念）、Konsep Nombor（数的概念）、Bentuk dan Ruang（形状与空间）
// 注意：建议年龄是大概的，官方 Standard Pembelajaran 编号还没有对照官方 DSKP 文件，之后补上。

import type { SkillId, Subject } from './types'

export type Strand = 'pranombor' | 'konsepNombor' | 'operasiNombor' | 'bentukRuang' | 'english'

export interface SkillDef {
  id: SkillId
  strand: Strand
  /** 建议年龄（马来西亚学前按出生年份分 4+、5+、6+） */
  age: 4 | 5 | 6
  /** 要先学到一定程度才会开放 */
  prerequisites: SkillId[]
  /** 家长区显示的名字 */
  nameZh: string
  /** 主页游戏图示 */
  icon:
    | 'count'
    | 'numeral'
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
  /** 每次练习最多出几题（比较花时间的题型） */
  maxPerSession?: number
  /** 科目（没写是数学） */
  subject?: Subject
}

export const STRAND_NAMES: Record<Strand, { zh: string; ms: string }> = {
  pranombor: { zh: '数前概念', ms: 'Pranombor' },
  konsepNombor: { zh: '数的概念', ms: 'Konsep Nombor' },
  operasiNombor: { zh: '加减法', ms: 'Operasi Nombor' },
  bentukRuang: { zh: '形状与空间', ms: 'Bentuk dan Ruang' },
  english: { zh: '英文口语', ms: 'Bahasa Inggeris' },
}

export const SKILLS: SkillDef[] = [
  { id: 'count5', strand: 'konsepNombor', age: 4, prerequisites: [], nameZh: '数数 1–5', icon: 'count' },
  { id: 'size', strand: 'pranombor', age: 4, prerequisites: [], nameZh: '比大小', icon: 'size' },
  { id: 'shapes', strand: 'bentukRuang', age: 4, prerequisites: [], nameZh: '认识形状', icon: 'shapes' },
  {
    id: 'sortColor',
    strand: 'pranombor',
    age: 4,
    prerequisites: [],
    nameZh: '按颜色分类',
    icon: 'sortColor',
    maxPerSession: 2,
  },
  { id: 'numeral5', strand: 'konsepNombor', age: 4, prerequisites: ['count5'], nameZh: '认数字 1–5', icon: 'numeral' },
  { id: 'moreLess', strand: 'pranombor', age: 4, prerequisites: ['count5'], nameZh: '比多少', icon: 'moreLess' },
  {
    id: 'sortShape',
    strand: 'pranombor',
    age: 4,
    prerequisites: ['shapes'],
    nameZh: '按形状分类',
    icon: 'sortShape',
    maxPerSession: 2,
  },
  { id: 'pattern', strand: 'pranombor', age: 4, prerequisites: ['sortColor'], nameZh: '找规律', icon: 'pattern' },
  {
    id: 'orderSize',
    strand: 'pranombor',
    age: 4,
    prerequisites: ['size'],
    nameZh: '从小排到大',
    icon: 'orderSize',
    maxPerSession: 3,
  },
  {
    id: 'orderNumber',
    strand: 'konsepNombor',
    age: 4,
    prerequisites: ['numeral5'],
    nameZh: '数字排顺序',
    icon: 'orderNumber',
    maxPerSession: 3,
  },
  {
    id: 'matchNumber',
    strand: 'konsepNombor',
    age: 4,
    prerequisites: ['numeral5'],
    nameZh: '数字配对',
    icon: 'matchNumber',
    maxPerSession: 3,
  },
  { id: 'position', strand: 'bentukRuang', age: 4, prerequisites: [], nameZh: '位置：上下里外', icon: 'position' },
  {
    id: 'addition',
    strand: 'operasiNombor',
    age: 5,
    prerequisites: ['numeral5'],
    nameZh: '加法（10 以内）',
    icon: 'addition',
  },
  {
    id: 'subtraction',
    strand: 'operasiNombor',
    age: 5,
    prerequisites: ['addition'],
    nameZh: '减法（10 以内）',
    icon: 'subtraction',
  },
  {
    id: 'addition20',
    strand: 'operasiNombor',
    age: 5,
    prerequisites: ['addition'],
    nameZh: '加法（20 以内）',
    icon: 'addition20',
  },
  {
    id: 'subtraction20',
    strand: 'operasiNombor',
    age: 5,
    prerequisites: ['subtraction', 'addition20'],
    nameZh: '减法（20 以内）',
    icon: 'subtraction20',
  },
  { id: 'solids', strand: 'bentukRuang', age: 5, prerequisites: ['shapes'], nameZh: '立体形状', icon: 'solids' },
  { id: 'money', strand: 'konsepNombor', age: 5, prerequisites: ['numeral5'], nameZh: '认识钱（令吉）', icon: 'money' },
  { id: 'clock', strand: 'konsepNombor', age: 5, prerequisites: ['numeral10'], nameZh: '看时钟', icon: 'clock' },
  { id: 'count10', strand: 'konsepNombor', age: 5, prerequisites: ['count5'], nameZh: '数数 1–10', icon: 'count' },
  {
    id: 'numeral10',
    strand: 'konsepNombor',
    age: 5,
    prerequisites: ['numeral5', 'count10'],
    nameZh: '认数字 1–10',
    icon: 'numeral',
  },
  {
    id: 'trace',
    strand: 'konsepNombor',
    age: 5,
    prerequisites: ['numeral5'],
    nameZh: '描数字',
    icon: 'trace',
    maxPerSession: 2,
  },
  // 英文口语（看图说英文）
  {
    id: 'engWords',
    strand: 'english',
    age: 4,
    prerequisites: [],
    nameZh: '英文：说出东西',
    icon: 'engWords',
    subject: 'english',
  },
  {
    id: 'engColors',
    strand: 'english',
    age: 4,
    prerequisites: ['engWords'],
    nameZh: '英文：颜色',
    icon: 'engColors',
    subject: 'english',
  },
  {
    id: 'engNumbers',
    strand: 'english',
    age: 4,
    prerequisites: ['engWords'],
    nameZh: '英文：数字',
    icon: 'engNumbers',
    subject: 'english',
  },
  // 英文主题（更多单字，用 emoji 当图）
  { id: 'engAnimals', strand: 'english', age: 4, prerequisites: [], nameZh: '英文：动物', icon: 'engAnimals', subject: 'english' },
  { id: 'engFruits', strand: 'english', age: 4, prerequisites: ['engAnimals'], nameZh: '英文：水果', icon: 'engFruits', subject: 'english' },
  { id: 'engFood', strand: 'english', age: 4, prerequisites: ['engAnimals'], nameZh: '英文：食物', icon: 'engFood', subject: 'english' },
  { id: 'engVehicles', strand: 'english', age: 4, prerequisites: ['engAnimals'], nameZh: '英文：交通工具', icon: 'engVehicles', subject: 'english' },
  { id: 'engSports', strand: 'english', age: 4, prerequisites: ['engVehicles'], nameZh: '英文：运动', icon: 'engSports', subject: 'english' },
  { id: 'engBody', strand: 'english', age: 4, prerequisites: ['engAnimals'], nameZh: '英文：身体', icon: 'engBody', subject: 'english' },
  { id: 'engThings', strand: 'english', age: 4, prerequisites: ['engFood'], nameZh: '英文：日常东西', icon: 'engThings', subject: 'english' },
  { id: 'engNature', strand: 'english', age: 4, prerequisites: ['engThings'], nameZh: '英文：大自然', icon: 'engNature', subject: 'english' },
  // 英文文法（听了以后点图）
  { id: 'engArticles', strand: 'english', age: 4, prerequisites: ['engAnimals'], nameZh: '英文：a / an / the', icon: 'engArticles', subject: 'english' },
  { id: 'engPronouns', strand: 'english', age: 4, prerequisites: ['engAnimals'], nameZh: '英文：he / she / they…', icon: 'engPronouns', subject: 'english' },
  // 英文字母（听了以后点）
  { id: 'engLetters', strand: 'english', age: 4, prerequisites: [], nameZh: '英文：字母 ABC', icon: 'engLetters', subject: 'english' },
  { id: 'engPhonics', strand: 'english', age: 4, prerequisites: ['engLetters'], nameZh: '英文：开头的字母', icon: 'engPhonics', subject: 'english' },
]

/** 这个技能是哪一科 */
export function skillSubject(def: SkillDef): Subject {
  return def.subject ?? 'math'
}

export const SKILL_BY_ID: Record<SkillId, SkillDef> = Object.fromEntries(SKILLS.map((s) => [s.id, s])) as Record<
  SkillId,
  SkillDef
>
