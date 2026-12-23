import type { MetricId, LiveSnapshot, HistoryData } from '../types'

export type LiveMap = Record<MetricId, LiveSnapshot>

/** 数据活跃状态：connecting=首次连接中, live=有新鲜数据, stale=连着但久无新推送, offline=未连接/断线 */
export type LiveStatus = 'connecting' | 'live' | 'stale' | 'offline'

export interface DataSource {
  subscribeLive(cb: (snap: LiveMap, status: LiveStatus) => void): () => void
  fetchHistory(): Promise<HistoryData>
}

const METRIC_IDS: MetricId[] = ['pm25', 'co2', 'tvoc', 'humidity', 'temperature']

/** topic 叶子名 → 指标（与桥接 topic 约定一致：daikin/pm25 等） */
export const TOPIC_METRIC: Record<string, MetricId> = {
  temp: 'temperature',
  humidity: 'humidity',
  co2: 'co2',
  pm25: 'pm25',
  tvoc: 'tvoc',
}

/** 桥接真实推送时间戳的 topic（僵尸数据判定用） */
export const UPDATED_AT_TOPIC = 'daikin/updated_at'

export { METRIC_IDS }
