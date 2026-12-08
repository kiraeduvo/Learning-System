// 立体形状的图：有亮面、暗面，看起来是立体的

import type { ColorName, SolidKind } from '../core/types'
import { PALETTE } from './palette'

const LINE = '#2B2B2B'

export function SolidArt({ solid, color, size }: { solid: SolidKind; color: ColorName; size: number }) {
  const p = PALETTE[color]
  const id = `sg-${solid}-${color}`
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" data-solid={solid}>
      <defs>
        <radialGradient id={id} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor={p.light} />
          <stop offset="0.55" stopColor={p.fill} />
          <stop offset="1" stopColor={p.dark} />
        </radialGradient>
        <linearGradient id={`${id}-side`} x1="0" x2="1">
          <stop offset="0" stopColor={p.dark} />
          <stop offset="0.35" stopColor={p.light} />
          <stop offset="0.7" stopColor={p.fill} />
          <stop offset="1" stopColor={p.dark} />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="182" rx="66" ry="10" fill="rgba(0,0,0,0.1)" />
      {solid === 'sphere' && <circle cx="100" cy="100" r="74" fill={`url(#${id})`} stroke={LINE} strokeWidth="5" />}
      {solid === 'cube' && (
        <g stroke={LINE} strokeWidth="5" strokeLinejoin="round">
          {/* 前、上、右三个面 */}
          <rect x="34" y="66" width="100" height="100" fill={p.fill} />
          <polygon points="34,66 74,30 174,30 134,66" fill={p.light} />
          <polygon points="134,66 174,30 174,130 134,166" fill={p.dark} />
        </g>
      )}
      {solid === 'cuboid' && (
        <g stroke={LINE} strokeWidth="5" strokeLinejoin="round">
          <rect x="14" y="82" width="140" height="78" fill={p.fill} />
          <polygon points="14,82 46,52 186,52 154,82" fill={p.light} />
          <polygon points="154,82 186,52 186,130 154,160" fill={p.dark} />
        </g>
      )}
      {solid === 'cylinder' && (
        <g stroke={LINE} strokeWidth="5">
          <path d="M40 46 V154 A60 20 0 0 0 160 154 V46" fill={`url(#${id}-side)`} />
          <ellipse cx="100" cy="46" rx="60" ry="20" fill={p.light} />
        </g>
      )}
      {solid === 'cone' && (
        <g stroke={LINE} strokeWidth="5" strokeLinejoin="round">
          <path d="M100 18 L40 156 A60 20 0 0 0 160 156 Z" fill={`url(#${id}-side)`} />
          <path d="M40 156 A60 20 0 0 1 160 156" fill="none" strokeDasharray="8 8" strokeOpacity="0.45" />
        </g>
      )}
    </svg>
  )
}
