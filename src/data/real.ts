import mqtt from 'mqtt'
import type { MetricId, HourlyPoint } from '../types'
import { DataSource, METRIC_IDS, TOPIC_METRIC, type LiveMap } from './provider'

export interface RealConfig {
  mqttUrl: string // 例 ws://192.168.24.10:9001/mqtt
  historyUrl: string // 例 ./history.json
  /** 超过该毫秒无更新视为离线 */
  staleMs?: number
}

/**
 * 线上数据源：实时走 mosquitto WebSocket（topic daikin/*），
 * 历史走桥接导出的 history.json。前端仍为纯静态。
 */
export class RealDataSource implements DataSource {
  private cfg: Required<RealConfig>
  private last: Record<MetricId, number> = {} as Record<MetricId, number>
  private vals: Record<MetricId, number | null> = {} as Record<MetricId, number | null>

  constructor(cfg: RealConfig) {
    this.cfg = { staleMs: 90_000, ...cfg }
  }

  fetchHistory(): Promise<Record<MetricId, HourlyPoint[]>> {
    return fetch(this.cfg.historyUrl, { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error('history.json ' + r.status)
        return r.json()
      })
      .then((j: { series?: Record<string, HourlyPoint[]> }) => {
        const out = {} as Record<MetricId, HourlyPoint[]>
        for (const m of METRIC_IDS) out[m] = j.series?.[m] ?? []
        return out
      })
  }

  subscribeLive(cb: (snap: LiveMap) => void): () => void {
    const init = {} as LiveMap
    for (const m of METRIC_IDS) init[m] = { metric: m, value: null, ts: null, online: false }
    cb(init)

    const emit = () => {
      const now = Date.now()
      const snap = {} as LiveMap
      for (const m of METRIC_IDS) {
        const ts = this.last[m]
        snap[m] = {
          metric: m,
          value: this.vals[m] ?? null,
          ts: ts ?? null,
          online: !!ts && now - ts < this.cfg.staleMs,
        }
      }
      cb(snap)
    }

    const c = mqtt.connect(this.cfg.mqttUrl, { clean: true, reconnectPeriod: 3000 })
    c.on('message', (topic: string, payload: Buffer) => {
      const leaf = topic.split('/').pop() || ''
      const metric = TOPIC_METRIC[leaf]
      if (!metric) return
      const v = Number(payload.toString())
      if (!Number.isFinite(v)) return
      this.vals[metric] = v
      this.last[metric] = Date.now()
      emit()
    })
    c.on('connect', () => c.subscribe('daikin/#'))
    const heartbeat = setInterval(emit, 5000)

    return () => {
      clearInterval(heartbeat)
      c.end(true)
    }
  }
}
