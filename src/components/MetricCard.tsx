import type { CSSProperties } from 'react'
import { Group, Text } from '@mantine/core'
import type { MetricConfig, LiveSnapshot } from '../types'
import { bandForValue, formatValue } from '../lib/bands'
import { ThresholdBar } from './ThresholdBar'

export function MetricCard({
  metric,
  snap,
  active,
  onSelect,
}: {
  metric: MetricConfig
  snap: LiveSnapshot
  active: boolean
  onSelect: () => void
}) {
  const band = bandForValue(metric, snap.value)
  const color = band?.color ?? '#868e96'
  return (
    <button
      onClick={onSelect}
      className={'aq-card' + (active ? ' aq-card-active' : '')}
      style={active ? ({ ['--aq' as string]: color } as CSSProperties) : undefined}
    >
      <Group justify="space-between" gap={6} mb={4} wrap="nowrap">
        <Text className="aq-card-label">{metric.label}</Text>
        <span className="aq-chip" style={{ color, background: `${color}22` }}>
          {band?.name ?? '—'}
        </span>
      </Group>
      <Group gap={5} align="baseline" wrap="nowrap">
        <Text className="aq-value" style={{ color }}>
          {formatValue(metric, snap.value)}
        </Text>
        <Text className="aq-unit">{metric.unit}</Text>
      </Group>
      <div style={{ marginTop: 10 }}>
        <ThresholdBar metric={metric} value={snap.value} />
      </div>
    </button>
  )
}
