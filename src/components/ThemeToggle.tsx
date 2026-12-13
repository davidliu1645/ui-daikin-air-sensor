import { useMantineColorScheme, Switch, Group, Text } from '@mantine/core'

export function ThemeToggle() {
  const { colorScheme, toggleColorScheme } = useMantineColorScheme()
  const dark = colorScheme === 'dark'
  return (
    <Group gap={6} wrap="nowrap">
      <Text size="sm" c="dimmed">
        {dark ? '夜间' : '白天'}
      </Text>
      <Switch
        size="sm"
        checked={dark}
        onChange={() => toggleColorScheme()}
        title="切换白天/夜间"
      />
    </Group>
  )
}
