import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts'
import { useMediaQuery } from '@mantine/hooks'
import type { MetricConfig, ViewRange, HistoryData, Point } from '../types'
import { seriesForView, plotValue, fullLabel, niceCeil } from '../lib/aggregate'
import { bandForValue, formatValue } from '../lib/bands'

const pad = (n: number) => String(n).padStart(2, '0')
const HOUR = 3600_000
const WINDOW_HOURS: Partial<Record<ViewRange, number>> = { '3d': 24, '7d': 36 }

function gradientStops(metric: MetricConfig, yMax: number) {
  const stops: { off: number; color: string }[] = []
  for (let i = metric.bands.length - 1; i >= 0; i--) {
    const b = metric.bands[i]
    const upper = b.max === null ? yMax : b.max
    const lower = i === 0 ? 0 : (metric.bands[i - 1].max ?? 0)
    if (lower >= yMax) continue
    stops.push({ off: Math.max(0, 1 - Math.min(upper, yMax) / yMax), color: b.color })
    stops.push({ off: Math.min(1, 1 - Math.min(lower, yMax) / yMax), color: b.color })
  }
  if (!stops.length) stops.push({ off: 0, color: '#868e96' }, { off: 1, color: '#868e96' })
  return stops
}

export function HistoryChart({ metric, data, range }: { metric: MetricConfig; data: HistoryData; range: ViewRange }) {
  const isMobile = useMediaQuery('(max-width: 767px)', false)
  const isTablet = useMediaQuery('(min-width: 768px) and (max-width: 1023px)', false)
  const gid = 'grad-' + metric.id

  const base = useMemo(() => seriesForView(data, metric.id, range), [data, metric, range])
  const winHours = WINDOW_HOURS[range]

  const tMin = base.length ? base[0].t : 0
  const tMax = base.length ? base[base.length - 1].t : 0
  const windowMs = (winHours ?? 0) * HOUR
  const panning = !!winHours && tMax - tMin > windowMs * 1.02

  // 窗口右边界（绝对 ms）；平移/切指标/换区间时重置到最新
  const [winEnd, setWinEnd] = useState(tMax)
  useEffect(() => { setWinEnd(tMax) }, [metric.id, range, tMax])

  const visible: Point[] = useMemo(() => {
    if (!panning) return base
    const s = winEnd - windowMs
    return base.filter((p) => p.t >= s && p.t <= winEnd)
  }, [base, panning, winEnd, windowMs])

  const { rows, yMax, refLines, stroke } = useMemo(() => {
    const tickHours = isMobile ? 4 : isTablet ? 3 : 2 // 窗口 ≤36h 的小时间隔
    const dayStep = isMobile ? 5 : isTablet ? 3 : 2
    const hourMode = range !== '30d'
    const rows = visible.map((p, i) => {
      const d = new Date(p.t)
      const h = d.getHours()
      const m = d.getMinutes()
      const raw = plotValue(p, range)
      let label: string
      let show: boolean
      if (hourMode) {
        label = `${pad(h)}:${pad(m)}`
        show = m === 0 && h % tickHours === 0
      } else {
        label = `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
        show = i % dayStep === 0
      }
      return { label, full: fullLabel(p, range), raw, avg: p.avg, max: p.max, show }
    })
    if (rows.length && !rows.some((r) => r.show)) {
      rows[0].show = true
      rows[rows.length - 1].show = true
    }
    const raws = rows.map((r) => r.raw)
    const dmax = raws.length ? Math.max(...raws) : 0
    const seed = dmax > 0 ? dmax : metric.bands[0].max ?? 10
    const yMax = niceCeil(seed * 1.15)
    const refLines = metric.scaleType === 'air-quality'
      ? metric.bands.filter((b) => b.max !== null && b.max < yMax).map((b) => ({ y: b.max as number, color: b.color }))
      : []
    const stroke = bandForValue(metric, dmax)?.color ?? 'var(--mantine-color-text)'
    return { rows, yMax, refLines, stroke }
  }, [visible, metric, range, isMobile, isTablet])

  // ---- 滑动平移：指针拖拽 + 触控板横向滚动，无滚动条 ----
  const wrapRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; end: number } | null>(null)
  const plotW = () => Math.max(120, (wrapRef.current?.clientWidth ?? 320) - 58)
  const applyPan = (deltaPx: number) => {
    if (!panning) return
    const deltaMs = -deltaPx * (windowMs / plotW())
    let e = winEnd + deltaMs
    e = Math.min(tMax, Math.max(tMin + windowMs, e))
    setWinEnd(e)
  }
  const onPointerDown = (e: React.PointerEvent) => { drag.current = { x: e.clientX, end: winEnd }; (e.target as Element).setPointerCapture?.(e.pointerId) }
  const onPointerMove = (e: React.PointerEvent) => { if (drag.current) applyPan(e.clientX - drag.current.x); }
  const onPointerUp = () => { drag.current = null }
  const onWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault?.(); applyPan(e.deltaX) }
  }

  const stops = gradientStops(metric, yMax)

  if (!rows.length) {
    return (
      <div style={{ height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0.55, fontSize: 14 }}>
        暂无历史数据（明细每 10 分钟累积，从今天起生长）
      </div>
    )
  }

  // 窗口时间提示
  const fmtRange = (ms: number) => {
    const d = new Date(ms)
    return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
  }
  const hint = panning
    ? `← 滑动查看 · ${fmtRange(winEnd - windowMs)} → ${fmtRange(winEnd)} →`
    : hourModeRange(range)
      ? '每 10 分钟一个点（窗口平均），保留最近 7 天'
      : '每天一根，取当天最大值，保留 30 天后自动删除'

  return (
    <div style={{ position: 'relative', width: '100%', height: 320 }}>
      <span style={{ position: 'absolute', top: 2, left: 4, fontSize: 11, opacity: 0.6, zIndex: 2, pointerEvents: 'none' }}>
        {metric.unit}
      </span>
      <div
        ref={wrapRef}
        style={{ width: '100%', height: '100%', touchAction: 'pan-y', cursor: panning ? 'grab' : 'default' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onWheel={onWheel}
      >
        <ResponsiveContainer>
          <AreaChart data={rows} margin={{ top: 24, right: 10, left: 2, bottom: 4 }}>
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                {stops.map((s, i) => (<stop key={i} offset={s.off} stopColor={s.color} stopOpacity={0.7} />))}
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="1 0" vertical={false} stroke="rgba(128,128,128,0.16)" />
            <XAxis
              dataKey="label"
              ticks={[...new Set(rows.filter((r) => r.show).map((r) => r.label))]}
              minTickGap={0}
              tick={{ fontSize: 10 }}
              tickLine={false}
              height={28}
              axisLine={{ stroke: 'rgba(128,128,128,0.28)' }}
            />
            <YAxis width={isMobile ? 38 : 46} domain={[0, yMax]} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            {refLines.map((r, i) => (<ReferenceLine key={i} y={r.y} stroke={r.color} strokeOpacity={0.28} strokeDasharray="4 4" />))}
            <Tooltip
              cursor={{ stroke: 'rgba(128,128,128,0.35)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null
                const p = payload[0].payload as { full: string; raw: number; avg: number }
                const b = bandForValue(metric, p.raw)
                return (
                  <div style={{ background: 'var(--mantine-color-body)', color: 'var(--mantine-color-text)', padding: '8px 11px', borderRadius: 12, fontSize: 12, border: `1px solid ${b?.color ?? 'rgba(128,128,128,0.3)'}`, boxShadow: '0 6px 20px rgba(0,0,0,0.14)' }}>
                    <div style={{ opacity: 0.6 }}>{p.full}</div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{formatValue(metric, p.raw)} <span style={{ fontWeight: 400, opacity: 0.6 }}>{metric.unit}</span></div>
                    {b && <div style={{ color: b.color }}>{b.name}</div>}
                    {range === '30d' && <div style={{ opacity: 0.55, marginTop: 2 }}>日均 {formatValue(metric, p.avg)}</div>}
                  </div>
                )
              }}
            />
            <Area type="monotone" dataKey="raw" stroke={stroke} strokeWidth={2} fill={`url(#${gid})`} fillOpacity={1} isAnimationActive={false} dot={false} activeDot={{ r: 3.5, strokeWidth: 0 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="aq-hint">{hint}</div>
    </div>
  )
}

function hourModeRange(range: ViewRange) {
  return range === '24h' || range === '3d' || range === '7d'
}
