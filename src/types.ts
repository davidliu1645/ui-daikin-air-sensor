export type MetricId = 'pm25' | 'co2' | 'tvoc' | 'humidity' | 'temperature'

export type ScaleType = 'air-quality' | 'comfort'

export interface Band {
  /** 档位名，如 优/良/不健康 */
  name: string
  /** 该档上限（不含）；null 表示正无穷 */
  max: number | null
  color: string
  desc: string
}

export interface MetricConfig {
  id: MetricId
  label: string
  unit: string
  /** 采用的标准名称（面向用户） */
  standardName: string
  /** 标准出处/链接说明 */
  source: string
  /** 档位按 max 升序排列，首档从 0 起 */
  bands: Band[]
  /** air-quality: 越高越差、柱状用跨档分色; comfort: 单档配色 */
  scaleType: ScaleType
  decimals: number
}

export interface LiveReading {
  value: number
  ts: number // epoch ms
}

export interface LiveSnapshot {
  metric: MetricId
  value: number | null
  ts: number | null
  online: boolean
}

/** 一条小时聚合记录 */
export interface HourlyPoint {
  t: number // 整点 epoch ms
  avg: number
  max: number
}

export interface HistorySeries {
  metric: MetricId
  points: HourlyPoint[]
}

export type Granularity = 'day' | 'month'
