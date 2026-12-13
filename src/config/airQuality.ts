import type { MetricConfig, MetricId } from '../types'

/**
 * 空气指标标准配置（可编辑）。
 * - pm25: US EPA AQI 24h（2024 现行断点，来源 epa.gov / aqs.epa.gov）
 * - co2 : 美国无 EPA AQI，采用 ASHRAE 62.1 通风代理指标
 * - tvoc: 美国无 µg/m³ AQI，退到欧盟（德国 UBA 室内指导值）
 * - humidity / temperature: 非污染指标，采用舒适区间（EPA/ASHRAE）
 * 阈值与颜色均可在此调整；前端图表颜色、说明全部读取此配置。
 */
export const METRICS: Record<MetricId, MetricConfig> = {
  pm25: {
    id: 'pm25',
    label: 'PM2.5',
    unit: 'µg/m³',
    standardName: '美国 EPA · AQI（24 小时，2024 修订）',
    source: 'https://www.epa.gov/pm-pollution',
    scaleType: 'air-quality',
    decimals: 0,
    bands: [
      { name: '优', max: 9.0, color: '#2fb344', desc: '空气质量令人满意，基本无污染' },
      { name: '良', max: 35.4, color: '#e8c000', desc: '可接受，极敏感人群应减少长时间户外剧烈运动' },
      { name: '敏感人群不健康', max: 55.4, color: '#f08c00', desc: '儿童/老人/心肺疾病者应减少户外活动' },
      { name: '不健康', max: 125.4, color: '#e03131', desc: '所有人应减少户外活动' },
      { name: '非常不健康', max: 225.4, color: '#9c36b5', desc: '避免户外活动' },
      { name: '危险', max: null, color: '#7a1f3d', desc: '健康影响警报，停止户外活动' },
    ],
  },
  co2: {
    id: 'co2',
    label: 'CO₂',
    unit: 'ppm',
    standardName: '美国 ASHRAE 62.1（通风质量代理指标）',
    source: 'https://www.ashrae.org/technical-resources/standards-and-guidelines',
    scaleType: 'air-quality',
    decimals: 0,
    bands: [
      { name: '佳', max: 800, color: '#2fb344', desc: '接近室外水平，通风良好' },
      { name: '可接受', max: 1000, color: '#e8c000', desc: 'ASHRAE 建议的室内上限' },
      { name: '偏闷', max: 1500, color: '#f08c00', desc: '通风不足，可能嗜睡/注意力下降' },
      { name: '差', max: 2000, color: '#e03131', desc: '明显闷热，建议开窗通风' },
      { name: '很差', max: null, color: '#9c36b5', desc: '应立刻通风' },
    ],
  },
  tvoc: {
    id: 'tvoc',
    label: 'TVOC',
    unit: 'µg/m³',
    standardName: '欧盟 · 德国 UBA 室内指导值',
    source: 'https://www.umweltbundesamt.de/themen/gesundheit/umweltrisiken-innenraeume',
    scaleType: 'air-quality',
    decimals: 0,
    bands: [
      { name: '优', max: 200, color: '#2fb344', desc: '卫生学上无顾虑' },
      { name: '良', max: 300, color: '#e8c000', desc: '轻微关注' },
      { name: '关注', max: 1000, color: '#f08c00', desc: '不可接受水平，建议排查污染源并通风' },
      { name: '差', max: null, color: '#e03131', desc: '高浓度挥发性有机物' },
    ],
  },
  humidity: {
    id: 'humidity',
    label: '湿度',
    unit: '%RH',
    standardName: '美国 EPA / ASHRAE 舒适区间',
    source: 'https://www.epa.gov/indoor-air-quality-iaq',
    scaleType: 'comfort',
    decimals: 0,
    bands: [
      { name: '偏干', max: 30, color: '#f08c00', desc: '过干，注意加湿、护呼吸道' },
      { name: '舒适', max: 60, color: '#2fb344', desc: '推荐区间' },
      { name: '偏潮', max: null, color: '#e03131', desc: '利于霉菌/尘螨滋生' },
    ],
  },
  temperature: {
    id: 'temperature',
    label: '温度',
    unit: '°C',
    standardName: 'ASHRAE 55 热舒适参考',
    source: 'https://www.ashrae.org/technical-resources/standards-and-guidelines',
    scaleType: 'comfort',
    decimals: 1,
    bands: [
      { name: '偏冷', max: 20, color: '#4dabf7', desc: '偏低' },
      { name: '舒适', max: 26, color: '#2fb344', desc: '舒适区' },
      { name: '偏热', max: null, color: '#e03131', desc: '偏高' },
    ],
  },
}

export const METRIC_ORDER: MetricId[] = ['pm25', 'co2', 'tvoc', 'temperature', 'humidity']
