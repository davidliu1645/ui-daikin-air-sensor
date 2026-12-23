import type { HistoryData, Point, MetricId, ViewRange } from '../types'

export const RANGE_HOURS: Record<ViewRange, number> = {
  '24h': 24,
  '3d': 72,
  '7d': 168,
  '30d': 24 * 30,
}

/** 取某指标在某视图区间下应绘制的点序列 */
export function seriesForView(data: HistoryData, metric: MetricId, range: ViewRange): Point[] {
  if (range === '30d') {
    return (data.daily[metric] ?? []).slice().sort((a, b) => a.t - b.t)
  }
  const cutoff = Date.now() - RANGE_HOURS[range] * 3600 * 1000
  return (data.detail[metric] ?? []).filter((p) => p.t >= cutoff).sort((a, b) => a.t - b.t)
}

/** 30 天(日聚合)画当天最差(max)；明细区间画窗口平均(avg)，趋势平滑、避免毛刺 */
export function plotValue(p: Point, range: ViewRange): number {
  return range === '30d' ? p.max : p.avg
}

/** X 轴刻度标签 */
export function xLabel(p: Point, range: ViewRange): string {
  const d = new Date(p.t)
  const hh = String(d.getHours()).padStart(2, '0')
  if (range === '30d') return `${d.getMonth() + 1}/${d.getDate()}`
  if (range === '24h') return `${hh}:00`
  return `${d.getMonth() + 1}/${d.getDate()} ${hh}时`
}

/** tooltip 完整时间标签 */
export function fullLabel(p: Point, range: ViewRange): string {
  const d = new Date(p.t)
  const md = `${d.getMonth() + 1}/${d.getDate()}`
  const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  return range === '30d' ? `${md}` : `${md} ${hm}`
}

/** 把数值上取整到“好看的”刻度上限，用于 Y 轴域 */
export function niceCeil(v: number): number {
  if (v <= 0) return 1
  const exp = Math.floor(Math.log10(v))
  const base = Math.pow(10, exp)
  const n = v / base
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10
  return step * base
}

export function toISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
