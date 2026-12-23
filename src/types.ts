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
  standardName: string
  source: string
  bands: Band[]
  scaleType: ScaleType
  decimals: number
}

export interface LiveSnapshot {
  metric: MetricId
  value: number | null
  ts: number | null
  online: boolean
}

/** 一条聚合点：10 分钟明细点 或 日聚合点 */
export interface Point {
  t: number
  avg: number
  max: number
}

/** 旧类型名保留别名，减少改动面 */
export type HourlyPoint = Point

/** 后端 history.json 结构：detail=10分钟/7天，daily=每天/30天 */
export interface HistoryData {
  detail: Record<MetricId, Point[]>
  daily: Record<MetricId, Point[]>
}

/** 视图区间 */
export type ViewRange = '24h' | '3d' | '7d' | '30d'
