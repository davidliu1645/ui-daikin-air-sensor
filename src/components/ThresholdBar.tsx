import { Stack, Text } from '@mantine/core'
import type { MetricConfig } from '../types'
import { formatValue } from '../lib/bands'

function axisMax(metric: MetricConfig): number {
  const last = metric.bands[metric.bands.length - 1]
  if (last.max !== null) return last.max
  const prev = metric.bands[metric.bands.length - 2]?.max ?? 1
  return prev * 2
}

/** 横向跨档分色条：从 0 填充到当前值，颜色随跨越的档位分段 */
export function ThresholdBar({ metric, value }: { metric: MetricConfig; value: number | null }) {
  const amax = axisMax(metric)
  const v = value == null ? 0 : Math.min(value, amax)
  let lower = 0
  const segs: { color: string; w: number }[] = []
  for (const b of metric.bands) {
    const upper = b.max === null ? v : Math.min(b.max, v)
    if (upper > lower) {
      segs.push({ color: b.color, w: ((upper - lower) / amax) * 100 })
      lower = upper
    }
    if (b.max !== null && v <= b.max) break
    if (b.max === null) break
  }
  return (
    <Stack gap={4}>
      <div
        style={{
          position: 'relative',
          height: 12,
          borderRadius: 6,
          background: 'rgba(128,128,128,0.18)',
          overflow: 'hidden',
          display: 'flex',
        }}
      >
        {segs.map((s, i) => (
          <div key={i} style={{ width: `${s.w}%`, background: s.color }} />
        ))}
      </div>
      <Text size="xs" c="dimmed">
        0 – {formatValue(metric, amax)} {metric.unit}
      </Text>
    </Stack>
  )
}
