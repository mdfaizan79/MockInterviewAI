import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useInView } from '../../hooks/useInView'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import ChartCard, { ChartTooltip } from './ChartCard'

export default function ProgressLine({ data = [], title = 'Progress over time', subtitle, height = 240 }) {
  const reduce = useReducedMotion()
  const [ref, inView] = useInView()
  const mobile = useMediaQuery('(max-width: 639px)')
  const chartData = data.length ? data : [{ name: '—', score: 0 }]
  const safeHeight = Math.max(200, Number(height) || 240)
  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div ref={ref} className="w-full min-w-0" style={{ height: safeHeight }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: mobile ? -24 : -18 }}>
            <defs>
              <linearGradient id="progress-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#7c5cff" stopOpacity={0.42} />
                <stop offset="100%" stopColor="#7c5cff" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="rgba(148,163,184,.12)" strokeDasharray="4 6" />
            <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 10 }} interval="preserveStartEnd" minTickGap={mobile ? 28 : 16} />
            <YAxis domain={[0, 100]} ticks={mobile ? [0, 50, 100] : [0, 25, 50, 75, 100]} width={34} tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 10 }} />
            <Tooltip content={<ChartTooltip suffix="%" />} wrapperStyle={{ outline: 'none', zIndex: 20 }} />
            <Area
              type="monotone"
              dataKey="score"
              name="Score"
              stroke="#a78bfa"
              strokeWidth={2.5}
              fill="url(#progress-fill)"
              dot={mobile && chartData.length > 12 ? false : { r: 3, fill: '#0e1525', stroke: '#a78bfa', strokeWidth: 2 }}
              activeDot={{ r: 6, fill: '#a78bfa' }}
              isAnimationActive={!reduce && inView}
              animationDuration={900}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}

export function Sparkline({ data = [], width = 96, height = 28, color = '#22d3ee' }) {
  if (!data.length) return <span className="text-xs text-ink-muted">—</span>
  const max = Math.max(...data, 1)
  const min = Math.min(...data, 0)
  const span = max - min || 1
  const points = data.map((value, index) => {
    const x = (index / Math.max(1, data.length - 1)) * width
    const y = height - ((value - min) / span) * (height - 4) - 2
    return `${x},${y}`
  }).join(' ')
  return (
    <svg width={width} height={height} className="overflow-visible" aria-hidden>
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
    </svg>
  )
}
