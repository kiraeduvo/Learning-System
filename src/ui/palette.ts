// 颜色表（独立一个文件：art.tsx 和 outfitArt.tsx 都用，避免互相引用）

import type { ColorName } from '../core/types'

export const PALETTE: Record<ColorName, { fill: string; dark: string; light: string }> = {
  red: { fill: '#F2545B', dark: '#C93C43', light: '#FF9A9E' },
  blue: { fill: '#4A90E2', dark: '#2F6FBF', light: '#8DBDF3' },
  yellow: { fill: '#FFC93C', dark: '#D9A21B', light: '#FFE08A' },
  green: { fill: '#4CC66B', dark: '#2E9E4C', light: '#95E3A9' },
  purple: { fill: '#9B6BDF', dark: '#7446B8', light: '#C7AEF2' },
  orange: { fill: '#FF8C42', dark: '#DE6A1D', light: '#FFB989' },
  pink: { fill: '#FF7EB6', dark: '#DB5596', light: '#FFB3D4' },
}
