import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts'
import { useMediaQuery } from '@mantine/hooks'
import type { HourlyPoint, MetricConfig, Granularity } from '../types'
import { buildRows, getViewPoints } from '../lib/aggregate'
import { bandForValue, formatValue } from '../lib/bands'

export function HistoryChart({
  metric,
  points,
  granularity,
  dayISO,
}: {
  metric: MetricConfig
  points: HourlyPoint[]
  granularity: Granularity
  dayISO: string
}) {
  const hourly = granularity === 'day'
  const isMobile = useMediaQuery('(max-width: 767px)', false)
  const used = getViewPoints(points, granularity, dayISO)
  const rows = buildRows(used, metric, hourly)
  const isAQ = metric.scaleType === 'air-quality'

  // 响应式刻度密度：小屏隔几个显示一个 label
  const interval = isMobile ? (hourly ? 3 : 4) : 0
  const rotate = hourly && !isMobile

  return (
    <div style={{ position: 'relative', width: '100%', height: 320 }}>
      {/* ① 单位：置于图表左上角，横排、可读 */}
      <span
        style={{
          position: 'absolute',
          top: 2,
          left: 6,
          fontSize: 11,
          opacity: 0.65,
          zIndex: 2,
          pointerEvents: 'none',
        }}
      >
        {metric.unit}
      </span>

      <ResponsiveContainer>
        <BarChart data={rows} margin={{ top: 28, right: 6, left: 2, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(128,128,128,0.2)" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10 }}
            interval={interval}
            minTickGap={0}
            tickLine={false}
            angle={rotate ? -45 : 0}
            textAnchor={rotate ? 'end' : 'middle'}
            height={rotate ? 46 : 30}
            axisLine={{ stroke: 'rgba(128,128,128,0.3)' }}
          />
          <YAxis width={isMobile ? 38 : 46} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
          <Tooltip
            cursor={{ fill: 'rgba(128,128,128,0.08)' }}
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null
              const raw = payload[0].payload as { raw: number }
              const b = bandForValue(metric, raw.raw)
              return (
                <div
                  style={{
                    background: '#111',
                    color: '#fff',
                    padding: '6px 10px',
                    borderRadius: 8,
                    fontSize: 12,
                    border: `1px solid ${b?.color ?? '#666'}`,
                  }}
                >
                  <div>{label}</div>
                  <div style={{ fontWeight: 700 }}>
                    {formatValue(metric, raw.raw)} {metric.unit}
                  </div>
                  <div style={{ color: b?.color }}>{b?.name}</div>
                </div>
              )
            }}
          />
          {isAQ ? (
            metric.bands.map((b, i) => (
              <Bar key={i} dataKey={`b${i}`} stackId="a" fill={b.color} isAnimationActive={false} />
            ))
          ) : (
            <Bar dataKey="raw" isAnimationActive={false}>
              {rows.map((r, i) => (
                <Cell key={i} fill={bandForValue(metric, r.raw)?.color ?? '#868e96'} />
              ))}
            </Bar>
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
