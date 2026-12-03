// 主角：孩子选的角色（小熊、小兔、小鸡、小猫）＋装扮。主页、练习、奖励、衣柜都用它。
//
// 座标：每个角色的头都差不多是"标准的头"（中心 60,62、半径 45），
// 画布比头大一圈（viewBox -10 -14 140 140），上面留位置给帽子、下面留位置给领结。
// 从后面画到前面：
//   脖子上的东西（绕到脖子后面的部分）→ 耳朵 → 头和脸 → 脖子上的东西 → 眼镜 → 帽子
//   → （有些帽子）从帽子穿出来的耳朵 → 帽檐靠近我们的那一半

import { useId, type ReactElement } from 'react'
import { wornItem } from '../core/outfits'
import type { AvatarId, Outfit } from '../core/types'
import type { Mood } from './art'
import { earsFor, ITEM_ART, type ItemArtDef } from './outfitArt'

const INK = '#2B2B2B'
const MOUTH = '#3A2A20'
const OPEN = '#B5473A'
const TONGUE = '#FF8FA3'
const CHEEK = '#FF8FA3'

export const BUDDY_VIEWBOX = '-10 -14 140 140'

/** 东西在这个角色身上的位置：标准的头上的那一点 → (x, y)，再放大 k 倍 */
interface Place {
  x: number
  y: number
  k: number
}

interface Look {
  /** 头的形状（椭圆）。耳朵从帽子穿出来时，只画头外面的部分 */
  head: { cx: number; cy: number; rx: number; ry: number }
  /** 头顶、眼睛、下巴在哪里（标准的头：60,17 / 60,56 / 60,107） */
  hat: Place
  glasses: Place
  neck: Place
  /** 头后面的东西：耳朵（小鸡是头上的毛） */
  ears: ReactElement
  /** 戴帽子时耳朵可不可以从帽子穿出来；不行的话（小鸡头上的毛）戴帽子就不画 */
  earsCanPoke: boolean
  face: (mood: Mood) => ReactElement
}

const STD_Y = { hat: 17, glasses: 56, neck: 107 } as const

/** 眼睛：想一想的时候闭起来 */
function eyes(mood: Mood, y: number, shape: 'round' | 'oval' = 'round') {
  if (mood === 'think')
    return (
      <path
        d={`M37.5 ${y - 1}q6.5 5 13 0M69.5 ${y - 1}q6.5 5 13 0`}
        stroke={INK}
        strokeWidth="4.2"
        fill="none"
        strokeLinecap="round"
      />
    )
  const ry = shape === 'oval' ? 6.8 : 6.1
  const rx = shape === 'oval' ? 5.6 : 6.1
  return (
    <>
      <ellipse cx="44" cy={y} rx={rx} ry={ry} fill={INK} />
      <ellipse cx="76" cy={y} rx={rx} ry={ry} fill={INK} />
      <circle cx="46.2" cy={y - 2.3} r="2.1" fill="#fff" />
      <circle cx="78.2" cy={y - 2.3} r="2.1" fill="#fff" />
      {mood === 'cheer' && (
        <>
          <circle cx="42" cy={y + 2.6} r="1.1" fill="#fff" />
          <circle cx="74" cy={y + 2.6} r="1.1" fill="#fff" />
        </>
      )}
    </>
  )
}

function cheeks(y: number, lx = 33, rx = 87, r = 6.2) {
  return (
    <>
      <circle cx={lx} cy={y} r={r} fill={CHEEK} opacity="0.5" />
      <circle cx={rx} cy={y} r={r} fill={CHEEK} opacity="0.5" />
    </>
  )
}

// ---------- 四个角色 ----------

const BEAR: Look = {
  head: { cx: 60, cy: 62, rx: 45, ry: 45 },
  hat: { x: 60, y: 17, k: 1 },
  glasses: { x: 60, y: 56, k: 1 },
  neck: { x: 60, y: 107, k: 1 },
  earsCanPoke: true,
  ears: (
    <>
      <circle cx="26" cy="28" r="16.5" fill="#C98B5A" />
      <circle cx="94" cy="28" r="16.5" fill="#C98B5A" />
      <circle cx="26" cy="28" r="8" fill="#F2C9A0" />
      <circle cx="94" cy="28" r="8" fill="#F2C9A0" />
    </>
  ),
  face: (mood) => (
    <>
      <circle cx="60" cy="62" r="45" fill="#D99A66" />
      <ellipse cx="60" cy="81" rx="23" ry="17" fill="#F6D7B5" />
      {eyes(mood, 56)}
      <ellipse cx="60" cy="72.5" rx="8" ry="6" fill={MOUTH} />
      <ellipse cx="57.6" cy="70.6" rx="2.6" ry="1.5" fill="#fff" opacity="0.45" />
      {mood === 'cheer' ? (
        <>
          <path d="M47.5 82C50 96 70 96 72.5 82Z" fill={OPEN} />
          <path d="M53 89.5C56 86.5 64 86.5 67 89.5C64 92.5 56 92.5 53 89.5Z" fill={TONGUE} />
        </>
      ) : mood === 'think' ? (
        <path d="M53.5 85Q60 88 66.5 85" stroke={MOUTH} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M50 83.5c4 5 16 5 20 0" stroke={MOUTH} strokeWidth="3.4" fill="none" strokeLinecap="round" />
      )}
      {cheeks(76, 33, 87)}
    </>
  ),
}

const BUNNY: Look = {
  head: { cx: 60, cy: 63, rx: 44, ry: 44 },
  hat: { x: 60, y: 19, k: 0.98 },
  glasses: { x: 60, y: 58, k: 0.98 },
  neck: { x: 60, y: 107, k: 0.98 },
  earsCanPoke: true,
  ears: (
    <>
      <g transform="rotate(-13 43 32)">
        <ellipse cx="43" cy="10.5" rx="12" ry="24" fill="#F4F0EC" stroke="#E2D9CF" strokeWidth="2" />
        <ellipse cx="43" cy="13.5" rx="5.6" ry="16" fill="#FFC1D3" />
      </g>
      <g transform="rotate(13 77 32)">
        <ellipse cx="77" cy="10.5" rx="12" ry="24" fill="#F4F0EC" stroke="#E2D9CF" strokeWidth="2" />
        <ellipse cx="77" cy="13.5" rx="5.6" ry="16" fill="#FFC1D3" />
      </g>
    </>
  ),
  face: (mood) => (
    <>
      <circle cx="60" cy="63" r="44" fill="#F4F0EC" stroke="#E2D9CF" strokeWidth="2" />
      {eyes(mood, 58)}
      <path d="M55 71.5h10q0 4.6-5 6.6q-5-2-5-6.6Z" fill="#FF7EB6" stroke="#FF7EB6" strokeWidth="1.6" strokeLinejoin="round" />
      {mood === 'cheer' ? (
        <>
          <path d="M51 81.5q9 16 18 0Z" fill={OPEN} />
          <path d="M55.2 81.5h9.6v4.4q0 1.3-1.3 1.3h-7q-1.3 0-1.3-1.3Z" fill="#fff" />
          <path d="M60 81.5v5.7" stroke="#E2D9CF" strokeWidth="1.2" />
          <path d="M60 78v3.5" stroke={MOUTH} strokeWidth="2.8" strokeLinecap="round" />
        </>
      ) : mood === 'think' ? (
        <path d="M60 78v3M54.5 83q5.5 3 11 0" stroke={MOUTH} strokeWidth="2.8" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M60 78v3.5M52.5 81.5q3.75 4.5 7.5 0q3.75 4.5 7.5 0" stroke={MOUTH} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {cheeks(77, 32, 88)}
      <path d="M27 72 37 73.5M27 79 37 77.5M93 72 83 73.5M93 79 83 77.5" stroke="#D8CCBF" strokeWidth="1.6" strokeLinecap="round" />
    </>
  ),
}

const CHICK: Look = {
  head: { cx: 60, cy: 62, rx: 46, ry: 46 },
  hat: { x: 60, y: 16, k: 1.02 },
  glasses: { x: 60, y: 57, k: 1 },
  neck: { x: 60, y: 108, k: 1.02 },
  earsCanPoke: false,
  ears: (
    <>
      <path d="M58 21C51 9 55 1 62 3C58 8 60 14 62 21Z" fill="#F7B500" />
      <path d="M61 21C63 9 72 6 76 11C70 12 66 16 64 22Z" fill="#F7B500" />
      <path d="M57 22C49 15 43 17 43 22C48 21 52 22 55 24Z" fill="#F7B500" />
    </>
  ),
  face: (mood) => (
    <>
      <circle cx="60" cy="62" r="46" fill="#FFD54A" />
      <ellipse cx="38" cy="35" rx="10" ry="6" fill="#FFF3B0" opacity="0.6" transform="rotate(-35 38 35)" />
      {eyes(mood, 57)}
      {mood === 'cheer' ? (
        <>
          <path d="M51.5 72.5Q60 76 68.5 72.5Q66.5 83.5 60 85.5Q53.5 83.5 51.5 72.5Z" fill={OPEN} />
          <path d="M54 79.5Q60 82 66 79.5Q64.5 85.5 60 87Q55.5 85.5 54 79.5Z" fill="#F07A22" />
          <path d="M49.5 71Q60 66 70.5 71Q66 76 60 77.5Q54 76 49.5 71Z" fill="#FF9A3C" stroke="#F07A22" strokeWidth="1.5" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <path d="M50 72.5Q60 67.5 70 72.5Q66.5 79.5 60 82.5Q53.5 79.5 50 72.5Z" fill="#FF9A3C" stroke="#F07A22" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M52.5 75.5Q60 78.5 67.5 75.5" stroke="#F07A22" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <ellipse cx="56.5" cy="71.6" rx="2.2" ry="1.1" fill="#fff" opacity="0.5" />
        </>
      )}
      {cheeks(75, 31, 89, 6.6)}
    </>
  ),
}

const CAT: Look = {
  head: { cx: 60, cy: 64, rx: 48, ry: 42 },
  // 猫的脸比较扁、眼睛比较高：帽子不要放大，放高一点，才不会盖到眼睛
  hat: { x: 60, y: 21, k: 1 },
  glasses: { x: 60, y: 60, k: 1 },
  neck: { x: 60, y: 106, k: 1.06 },
  earsCanPoke: true,
  ears: (
    <>
      <path d="M18 52 22 10 55 30Z" fill="#FF9F5A" stroke="#FF9F5A" strokeWidth="6" strokeLinejoin="round" />
      <path d="M102 52 98 10 65 30Z" fill="#FF9F5A" stroke="#FF9F5A" strokeWidth="6" strokeLinejoin="round" />
      <path d="M27.5 38 29 21 44.5 31Z" fill="#FFC1D3" stroke="#FFC1D3" strokeWidth="3" strokeLinejoin="round" />
      <path d="M92.5 38 91 21 75.5 31Z" fill="#FFC1D3" stroke="#FFC1D3" strokeWidth="3" strokeLinejoin="round" />
    </>
  ),
  face: (mood) => (
    <>
      <ellipse cx="60" cy="64" rx="48" ry="42" fill="#FF9F5A" />
      <path d="M60 24.5v9M48.5 26.5l2 8M71.5 26.5l-2 8" stroke="#E8803A" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="52.5" cy="81" rx="10" ry="7.5" fill="#FFF1E2" />
      <ellipse cx="67.5" cy="81" rx="10" ry="7.5" fill="#FFF1E2" />
      {eyes(mood, 60, 'oval')}
      <path d="M56 73.5h8l-4 4.5Z" fill="#FF7EB6" stroke="#FF7EB6" strokeWidth="2.4" strokeLinejoin="round" />
      {mood === 'cheer' ? (
        <>
          <path d="M52.5 81q7.5 15 15 0Z" fill={OPEN} />
          <path d="M55.5 87.5q4.5-3 9 0q-4.5 3-9 0Z" fill={TONGUE} />
          <path d="M60 78v3" stroke={MOUTH} strokeWidth="2.6" strokeLinecap="round" />
        </>
      ) : mood === 'think' ? (
        <path d="M60 78v2.5M55 82.5q5 2.5 10 0" stroke={MOUTH} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      ) : (
        <path d="M60 78v2.5M53 81q3.5 4 7 0q3.5 4 7 0" stroke={MOUTH} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      )}
      <path d="M34 77 15 73M34 82.5 15 84M86 77 105 73M86 82.5 105 84" stroke={MOUTH} strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
      {cheeks(71, 34, 86, 5.6)}
    </>
  ),
}

export const LOOKS: Record<AvatarId, Look> = { bear: BEAR, bunny: BUNNY, chick: CHICK, cat: CAT }

/** 一件东西戴在这个角色身上的 transform */
function placeTransform(p: Place, stdY: number, def: ItemArtDef, character: AvatarId): string {
  const fit = def.fit?.[character]
  const k = p.k * (fit?.k ?? 1)
  const y = p.y + (fit?.dy ?? 0)
  return `translate(${p.x} ${y}) scale(${k}) translate(-60 ${-stdY})`
}

/** 椭圆的路径（给 clipPath 用） */
function ellipsePath({ cx, cy, rx, ry }: Look['head']): string {
  return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`
}

export function Buddy({
  character,
  outfit,
  mood = 'happy',
  size,
  className,
}: {
  character: AvatarId
  outfit: Outfit
  mood?: Mood
  size: number
  className?: string
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const look = LOOKS[character] ?? BEAR
  const worn = (slot: 'hat' | 'glasses' | 'neck') => {
    const it = wornItem(outfit, slot)
    const def = it ? ITEM_ART[it.id] : undefined
    return it && def ? { id: it.id, def, t: placeTransform(look[slot], STD_Y[slot], def, character) } : null
  }
  const hat = worn('hat')
  const glasses = worn('glasses')
  const neck = worn('neck')
  const poke = hat !== null && look.earsCanPoke && earsFor(hat.def, character) === 'front'
  const clipId = `buddy-out-${uid}`

  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox={BUDDY_VIEWBOX}
      aria-hidden="true"
      data-buddy={character}
      data-mood={mood}
    >
      {poke && (
        <defs>
          <clipPath id={clipId}>
            <path clipRule="evenodd" d={`M-20 -30H150V150H-20Z${ellipsePath(look.head)}`} />
          </clipPath>
        </defs>
      )}
      {hat?.def.layers.behind && <g transform={hat.t}>{hat.def.layers.behind}</g>}
      {neck?.def.layers.behind && <g transform={neck.t}>{neck.def.layers.behind}</g>}
      {(look.earsCanPoke || !hat) && look.ears}
      {look.face(mood)}
      {neck && (
        <g transform={neck.t} data-outfit-item={neck.id}>
          {neck.def.layers.main}
        </g>
      )}
      {glasses && (
        <g transform={glasses.t} data-outfit-item={glasses.id}>
          {glasses.def.layers.main}
        </g>
      )}
      {hat && (
        <g transform={hat.t} data-outfit-item={hat.id}>
          {hat.def.layers.main}
        </g>
      )}
      {poke && <g clipPath={`url(#${clipId})`}>{look.ears}</g>}
      {hat?.def.layers.front && <g transform={hat.t}>{hat.def.layers.front}</g>}
    </svg>
  )
}
