import { useState } from 'react'
import { Group, SegmentedControl, Badge } from '@mantine/core'
import { METRICS, METRIC_ORDER } from './config/airQuality'
import type { MetricId, ViewRange, HistoryData } from './types'
import { useLive, useHistory } from './data/hooks'
import { MetricCard } from './components/MetricCard'
import { HistoryChart } from './components/HistoryChart'
import { StandardLegend } from './components/StandardLegend'
import { ThemeToggle } from './components/ThemeToggle'

const EMPTY = { detail: {}, daily: {} } as unknown as HistoryData

export default function App() {
  const { snap, status } = useLive()
  const history = useHistory()
  const [metric, setMetric] = useState<MetricId>('pm25')
  const [range, setRange] = useState<ViewRange>('24h')

  const data = history.data ?? EMPTY
  const m = METRICS[metric]

  const statusMeta = {
    live: { color: 'green', text: '实时' },
    connecting: { color: 'gray', text: '连接中…' },
    stale: { color: 'red', text: '离线 · 无新数据' },
    offline: { color: 'red', text: '离线 · 未连接' },
  }[status]

  return (
    <div className="aq-shell">
      <header className="aq-head">
        <Group justify="space-between" wrap="nowrap" gap="md">
          <div>
            <h1 className="aq-title">大金空气监测</h1>
            <div className="aq-sub">美国 EPA · ASHRAE · 欧盟标准</div>
          </div>
          <Group gap="sm" wrap="nowrap">
            <Badge className="aq-status" color={statusMeta.color} variant={status === 'live' ? 'dot' : 'light'}>
              {statusMeta.text}
            </Badge>
            <ThemeToggle />
          </Group>
        </Group>
      </header>

      <main className="aq-main">
        <section className="aq-cards">
          {METRIC_ORDER.map((id) => (
            <MetricCard
              key={id}
              metric={METRICS[id]}
              snap={snap?.[id] ?? { metric: id, value: null, ts: null, online: false }}
              active={id === metric}
              onSelect={() => setMetric(id)}
            />
          ))}
        </section>

        <section className="aq-panel">
          <Group justify="space-between" align="center" mb="md" wrap="nowrap">
            <div className="aq-panel-title">历史 · {m.label}</div>
            <SegmentedControl
              size="sm"
              radius="xl"
              value={range}
              onChange={(v) => setRange(v as ViewRange)}
              data={[
                { label: '近24小时', value: '24h' },
                { label: '近3天', value: '3d' },
                { label: '近7天', value: '7d' },
                { label: '近30天', value: '30d' },
              ]}
            />
          </Group>

          {history.isLoading ? (
            <div className="aq-empty">加载历史…</div>
          ) : (
            <HistoryChart metric={m} data={data} range={range} />
          )}
        </section>

        <section className="aq-panel">
          <StandardLegend metric={m} />
        </section>
      </main>
    </div>
  )
}
