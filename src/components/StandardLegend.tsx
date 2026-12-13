import { Table, Text, Group, Anchor, Badge } from '@mantine/core'
import type { MetricConfig } from '../types'

export function StandardLegend({ metric }: { metric: MetricConfig }) {
  let lower = 0
  return (
    <div>
      <Group gap={6} mb={8} wrap="wrap">
        <Text fw={700}>{metric.label} 分档标准</Text>
        <Badge variant="light" size="sm">
          {metric.standardName}
        </Badge>
      </Group>
        <Table highlightOnHover fz="sm">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>档位</Table.Th>
              <Table.Th>范围 ({metric.unit})</Table.Th>
              <Table.Th>含义</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {metric.bands.map((b, i) => {
              const range = `${fmt(lower)} – ${b.max === null ? '∞' : fmt(b.max)}`
              lower = b.max ?? lower
              return (
                <Table.Tr key={i}>
                  <Table.Td style={{ whiteSpace: 'nowrap' }}>
                    <Group gap={6} wrap="nowrap">
                      <span
                        style={{
                          width: 12,
                          height: 12,
                          borderRadius: 3,
                          background: b.color,
                          display: 'inline-block',
                          flexShrink: 0,
                        }}
                      />
                      {b.name}
                    </Group>
                  </Table.Td>
                  <Table.Td style={{ whiteSpace: 'nowrap' }}>{range}</Table.Td>
                  <Table.Td style={{ wordBreak: 'break-word' }}>{b.desc}</Table.Td>
                </Table.Tr>
              )
            })}
          </Table.Tbody>
        </Table>
      {/* ② 长链接自动断行，不溢出容器 */}
      <Anchor
        href={metric.source}
        target="_blank"
        size="xs"
        c="dimmed"
        mt={8}
        style={{ overflowWrap: 'anywhere', wordBreak: 'break-all', display: 'inline-block', maxWidth: '100%' }}
      >
        标准出处：{metric.source}
      </Anchor>
    </div>
  )
}

function fmt(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}
