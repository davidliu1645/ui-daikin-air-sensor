import type { HourlyPoint, MetricConfig, Granularity } from '../types'
import { bandStack } from './bands'

/** 按本地日期(天)分组聚合，value 取当天 max（或 avg） */
export function toDaily(points: HourlyPoint[], agg: 'max' | 'avg'): HourlyPoint[] {
  const byDay = new Map<number, HourlyPoint[]>()
  for (const p of points) {
    const d = new Date(p.t)
    d.setHours(0, 0, 0, 0)
    const arr = byDay.get(d.getTime()) ?? []
    arr.push(p)
    byDay.set(d.getTime(), arr)
  }
  const out: HourlyPoint[] = []
  for (const [t, arr] of [...byDay.entries()].sort((a, b) => a[0] - b[0])) {
    const max = Math.max(...arr.map((x) => x.max))
    const avg = arr.reduce((s, x) => s + x.avg, 0) / arr.length
    out.push({ t, avg, max: agg === 'max' ? max : avg })
  }
  return out
}

function dayStart(ms: number): number {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

/** 取指定日期(yyyy-mm-dd)当天的小时点 */
export function filterDay(points: HourlyPoint[], dayISO: string): HourlyPoint[] {
  const target = dayStart(new Date(dayISO + 'T00:00:00').getTime())
  return points.filter((p) => dayStart(p.t) === target).sort((a, b) => a.t - b.t)
}

/** 依据粒度与所选日期得到视图序列 */
export function getViewPoints(
  points: HourlyPoint[],
  gran: Granularity,
  dayISO: string,
  dailyAgg: 'max' | 'avg' = 'max',
): HourlyPoint[] {
  return gran === 'day' ? filterDay(points, dayISO) : toDaily(points, dailyAgg)
}

export interface ChartRow {
  label: string
  raw: number
  [bandKey: string]: string | number
}

/** 生成 Recharts 行：air-quality 附各档位分段高度 b0..bn */
export function buildRows(points: HourlyPoint[], metric: MetricConfig, hourly: boolean): ChartRow[] {
  return points.map((p) => {
    const d = new Date(p.t)
    const label = hourly
      ? `${String(d.getHours()).padStart(2, '0')}:00`
      : `${d.getMonth() + 1}/${d.getDate()}`
    const v = p.max
    const row: ChartRow = { label, raw: v }
    for (const [k, val] of Object.entries(bandStack(metric, v))) row[k] = val
    return row
  })
}

/** 最近有数据的一天 ISO（供默认选中） */
export function latestDayISO(points: HourlyPoint[]): string {
  if (!points.length) return toISO(new Date())
  return toISO(new Date(points[points.length - 1].t))
}

export function toISO(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
