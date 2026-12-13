import { useMemo, useState } from 'react'
import {
  Container,
  Group,
  Title,
  Text,
  SegmentedControl,
  SimpleGrid,
  Paper,
  Stack,
  Badge,
  Box,
  Select,
} from '@mantine/core'
import { METRICS, METRIC_ORDER } from './config/airQuality'
import type { Granularity, MetricId } from './types'
import { useLive, useHistory } from './data/hooks'
import { MetricCard } from './components/MetricCard'
import { HistoryChart } from './components/HistoryChart'
import { StandardLegend } from './components/StandardLegend'
import { ThemeToggle } from './components/ThemeToggle'
import { toISO } from './lib/aggregate'

export default function App() {
  const { snap } = useLive()
  const history = useHistory()
  const [metric, setMetric] = useState<MetricId>('pm25')
  const [gran, setGran] = useState<Granularity>('day')

  // 可选日期：最近一个月内（含今天）
  const dayOptions = useMemo(() => {
    const pts = history.data?.pm25 ?? []
    const today = new Date()
    const earliest = pts.length ? new Date(pts[0].t) : new Date(today.getTime() - 29 * 86400000)
    const list: string[] = []
    const d = new Date(today)
    const end = new Date(earliest)
    end.setHours(0, 0, 0, 0)
    while (d.getTime() >= end.getTime()) {
      list.push(toISO(d))
      d.setDate(d.getDate() - 1)
    }
    return list
  }, [history.data])

  const defaultDay = dayOptions[0] ?? toISO(new Date())
  const [day, setDay] = useState<string>('')
  const activeDay = day || defaultDay
  const m = METRICS[metric]

  return (
    <Container size="xl" py="md">
      <Stack gap="lg">
        <Group justify="space-between" wrap="nowrap">
          <div>
            <Title order={3}>大金空气监测</Title>
            <Text size="xs" c="dimmed">
              美国 EPA · ASHRAE · 欧盟标准
            </Text>
          </div>
          <Group gap="md">
            <Badge color={snap && METRIC_ORDER.some((x) => snap[x]?.online) ? 'green' : 'gray'} variant="dot">
              {snap && METRIC_ORDER.some((x) => snap[x]?.online) ? '实时' : '等待数据'}
            </Badge>
            <ThemeToggle />
          </Group>
        </Group>

        <SimpleGrid cols={{ base: 2, sm: 3, md: 5 }} spacing="md" verticalSpacing="md">
          {METRIC_ORDER.map((id) => (
            <MetricCard
              key={id}
              metric={METRICS[id]}
              snap={snap?.[id] ?? { metric: id, value: null, ts: null, online: false }}
              active={id === metric}
              onSelect={() => setMetric(id)}
            />
          ))}
        </SimpleGrid>

        <Paper withBorder radius="md" p="md">
          <Group justify="space-between" align="center" mb="md" wrap="nowrap">
            <Text fw={600}>历史 · {m.label}</Text>
            <Group gap="sm" wrap="nowrap">
              {gran === 'day' && (
                <Select
                  size="xs"
                  w={140}
                  value={activeDay}
                  onChange={(v) => v && setDay(v)}
                  data={dayOptions.map((d) => ({ value: d, label: d }))}
                  allowDeselect={false}
                />
              )}
              <SegmentedControl
                size="xs"
                value={gran}
                onChange={(v) => setGran(v as Granularity)}
                data={[
                  { label: '按日', value: 'day' },
                  { label: '本月', value: 'month' },
                ]}
              />
            </Group>
          </Group>

          {history.isLoading ? (
            <Box py="xl" ta="center">
              <Text c="dimmed">加载历史…</Text>
            </Box>
          ) : (
            <HistoryChart
              metric={m}
              points={history.data?.[metric] ?? []}
              granularity={gran}
              dayISO={activeDay}
            />
          )}
        </Paper>

        <Paper withBorder radius="md" p="md">
          <StandardLegend metric={m} />
        </Paper>
      </Stack>
    </Container>
  )
}
