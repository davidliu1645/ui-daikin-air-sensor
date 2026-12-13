import type { Band, MetricConfig } from '../types'

/** 返回 v 落入的档位（按 max 升序，null 视为 +∞） */
export function bandForValue(metric: MetricConfig, v: number | null): Band | null {
  if (v == null || Number.isNaN(v)) return null
  for (const b of metric.bands) {
    if (b.max === null || v < b.max) return b
  }
  return metric.bands[metric.bands.length - 1]
}

export interface Segment {
  band: Band
  /** 该段在本柱中代表的高度区间 [from,to)（值轴） */
  from: number
  to: number
  /** 该段实际绘制高度 = to-from */
  size: number
}

/**
 * 跨档分色：把 [0, v] 按各档位区间切成多段。
 * 例 pm25 v=15 → [{0-9 优(绿)},{9-15 良(黄)}]
 * 仅用于 air-quality 类指标。
 */
export function segmentsForValue(metric: MetricConfig, v: number): Segment[] {
  const segs: Segment[] = []
  let lower = 0
  for (const b of metric.bands) {
    const upper = b.max === null ? v : Math.min(b.max, v)
    if (upper > lower) {
      segs.push({ band: b, from: lower, to: upper, size: upper - lower })
      lower = upper
    }
    if (b.max !== null && v <= b.max) break
    if (b.max === null) break
  }
  return segs
}

/** 格式化数值 */
export function formatValue(metric: MetricConfig, v: number | null): string {
  if (v == null || Number.isNaN(v)) return '--'
  return v.toFixed(metric.decimals)
}

/** 用于把某柱值转成“各档位键 → 该档位应显示的高度”，供 Recharts 堆叠柱使用 */
export function bandStack(metric: MetricConfig, v: number): Record<string, number> {
  const out: Record<string, number> = {}
  const segs = segmentsForValue(metric, v)
  metric.bands.forEach((b, i) => {
    const s = segs.find((x) => x.band === b)
    out[`b${i}`] = s ? s.size : 0
  })
  return out
}
