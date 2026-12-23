import mqtt from 'mqtt'
import type { MetricId, HistoryData } from '../types'
import { DataSource, METRIC_IDS, TOPIC_METRIC, UPDATED_AT_TOPIC, type LiveMap, type LiveStatus } from './provider'

export interface RealConfig {
  mqttUrl: string
  historyUrl: string
  /** updated_at 超过该毫秒未更新即判定为 stale（设备停止推送） */
  staleMs?: number
  /** 刚连上、还没收到任何消息的宽限期 */
  graceMs?: number
}

export class RealDataSource implements DataSource {
  private cfg: Required<RealConfig>
  private vals: Record<MetricId, number | null> = {} as Record<MetricId, number | null>
  private updatedAt: number | null = null
  private connected = false
  private everConnected = false
  private firstConnectAt = 0

  constructor(cfg: RealConfig) {
    this.cfg = { staleMs: 180_000, graceMs: 8_000, ...cfg }
  }

  private status(): LiveStatus {
    const now = Date.now()
    if (!this.connected) return this.everConnected ? 'offline' : 'connecting'
    if (this.updatedAt != null && now - this.updatedAt < this.cfg.staleMs) return 'live'
    if (this.updatedAt == null && now - this.firstConnectAt < this.cfg.graceMs) return 'connecting'
    return this.updatedAt == null ? 'offline' : 'stale'
  }

  fetchHistory(): Promise<HistoryData> {
    return fetch(this.cfg.historyUrl, { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error('history.json ' + r.status)
        return r.json()
      })
      .then((j: { detail?: Record<string, unknown>; daily?: Record<string, unknown> }) => {
        const detail = {} as Record<MetricId, HistoryData['detail'][MetricId]>
        const daily = {} as Record<MetricId, HistoryData['daily'][MetricId]>
        for (const m of METRIC_IDS) {
          detail[m] = (j.detail?.[m] as HistoryData['detail'][MetricId]) ?? []
          daily[m] = (j.daily?.[m] as HistoryData['daily'][MetricId]) ?? []
        }
        return { detail, daily }
      })
  }

  subscribeLive(cb: (snap: LiveMap, status: LiveStatus) => void): () => void {
    const emit = () => {
      const st = this.status()
      const snap = {} as LiveMap
      const online = st === 'live'
      for (const m of METRIC_IDS) {
        snap[m] = { metric: m, value: this.vals[m] ?? null, ts: this.updatedAt, online }
      }
      cb(snap, st)
    }
    emit()

    const c = mqtt.connect(this.cfg.mqttUrl, { clean: true, reconnectPeriod: 3000 })
    c.on('connect', () => { this.connected = true; this.everConnected = true; this.firstConnectAt = Date.now(); c.subscribe('daikin/#'); emit() })
    c.on('offline', () => { this.connected = false; emit() })
    c.on('close', () => { this.connected = false; emit() })
    c.on('error', () => { this.connected = false; emit() })
    c.on('message', (topic: string, payload: Buffer) => {
      if (topic === UPDATED_AT_TOPIC) {
        const t = Number(payload.toString())
        if (Number.isFinite(t)) this.updatedAt = t * 1000
        emit()
        return
      }
      const leaf = topic.split('/').pop() || ''
      const metric = TOPIC_METRIC[leaf]
      if (!metric) return
      const v = Number(payload.toString())
      if (!Number.isFinite(v)) return
      this.vals[metric] = v
      emit()
    })
    const heartbeat = setInterval(emit, 5000)

    return () => {
      clearInterval(heartbeat)
      c.end(true)
    }
  }
}
