import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { dataSource } from './index'
import type { LiveMap, LiveStatus } from './provider'
import type { HistoryData } from '../types'

export function useLive(): { snap: LiveMap | null; status: LiveStatus } {
  const [state, setState] = useState<{ snap: LiveMap; status: LiveStatus } | null>(null)
  useEffect(() => {
    const off = dataSource.subscribeLive((snap, status) => setState({ snap, status }))
    return off
  }, [])
  return { snap: state?.snap ?? null, status: state?.status ?? 'connecting' }
}

export function useHistory() {
  return useQuery<HistoryData>({
    queryKey: ['history'],
    queryFn: () => dataSource.fetchHistory(),
    refetchInterval: 5 * 60 * 1000, // 明细每 10 分钟新增，5 分钟拉一次足够
    staleTime: 2 * 60 * 1000,
  })
}
