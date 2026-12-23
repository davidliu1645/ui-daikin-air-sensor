import type { MetricId, Point, HistoryData, LiveSnapshot } from '../types'
import { DataSource, METRIC_IDS, type LiveMap } from './provider'

const M10 = 600_000
const DAY = 86_400_000
const STEP = 600_000

// 可复现伪随机
let seed = 1234567
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff }

function diurnal(t: number, base: number, amp: number, phaseH = 0) {
  const h = new Date(t).getHours() + new Date(t).getMinutes() / 60
  return base + amp * Math.sin(((h - phaseH) / 24) * 2 * Math.PI)
}

/** 各指标生成一条瞬时曲线（含偶发尖峰），再按 10 分钟聚合成 detail，并汇总成 daily */
function genMetric(id: MetricId, days: number): { detail: Point[]; daily: Point[] } {
  const now = Date.now()
  const start = Math.floor((now - days * DAY) / M10) * M10
  const detail: Point[] = []
  for (let t = start; t <= now; t += STEP) {
    let avg: number
    if (id === 'pm25') {
      avg = Math.max(1, diurnal(t, 22, 16) + (rnd() - 0.5) * 14)
      if (rnd() > 0.985) avg = 60 + rnd() * 120 // 污染事件
    } else if (id === 'co2') {
      avg = Math.max(420, diurnal(t, 780, 480, -4) + (rnd() - 0.5) * 120)
      if (rnd() > 0.97) avg = 1400 + rnd() * 900 // 关窗聚集
    } else if (id === 'tvoc') {
      avg = Math.max(0, 30 + (rnd() - 0.5) * 30)
      if (rnd() > 0.985) avg = 700 + rnd() * 1400 // 0→高→回落的毛刺
    } else if (id === 'temperature') {
      avg = diurnal(t, 22.5, 3.5, -3) + (rnd() - 0.5)
    } else {
      avg = diurnal(t, 62, 16, 2) + (rnd() - 0.5) * 6
    }
    avg = Math.round(avg * 100) / 100
    const max = Math.round((avg * (1 + rnd() * 0.35)) * 100) / 100
    detail.push({ t, avg, max })
  }
  const byDay = new Map<number, Point[]>()
  for (const p of detail) {
    const d = new Date(p.t); d.setHours(0, 0, 0, 0)
    const arr = byDay.get(d.getTime()) ?? []; arr.push(p); byDay.set(d.getTime(), arr)
  }
  const daily: Point[] = []
  for (const [t, arr] of [...byDay.entries()].sort((a, b) => a[0] - b[0])) {
    const max = Math.max(...arr.map((x) => x.max))
    const avg = arr.reduce((s, x) => s + x.avg, 0) / arr.length
    daily.push({ t, avg: Math.round(avg * 100) / 100, max: Math.round(max * 100) / 100 })
  }
  return { detail, daily }
}

export class MockDataSource implements DataSource {
  fetchHistory(): Promise<HistoryData> {
    const detail = {} as Record<MetricId, Point[]>
    const daily = {} as Record<MetricId, Point[]>
    for (const id of METRIC_IDS) {
      const g = genMetric(id, 30)
      detail[id] = g.detail
      daily[id] = g.daily
    }
    return new Promise((res) => setTimeout(() => res({ detail, daily }), 150))
  }

  subscribeLive(cb: (snap: LiveMap, status: import('./provider').LiveStatus) => void): () => void {
    const vals = {} as Record<MetricId, number>
    vals.pm25 = 18 + rnd() * 20
    vals.co2 = 620 + rnd() * 260
    vals.tvoc = 20 + rnd() * 40
    vals.temperature = 22 + rnd() * 2
    vals.humidity = 55 + rnd() * 12
    const emit = () => {
      const snap = {} as LiveMap
      for (const id of METRIC_IDS) {
        const cur: LiveSnapshot = { metric: id, value: Math.round(vals[id] * 100) / 100, ts: Date.now(), online: true }
        snap[id] = cur
      }
      cb(snap, 'live')
    }
    emit()
    const iv = setInterval(() => {
      vals.pm25 = Math.max(1, vals.pm25 + (rnd() - 0.5) * 6)
      vals.co2 = Math.max(420, vals.co2 + (rnd() - 0.5) * 30)
      vals.tvoc = Math.max(0, vals.tvoc + (rnd() - 0.5) * 12)
      if (rnd() > 0.93) vals.tvoc = 700 + rnd() * 1200
      vals.temperature += (rnd() - 0.5) * 0.3
      vals.humidity += (rnd() - 0.5) * 1
      emit()
    }, 4000)
    return () => clearInterval(iv)
  }
}
