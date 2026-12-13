import { Card, Group, Badge, Text, ThemeIcon } from '@mantine/core'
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
    <Card
      withBorder
      radius="md"
      padding="md"
      h="100%"
      component="button"
      onClick={onSelect}
      style={{
        cursor: 'pointer',
        textAlign: 'left',
        width: '100%',
        borderColor: active ? color : undefined,
        borderWidth: active ? 2 : 1,
        boxShadow: active ? `0 0 0 2px ${color}33` : undefined,
        transition: 'border-color .15s, box-shadow .15s',
      }}
    >
      <Group justify="space-between" mb="xs">
        <Group gap={6}>
          <ThemeIcon color={color} variant="light" size="sm" radius="xl">
            ●
          </ThemeIcon>
          <Text fw={700}>{metric.label}</Text>
        </Group>
        <Badge color={color} variant="light">
          {band?.name ?? '—'}
        </Badge>
      </Group>
      <Group gap={4} align="baseline">
        <Text style={{ fontSize: 32, fontWeight: 800, lineHeight: 1, color }}>
          {formatValue(metric, snap.value)}
        </Text>
        <Text c="dimmed">{metric.unit}</Text>
      </Group>
      <div style={{ marginTop: 10 }}>
        <ThresholdBar metric={metric} value={snap.value} />
      </div>
    </Card>
  )
}
