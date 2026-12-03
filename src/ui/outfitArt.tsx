// 换装的东西（帽子、眼镜、脖子上的）：全部自己画的 SVG
//
// 每件东西都照"标准的头"来画：头的中心 (60, 62)、半径 45，
//   头顶 (60, 17)、两只眼睛 (44, 56) 和 (76, 56)、下巴 (60, 107)。
// Buddy 会按每个角色的头再移动、缩放（见 Buddy.tsx 的 LOOKS）。
//
// 一件东西可以分几层画（从后面到前面）：
//   behind：在头的后面（例如绕过脖子的带子，只看到下巴下面露出来的部分）
//   main：在头的前面
//   front：在"穿过帽子的耳朵"前面（例如牛仔帽帽檐靠近我们的那一半）

import type { ReactElement } from 'react'
import type { AvatarId } from '../core/types'
import type { OutfitSlot } from '../core/outfits'
import { PALETTE } from './palette'

export interface ItemLayers {
  behind?: ReactElement
  main?: ReactElement
  front?: ReactElement
}

export interface ItemArtDef {
  slot: OutfitSlot
  layers: ItemLayers
  /** 卡片上只画这件东西时，要看的范围 [x, y, w, h]（标准的头的座标；量 getBBox 再加 3 的边） */
  view: [number, number, number, number]
  /**
   * 帽子：耳朵怎么放。back = 耳朵在帽子后面（帽子戴在两只耳朵中间）；
   * front = 耳朵从帽子穿出来（画在帽子前面）。可以按角色不一样
   */
  ears?: 'back' | 'front' | Partial<Record<AvatarId, 'back' | 'front'>>
  /** 某个角色戴的时候再调整一点：缩放、上下移动 */
  fit?: Partial<Record<AvatarId, { k?: number; dy?: number }>>
}

const GOLD = { fill: '#FFC93C', dark: '#E0A800', light: '#FFE08A' }
const { red, blue, pink, purple, green, yellow, orange } = PALETTE

// ---------- 小工具 ----------

/** 星星的点（cx, cy 中心，R 外圈，r 内圈） */
function starPoints(cx: number, cy: number, R: number, r: number): string {
  const pts: string[] = []
  for (let i = 0; i < 10; i++) {
    const a = ((-90 + i * 36) * Math.PI) / 180
    const rr = i % 2 === 0 ? R : r
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`)
  }
  return pts.join(' ')
}

/** 爱心（cx, cy 是爱心看起来的中心，s 是一半的宽度） */
function heartPath(cx: number, cy: number, s: number): string {
  const p = (x: number, y: number) => `${(cx + x * s).toFixed(2)} ${(cy + y * s).toFixed(2)}`
  return (
    `M${p(0, 0.95)}C${p(-0.6, 0.5)} ${p(-1, 0.15)} ${p(-1, -0.3)}` +
    `C${p(-1, -0.72)} ${p(-0.68, -0.95)} ${p(-0.38, -0.95)}` +
    `C${p(-0.16, -0.95)} ${p(0, -0.8)} ${p(0, -0.6)}` +
    `C${p(0, -0.8)} ${p(0.16, -0.95)} ${p(0.38, -0.95)}` +
    `C${p(0.68, -0.95)} ${p(1, -0.72)} ${p(1, -0.3)}` +
    `C${p(1, 0.15)} ${p(0.6, 0.5)} ${p(0, 0.95)}Z`
  )
}

/** 二次曲线上的点（画花环、珠子用） */
function quadAt(p0: [number, number], c: [number, number], p1: [number, number], t: number): [number, number] {
  const u = 1 - t
  return [u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]
}

/** 小花：五片花瓣 */
function flower(cx: number, cy: number, r: number, petal: string, key?: string | number) {
  return (
    <g key={key}>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = ((-90 + i * 72) * Math.PI) / 180
        return <circle key={i} cx={cx + r * Math.cos(a)} cy={cy + r * Math.sin(a)} r={r * 0.92} fill={petal} />
      })}
      <circle cx={cx} cy={cy} r={r * 0.72} fill={GOLD.fill} />
    </g>
  )
}

/** 领结的形状（两边的翅膀 + 中间的结） */
function bowTie(fill: string, dark: string, dots?: string) {
  return (
    <>
      <path
        d="M60 108C52 101 46 97 41.5 99.5C37.5 102 37.5 114 41.5 116.5C46 119 52 115 60 108Z"
        fill={fill}
        stroke={dark}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M60 108C68 101 74 97 78.5 99.5C82.5 102 82.5 114 78.5 116.5C74 119 68 115 60 108Z"
        fill={fill}
        stroke={dark}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {dots ? (
        <>
          <circle cx="46" cy="104" r="2.2" fill={dots} />
          <circle cx="44" cy="112" r="2.2" fill={dots} />
          <circle cx="51" cy="110" r="1.8" fill={dots} />
          <circle cx="74" cy="104" r="2.2" fill={dots} />
          <circle cx="76" cy="112" r="2.2" fill={dots} />
          <circle cx="69" cy="110" r="1.8" fill={dots} />
        </>
      ) : (
        <path d="M45 104.5 51 107.5M45 111.5 51 108.5M75 104.5 69 107.5M75 111.5 69 108.5" stroke={dark} strokeWidth="1.8" strokeLinecap="round" />
      )}
      <rect x="54.5" y="102.5" width="11" height="11" rx="3.8" fill={fill} stroke={dark} strokeWidth="2" />
    </>
  )
}

// ---------- 帽子 ----------

const partyHat: ItemLayers = {
  main: (
    <g transform="rotate(-8 60 24)">
      <path d="M40 25 60 -5 80 25Q60 33 40 25Z" fill={pink.fill} />
      <path d="M53.6 4.6 60 -5 66.4 4.6Q60 7.4 53.6 4.6Z" fill={purple.fill} />
      <path d="M49.3 11.2Q60 15.6 70.7 11.2L74 16.2Q60 21.2 46 16.2Z" fill={yellow.fill} />
      <circle cx="56" cy="9" r="1.7" fill="#fff" />
      <circle cx="63.5" cy="23.5" r="2" fill="#fff" />
      <circle cx="52" cy="22.5" r="2" fill="#fff" />
      {[0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
        const [x, y] = quadAt([39, 25.5], [60, 34], [81, 25.5], t)
        return <circle key={t} cx={x} cy={y} r="4.7" fill="#fff" stroke="#EADFD3" strokeWidth="1.2" />
      })}
      <circle cx="60" cy="-6" r="6" fill={yellow.fill} />
      <circle cx="58" cy="-8" r="1.9" fill="#fff" opacity="0.7" />
    </g>
  ),
}

const crown: ItemLayers = {
  main: (
    <>
      <path
        d="M33 33 29 9 46 20 60 1 74 20 91 9 87 33Q60 40 33 33Z"
        fill={GOLD.fill}
        stroke={GOLD.dark}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M33.8 27.5Q60 34.5 86.2 27.5L87 33Q60 40 33 33Z" fill={GOLD.dark} />
      <path d="M39 25 36.5 15" stroke="#FFF3B0" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="29" cy="8.5" r="3.6" fill={GOLD.light} stroke={GOLD.dark} strokeWidth="2" />
      <circle cx="60" cy="0.5" r="4" fill={GOLD.light} stroke={GOLD.dark} strokeWidth="2" />
      <circle cx="91" cy="8.5" r="3.6" fill={GOLD.light} stroke={GOLD.dark} strokeWidth="2" />
      <circle cx="60" cy="22" r="4.2" fill={red.fill} stroke="#fff" strokeWidth="1.5" />
      <circle cx="45" cy="27" r="2.8" fill={blue.fill} />
      <circle cx="75" cy="27" r="2.8" fill={green.fill} />
    </>
  ),
}

const cap: ItemLayers = {
  main: (
    <>
      <path d="M17 38C15 1 105 1 103 38Q60 29 17 38Z" fill={blue.fill} />
      <path d="M60 7.5V34M41 11Q44 23 43.5 35.5M79 11Q76 23 76.5 35.5" stroke={blue.dark} strokeWidth="2" fill="none" opacity="0.55" />
      <circle cx="60" cy="7" r="3.6" fill={blue.dark} />
      <polygon points={starPoints(60, 22, 7, 3.2)} fill="#fff" stroke="#fff" strokeWidth="1.2" strokeLinejoin="round" />
    </>
  ),
  front: (
    <>
      <path d="M14 38Q60 27 106 38Q109 42 104 44Q60 52 16 44Q11 42 14 38Z" fill={blue.dark} />
      <path d="M22 40Q60 31 98 40" stroke="#6FA8EE" strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
}

const flowerCrown: ItemLayers = (() => {
  const p0: [number, number] = [16, 44]
  const c: [number, number] = [60, 9]
  const p1: [number, number] = [104, 44]
  const leaves = [0.04, 0.2, 0.4, 0.6, 0.8, 0.96].map((t, i) => {
    const [x, y] = quadAt(p0, c, p1, t)
    const [x2, y2] = quadAt(p0, c, p1, t + 0.01)
    const ang = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI + (i % 2 ? 28 : -28)
    return <ellipse key={t} cx={x} cy={y} rx="6" ry="2.8" fill={green.fill} transform={`rotate(${ang.toFixed(1)} ${x.toFixed(2)} ${y.toFixed(2)})`} />
  })
  const colors = [pink.fill, '#FFFFFF', purple.light, orange.fill, pink.light]
  const flowers = [0.1, 0.3, 0.5, 0.7, 0.9].map((t, i) => {
    const [x, y] = quadAt(p0, c, p1, t)
    return flower(x, y, 4.4, colors[i], t)
  })
  return {
    main: (
      <>
        <path d="M16 44Q60 9 104 44" stroke={green.dark} strokeWidth="3" fill="none" strokeLinecap="round" />
        {leaves}
        {flowers}
      </>
    ),
  }
})()

const chefHat: ItemLayers = {
  main: (
    <>
      <path
        d="M35 25C19 25 16 5 31 2C32 -10 49 -13 60 -5C71 -13 88 -10 89 2C104 5 101 25 85 25Z"
        fill="#FFFFFF"
        stroke="#D9CFC3"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M47 23Q44 13 48 5M73 23Q76 13 72 5M60 24V7" stroke="#E6DED4" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M33 22Q60 28 87 22L87 35Q60 41 33 35Z" fill="#FFFFFF" stroke="#D9CFC3" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M44 26.5V37.5M60 28V39.5M76 26.5V37.5" stroke="#E6DED4" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
}

const beanie: ItemLayers = {
  main: (
    <>
      <path d="M15 42C10 -7 110 -7 105 42Z" fill={red.fill} />
      <path d="M22.5 17Q60 3 97.5 17L100.5 24Q60 10 19.5 24Z" fill="#FFFFFF" />
      <path d="M11 33Q60 22 109 33L109 45Q60 34 11 45Z" fill={red.dark} />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 15 + i * 8
        const t = (x - 11) / 98
        const y = 33 - 22 * t * (1 - t)
        return <path key={i} d={`M${x} ${(y + 1.8).toFixed(1)}v8.5`} stroke={red.fill} strokeWidth="2.6" strokeLinecap="round" />
      })}
      <circle cx="60" cy="-1" r="9.5" fill="#FFFFFF" stroke="#EADFD3" strokeWidth="1.4" />
      <path d="M55 -5l3 3M62 -6l2 3M57 2l3 2M64 1l2 3" stroke="#E8DCCD" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
}

const cowboyHat: ItemLayers = {
  main: (
    <>
      <ellipse cx="60" cy="34" rx="58" ry="11" fill="#9A5F2C" />
      <path d="M33 36C30 11 35 -3 47 -1.5Q60 6 73 -1.5C85 -3 90 11 87 36Z" fill="#B9773E" />
      <path d="M60 4Q57.5 14 60 24" stroke="#8A5A2B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M39 7Q37 17 38 27" stroke="#D3955C" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M32.6 26.5Q60 32 87.4 26.5L87.8 33.5Q60 39 32.2 33.5Z" fill="#5C3A1E" />
      <polygon points={starPoints(60, 31.5, 4.2, 1.9)} fill={GOLD.fill} />
    </>
  ),
  front: (
    <path d="M2 34Q2 40 14 42.5Q34 46.5 60 46.5Q86 46.5 106 42.5Q118 40 118 34Q100 39.5 60 39.5Q20 39.5 2 34Z" fill="#B9773E" />
  ),
}

const songkok: ItemLayers = {
  main: (
    <>
      <path d="M30 36 32 6Q60 -1 88 6L90 36Q60 43 30 36Z" fill="#262626" />
      <path d="M32 6Q60 13 88 6Q60 -1 32 6Z" fill="#474747" />
      <path d="M38.5 11 37 32" stroke="#5A5A5A" strokeWidth="4" strokeLinecap="round" />
      <path d="M30.6 31Q60 38 89.4 31" stroke="#3A3A3A" strokeWidth="1.6" fill="none" />
    </>
  ),
}

const pirateHat: ItemLayers = {
  main: (
    <>
      <path d="M6 37C9 12 31 -3 60 -3C89 -3 111 12 114 37C98 29 80 27 60 29C40 27 22 29 6 37Z" fill="#2E2A33" />
      <path d="M6 37C22 29 40 27 60 29C80 27 98 29 114 37" stroke={GOLD.fill} strokeWidth="3.6" fill="none" strokeLinecap="round" />
      <path d="M17 18C28 6 44 1 60 1C76 1 92 6 103 18" stroke={GOLD.fill} strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.85" />
      <path d="M50 21 70 27M70 21 50 27" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="60" cy="13" r="6.8" fill="#FFFFFF" />
      <rect x="56" y="16" width="8" height="5.5" rx="2" fill="#FFFFFF" />
      <circle cx="57.4" cy="13" r="1.9" fill="#2E2A33" />
      <circle cx="62.6" cy="13" r="1.9" fill="#2E2A33" />
    </>
  ),
}

const wizardHat: ItemLayers = {
  main: (
    <>
      <ellipse cx="60" cy="33" rx="45" ry="9.5" fill={purple.dark} />
      <path d="M38 34C44 20 50 4 61 -5Q72 -13 83 -5Q73 -6 70.5 4C68 15 76 24 82 34Z" fill={purple.fill} />
      <path d="M37.3 27.5Q60 32.5 82.7 27.5L84 34Q60 39 36 34Z" fill={GOLD.fill} />
      <polygon points={starPoints(56, 15, 4.6, 2)} fill={GOLD.light} />
      <polygon points={starPoints(66.5, 6, 3.4, 1.5)} fill={GOLD.light} />
      <polygon points={starPoints(71, 20, 3, 1.3)} fill={GOLD.light} />
      <circle cx="83" cy="-5" r="3.4" fill={GOLD.fill} />
    </>
  ),
  front: <path d="M15 33Q15 40 30 42.5Q45 45 60 45Q75 45 90 42.5Q105 40 105 33Q90 38.5 60 38.5Q30 38.5 15 33Z" fill={purple.fill} />,
}

// ---------- 眼镜 ----------

const roundGlasses: ItemLayers = {
  main: (
    <>
      <path d="M32.5 53.5 17 49.5M87.5 53.5 103 49.5" stroke={red.dark} strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="44" cy="56" r="11.5" fill="#E8F6FF" fillOpacity="0.35" stroke={red.fill} strokeWidth="4" />
      <circle cx="76" cy="56" r="11.5" fill="#E8F6FF" fillOpacity="0.35" stroke={red.fill} strokeWidth="4" />
      <path d="M55.5 54Q60 50.5 64.5 54" stroke={red.fill} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M36.5 51.5Q38.5 48.5 42 48" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M68.5 51.5Q70.5 48.5 74 48" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </>
  ),
}

const heartGlasses: ItemLayers = {
  main: (
    <>
      <path d="M31 53 17 49.5M89 53 103 49.5" stroke={pink.dark} strokeWidth="3.4" strokeLinecap="round" />
      <path d={heartPath(44, 56, 13)} fill={pink.light} fillOpacity="0.45" stroke={pink.dark} strokeWidth="3.6" strokeLinejoin="round" />
      <path d={heartPath(76, 56, 13)} fill={pink.light} fillOpacity="0.45" stroke={pink.dark} strokeWidth="3.6" strokeLinejoin="round" />
      <path d="M56 50.5Q60 48 64 50.5" stroke={pink.dark} strokeWidth="3.6" fill="none" strokeLinecap="round" />
      <path d="M36 49Q37.5 46.5 40.5 46.5" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M68 49Q69.5 46.5 72.5 46.5" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </>
  ),
}

const starGlasses: ItemLayers = {
  main: (
    <>
      <path d="M31 53 17 49.5M89 53 103 49.5" stroke={GOLD.dark} strokeWidth="3.4" strokeLinecap="round" />
      <polygon points={starPoints(44, 57, 15, 7.6)} fill={GOLD.light} fillOpacity="0.5" stroke={GOLD.fill} strokeWidth="3.8" strokeLinejoin="round" />
      <polygon points={starPoints(76, 57, 15, 7.6)} fill={GOLD.light} fillOpacity="0.5" stroke={GOLD.fill} strokeWidth="3.8" strokeLinejoin="round" />
      <path d="M56 54Q60 52 64 54" stroke={GOLD.fill} strokeWidth="3.8" fill="none" strokeLinecap="round" />
    </>
  ),
}

const sunglasses: ItemLayers = {
  main: (
    <>
      <path d="M28 49.5 16.5 47.5M92 49.5 103.5 47.5" stroke="#1E1E1E" strokeWidth="3.4" strokeLinecap="round" />
      <path d="M28.5 48.5H57.5Q59 48.5 58.5 51L57 59Q55.5 66.5 47.5 66.5H40Q31.5 66.5 30 59L28.5 51Q28 48.5 28.5 48.5Z" fill="#26262B" />
      <path d="M62.5 48.5H91.5Q92 48.5 91.5 51L90 59Q88.5 66.5 80 66.5H72.5Q64.5 66.5 63 59L61.5 51Q61 48.5 62.5 48.5Z" fill="#26262B" />
      <path d="M27 48.6H93" stroke="#1E1E1E" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M34 53 38 61M40 53 41.6 56.5M67.5 53 71.5 61M73.5 53 75.1 56.5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
    </>
  ),
}

const goggles: ItemLayers = {
  main: (
    <>
      <path d="M16 56H31M89 56H104" stroke={blue.fill} strokeWidth="6" strokeLinecap="round" />
      <ellipse cx="44" cy="56" rx="12.5" ry="10.5" fill="#BDE3FF" fillOpacity="0.6" stroke={blue.dark} strokeWidth="4.5" />
      <ellipse cx="76" cy="56" rx="12.5" ry="10.5" fill="#BDE3FF" fillOpacity="0.6" stroke={blue.dark} strokeWidth="4.5" />
      <path d="M56.5 56Q60 52.5 63.5 56" stroke={blue.dark} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M36.5 51.5Q38.5 49 41.5 48.8M68.5 51.5Q70.5 49 73.5 48.8" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    </>
  ),
}

const heroMask: ItemLayers = {
  main: (
    <>
      <path d="M22 52 11 45.5 13.5 54.5ZM98 52 109 45.5 106.5 54.5Z" fill={red.dark} stroke={red.dark} strokeWidth="2" strokeLinejoin="round" />
      <path
        fillRule="evenodd"
        d="M21 53C21 42 37 40 49 46Q60 51 71 46C83 40 99 42 99 53C99 64 86 68 74 63.5Q60 58.5 46 63.5C34 68 21 64 21 53ZM35 56.5a9 7.2 0 1 0 18 0a9 7.2 0 1 0-18 0ZM67 56.5a9 7.2 0 1 0 18 0a9 7.2 0 1 0-18 0Z"
        fill={red.fill}
      />
      <path d="M27 50Q31 45.5 38 45" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.6" />
    </>
  ),
}

// ---------- 脖子 ----------

const redBow: ItemLayers = { main: bowTie(red.fill, red.dark) }

const blueBow: ItemLayers = { main: bowTie(blue.fill, blue.dark, '#FFFFFF') }

const scarf: ItemLayers = {
  behind: (
    <>
      <path d="M22 84Q60 112 98 84L102 97Q60 140 18 97Z" fill={red.fill} />
      <path d="M31 92 30 108M44 98 43.5 116M60 101V121M76 98 76.5 116M89 92 90 108" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
    </>
  ),
  main: (
    <>
      <path d="M73 101 88 99 92.5 120 79 121Z" fill={red.fill} stroke={red.dark} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M75.5 107.5 89.3 105.8M77 114 90.8 112.6" stroke="#FFFFFF" strokeWidth="3.6" />
      <path d="M80.5 121.6V124M84 121.3V123.8M87.5 121V123.5M91 120.6V123" stroke={red.dark} strokeWidth="1.8" strokeLinecap="round" />
      <ellipse cx="80" cy="101" rx="9" ry="6.5" fill={red.dark} />
    </>
  ),
}

const bell: ItemLayers = {
  behind: (
    <>
      <path d="M23 87Q60 121 97 87L98 97Q60 134 22 97Z" fill={red.fill} />
      <path d="M27 95Q60 125 93 95" stroke={red.dark} strokeWidth="1.6" fill="none" opacity="0.6" />
    </>
  ),
  main: (
    <>
      <rect x="57" y="106" width="6" height="4" rx="1.5" fill={GOLD.dark} />
      <circle cx="60" cy="115.5" r="7.5" fill={GOLD.fill} stroke={GOLD.dark} strokeWidth="2" />
      <path d="M53 114H67" stroke={GOLD.dark} strokeWidth="2" />
      <circle cx="60" cy="118.8" r="1.9" fill="#7A5C1E" />
      <path d="M60 119V122.5" stroke="#7A5C1E" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="57" cy="111.8" r="1.8" fill="#FFFFFF" opacity="0.75" />
    </>
  ),
}

const necklace: ItemLayers = (() => {
  const p0: [number, number] = [25, 90]
  const c: [number, number] = [60, 134]
  const p1: [number, number] = [95, 90]
  const colors = [red.fill, orange.fill, yellow.fill, green.fill, blue.fill, purple.fill]
  const beads = Array.from({ length: 13 }, (_, i) => {
    const t = 0.04 + (i * 0.92) / 12
    const [x, y] = quadAt(p0, c, p1, t)
    return <circle key={i} cx={x} cy={y} r="3.7" fill={colors[i % colors.length]} />
  })
  return {
    behind: (
      <>
        <path d="M25 90Q60 134 95 90" stroke="#B9A88F" strokeWidth="1.6" fill="none" />
        {beads}
      </>
    ),
    main: <path d={heartPath(60, 118.5, 5.2)} fill={pink.fill} stroke={pink.dark} strokeWidth="1.6" />,
  }
})()

const medal: ItemLayers = {
  behind: (
    <>
      <path d="M33 90 52 117 61 111 45 88Z" fill={blue.fill} />
      <path d="M87 90 68 117 59 111 75 88Z" fill={red.fill} />
    </>
  ),
  main: (
    <>
      <path d="M45.5 98.5 53.5 98 61 112.5 55.5 115Z" fill={blue.fill} stroke={blue.dark} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M74.5 98.5 66.5 98 59 112.5 64.5 115Z" fill={red.fill} stroke={red.dark} strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="60" cy="117" r="8.4" fill={GOLD.fill} stroke={GOLD.dark} strokeWidth="2.2" />
      <polygon points={starPoints(60, 117.4, 4.8, 2.1)} fill={GOLD.light} stroke={GOLD.dark} strokeWidth="1" strokeLinejoin="round" />
    </>
  ),
}

const bandana: ItemLayers = {
  behind: (
    <>
      <path d="M24 88Q60 104 96 88L63 123.5Q60 126.5 57 123.5Z" fill={red.fill} />
      <circle cx="60" cy="117.5" r="2.2" fill="#fff" />
      <circle cx="51.5" cy="109.5" r="2.2" fill="#fff" />
      <circle cx="68.5" cy="109.5" r="2.2" fill="#fff" />
      <circle cx="60" cy="104" r="1.8" fill="#fff" />
      <circle cx="43" cy="102" r="1.8" fill="#fff" />
      <circle cx="77" cy="102" r="1.8" fill="#fff" />
    </>
  ),
}

const ribbon: ItemLayers = {
  main: (
    <>
      <path d="M57.5 110 50 124 54.5 122 56.5 125.5 61 111Z" fill={pink.dark} />
      <path d="M62.5 110 70 124 65.5 122 63.5 125.5 59 111Z" fill={pink.dark} />
      <path d="M60 109C52 99 39 95 36.5 102C34 110 46 116 60 109Z" fill={pink.fill} stroke={pink.dark} strokeWidth="2" strokeLinejoin="round" />
      <path d="M60 109C68 99 81 95 83.5 102C86 110 74 116 60 109Z" fill={pink.fill} stroke={pink.dark} strokeWidth="2" strokeLinejoin="round" />
      <path d="M41 103Q46 104 50 107M79 103Q74 104 70 107" stroke={pink.light} strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="60" cy="109" r="5" fill={pink.fill} stroke={pink.dark} strokeWidth="2" />
    </>
  ),
}

/** 每件东西的图（id 跟 core/outfits.ts 一样） */
export const ITEM_ART: Record<string, ItemArtDef> = {
  'party-hat': { slot: 'hat', layers: partyHat, view: [26, -19, 64, 59] },
  crown: { slot: 'hat', layers: crown, view: [22, -7, 76, 46] },
  cap: { slot: 'hat', layers: cap, view: [9, 0, 101, 52], ears: 'front' },
  'flower-crown': { slot: 'hat', layers: flowerCrown, view: [11, 15, 98, 36] },
  'chef-hat': { slot: 'hat', layers: chefHat, view: [18, -13, 84, 55], ears: { bunny: 'front', cat: 'front' } },
  beanie: { slot: 'hat', layers: beanie, view: [8, -14, 104, 62], ears: 'front' },
  'cowboy-hat': { slot: 'hat', layers: cowboyHat, view: [-1, -5, 122, 55], ears: 'front' },
  songkok: { slot: 'hat', layers: songkok, view: [27, -1, 66, 43], ears: { cat: 'front' } },
  'pirate-hat': { slot: 'hat', layers: pirateHat, view: [3, -6, 114, 46], ears: 'front' },
  'wizard-hat': { slot: 'hat', layers: wizardHat, view: [12, -12, 96, 60], ears: 'front' },
  'round-glasses': { slot: 'glasses', layers: roundGlasses, view: [14, 41, 92, 29] },
  'heart-glasses': { slot: 'glasses', layers: heartGlasses, view: [14, 40, 92, 31] },
  'star-glasses': { slot: 'glasses', layers: starGlasses, view: [14, 39, 92, 34] },
  sunglasses: { slot: 'glasses', layers: sunglasses, view: [13, 44, 93, 25] },
  goggles: { slot: 'glasses', layers: goggles, view: [13, 42, 94, 27] },
  'hero-mask': { slot: 'glasses', layers: heroMask, view: [8, 39, 104, 29] },
  'red-bow': { slot: 'neck', layers: redBow, view: [35, 95, 49, 25] },
  'blue-bow': { slot: 'neck', layers: blueBow, view: [35, 95, 49, 25] },
  scarf: { slot: 'neck', layers: scarf, view: [15, 81, 90, 46] },
  bell: { slot: 'neck', layers: bell, view: [19, 84, 82, 42] },
  necklace: { slot: 'neck', layers: necklace, view: [21, 86, 78, 40] },
  medal: { slot: 'neck', layers: medal, view: [30, 85, 60, 44] },
  bandana: { slot: 'neck', layers: bandana, view: [21, 85, 78, 43] },
  ribbon: { slot: 'neck', layers: ribbon, view: [33, 95, 54, 33] },
}

/** 帽子的耳朵要怎么放（没有写就是 back） */
export function earsFor(def: ItemArtDef, character: AvatarId): 'back' | 'front' {
  if (!def.ears) return 'back'
  if (typeof def.ears === 'string') return def.ears
  return def.ears[character] ?? 'back'
}

/**
 * 卡片 / 奖励画面上：只画这件东西，放在 size × size 的正中间。
 * 用 CSS 把框子改成扁扁的，眼镜这种宽宽的东西就可以画大一点（图会保持比例放在框子正中间）
 */
export function ItemPicture({ id, size, className }: { id: string; size: number; className?: string }) {
  const def = ITEM_ART[id]
  if (!def) return null
  return (
    <svg className={className} width={size} height={size} viewBox={def.view.join(' ')} aria-hidden="true" data-item-art={id}>
      {def.layers.behind}
      {def.layers.main}
      {def.layers.front}
    </svg>
  )
}
