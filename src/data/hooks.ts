import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { dataSource } from './index'
import type { LiveMap } from './provider'
import type { HourlyPoint, MetricId } from '../types'

export function useLive(): { snap: LiveMap | null; ready: boolean } {
  const [snap, setSnap] = useState<LiveMap | null>(null)
  useEffect(() => {
    const off = dataSource.subscribeLive((s) => setSnap(s))
    return off
  }, [])
  return { snap, ready: !!snap }
}

export function useHistory() {
  return useQuery<Record<MetricId, HourlyPoint[]>>({
    queryKey: ['history'],
    queryFn: () => dataSource.fetchHistory(),
    refetchInterval: 10 * 60 * 1000, // 10 分钟刷新一次历史
    staleTime: 5 * 60 * 1000,
  })
}
