// emoji 没有的东西：马来西亚的水果，app 自己画（看图说英文用）

import type { ReactElement } from 'react'
import type { TopicArt } from '../core/englishWords'

/** 固定的"随机"位置（每次画都一样） */
function dots(n: number, seed: number, inside: (x: number, y: number) => boolean, box: [number, number, number, number]) {
  const out: [number, number][] = []
  let s = seed
  const next = () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
  for (let guard = 0; out.length < n && guard < n * 50; guard++) {
    const x = box[0] + next() * (box[2] - box[0])
    const y = box[1] + next() * (box[3] - box[1])
    if (inside(x, y) && out.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 > 30)) out.push([x, y])
  }
  return out
}

/** 绕着椭圆一圈、尖尖的边（榴莲的刺） */
function spikyOutline(cx: number, cy: number, rx: number, ry: number, n: number, spike: number): string {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n
    const k = i % 2 === 0 ? 1 + spike / Math.min(rx, ry) : 1
    pts.push(`${(cx + Math.cos(a) * rx * k).toFixed(1)},${(cy + Math.sin(a) * ry * k).toFixed(1)}`)
  }
  return pts.join(' ')
}

function durian(): ReactElement {
  const inner = dots(16, 7, (x, y) => ((x - 50) / 25) ** 2 + ((y - 58) / 28) ** 2 < 1, [22, 28, 78, 88])
  return (
    <>
      <path d="M50 26 C48 16 50 10 55 6" stroke="#7A5230" strokeWidth="5" fill="none" strokeLinecap="round" />
      {/* 刺要整个放得进 100×100，不然下面会被切平 */}
      <polygon points={spikyOutline(50, 58, 31, 33, 18, 7)} fill="#7C9A2A" strokeLinejoin="round" />
      <ellipse cx="50" cy="58" rx="31" ry="33" fill="#A7C23F" />
      {inner.map(([x, y], i) => (
        <path key={i} d={`M${x - 4} ${y + 3} L${x} ${y - 5} L${x + 4} ${y + 3} Z`} fill="#7C9A2A" />
      ))}
      <ellipse cx="38" cy="40" rx="7" ry="10" fill="#C9DC6E" opacity="0.7" />
    </>
  )
}

function rambutan(): ReactElement {
  const hairs = Array.from({ length: 30 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 30
    const x1 = 50 + Math.cos(a) * 25
    const y1 = 54 + Math.sin(a) * 25
    const x2 = 50 + Math.cos(a + 0.25) * 38
    const y2 = 54 + Math.sin(a + 0.25) * 38
    const mx = 50 + Math.cos(a + 0.05) * 34
    const my = 54 + Math.sin(a + 0.05) * 34
    return { d: `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, x2, y2 }
  })
  const spots = dots(14, 3, (x, y) => (x - 50) ** 2 + (y - 54) ** 2 < 20 ** 2, [28, 32, 72, 76])
  return (
    <>
      {hairs.map((h, i) => (
        <g key={i}>
          <path d={h.d} stroke="#D3243A" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx={h.x2} cy={h.y2} r="2.6" fill="#7DB33A" />
        </g>
      ))}
      <circle cx="50" cy="54" r="27" fill="#E0333F" />
      {spots.map(([x, y], i) => (
        <path key={i} d={`M${x - 3} ${y + 2} Q${x} ${y - 4} ${x + 3} ${y + 2}`} stroke="#B01F33" strokeWidth="2" fill="none" />
      ))}
      <ellipse cx="41" cy="44" rx="7" ry="5" fill="#F27C7C" opacity="0.8" />
    </>
  )
}

function papaya(): ReactElement {
  const seeds = dots(14, 11, (x, y) => ((x - 50) / 10) ** 2 + ((y - 60) / 20) ** 2 < 1, [38, 38, 62, 82])
  return (
    <>
      <path d="M50 8 C72 8 82 40 82 62 C82 84 68 96 50 96 C32 96 18 84 18 62 C18 40 28 8 50 8 Z" fill="#6E9F2E" />
      <path d="M50 13 C68 13 77 41 77 62 C77 81 65 91 50 91 C35 91 23 81 23 62 C23 41 32 13 50 13 Z" fill="#FF8A3D" />
      <ellipse cx="50" cy="60" rx="14" ry="25" fill="#FFB566" />
      {seeds.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.2" fill="#2E1E1A" />
      ))}
    </>
  )
}

function dragonfruit(): ReactElement {
  const seeds = dots(26, 5, (x, y) => ((x - 50) / 26) ** 2 + ((y - 56) / 30) ** 2 < 1, [24, 26, 76, 86])
  const flaps: [number, number, number][] = [
    [16, 40, -60],
    [12, 66, -100],
    [84, 40, 60],
    [88, 66, 100],
    [34, 16, -20],
    [66, 16, 20],
    [50, 96, 180],
  ]
  return (
    <>
      {flaps.map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M-6 6 Q0 -14 6 6 Z" fill="#E0287A" />
          <path d="M-3 -2 Q0 -12 3 -2 Z" fill="#7BC043" />
        </g>
      ))}
      <ellipse cx="50" cy="56" rx="36" ry="40" fill="#E0287A" />
      <ellipse cx="50" cy="56" rx="29" ry="33" fill="#FFF9F2" />
      {seeds.map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="1.8" ry="1.3" fill="#1F1A1A" />
      ))}
    </>
  )
}

function starfruit(): ReactElement {
  const star = (r: number, inner: number) =>
    Array.from({ length: 10 }, (_, i) => {
      const a = -Math.PI / 2 + (Math.PI * i) / 5
      const k = i % 2 === 0 ? r : inner
      return `${(50 + Math.cos(a) * k).toFixed(1)},${(53 + Math.sin(a) * k).toFixed(1)}`
    }).join(' ')
  const seeds = Array.from({ length: 5 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.PI * 2 * i) / 5
    return [50 + Math.cos(a) * 9, 53 + Math.sin(a) * 9]
  })
  return (
    <>
      <polygon points={star(45, 24)} fill="#E3A812" stroke="#E3A812" strokeWidth="8" strokeLinejoin="round" />
      <polygon points={star(40, 21)} fill="#FFD93D" stroke="#FFD93D" strokeWidth="6" strokeLinejoin="round" />
      <polygon points={star(28, 14)} fill="#FFF0A0" />
      {seeds.map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="2.2" ry="3.4" fill="#8A6A10" transform={`rotate(${i * 72} ${x} ${y})`} />
      ))}
    </>
  )
}

function mangosteen(): ReactElement {
  const segments = Array.from({ length: 6 }, (_, i) => i * 60)
  return (
    <>
      {/* 后面：整颗的 */}
      <circle cx="36" cy="44" r="25" fill="#5A1846" />
      <circle cx="29" cy="36" r="6" fill="#7E2F68" opacity="0.8" />
      <path d="M36 21 L36 12" stroke="#5C7A2B" strokeWidth="3.5" strokeLinecap="round" />
      {[-60, -20, 20, 60].map((r, i) => (
        <ellipse key={i} cx="36" cy="22" rx="5" ry="8" fill="#6A994E" transform={`rotate(${r} 36 22) translate(0 -5)`} />
      ))}
      {/* 前面：打开的，里面白白的一瓣一瓣 */}
      <circle cx="64" cy="66" r="27" fill="#5A1846" />
      <circle cx="64" cy="66" r="21" fill="#9B2A5A" />
      {segments.map((r) => (
        <ellipse key={r} cx="64" cy="57" rx="6.5" ry="9" fill="#FFFDF6" stroke="#EDE3D0" strokeWidth="1" transform={`rotate(${r} 64 66)`} />
      ))}
      <circle cx="64" cy="66" r="3" fill="#EDE3D0" />
    </>
  )
}

const ART: Record<TopicArt, () => ReactElement> = { durian, rambutan, papaya, dragonfruit, starfruit, mangosteen }

export function TopicArtView({ kind, size }: { kind: TopicArt; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="topic-art">
      {ART[kind]()}
    </svg>
  )
}
