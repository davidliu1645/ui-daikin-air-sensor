import type { MetricId, HourlyPoint, LiveSnapshot } from '../types'

export type LiveMap = Record<MetricId, LiveSnapshot>

/** 数据源抽象：本地 mock 与线上(实时 MQTT + history.json) 均实现此接口 */
export interface DataSource {
  /** 订阅实时读数，返回取消订阅函数 */
  subscribeLive(cb: (snap: LiveMap) => void): () => void
  /** 拉取 30 天历史（按小时点） */
  fetchHistory(): Promise<Record<MetricId, HourlyPoint[]>>
}

const METRIC_IDS: MetricId[] = ['pm25', 'co2', 'tvoc', 'humidity', 'temperature']

/** 把 topic 名映射到指标（与桥接 topic 约定一致：daikin/pm25 等） */
export const TOPIC_METRIC: Record<string, MetricId> = {
  temp: 'temperature',
  humidity: 'humidity',
  co2: 'co2',
  pm25: 'pm25',
  tvoc: 'tvoc',
}

export { METRIC_IDS }
