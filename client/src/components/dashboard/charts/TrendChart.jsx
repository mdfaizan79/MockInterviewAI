import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import ChartCard, { ChartTooltip } from '../../charts/ChartCard'
import EmptyState from '../../ui/EmptyState'
import { TrendingUp } from 'lucide-react'
import { useReducedMotion } from '../../../hooks/useReducedMotion'
import { useInView } from '../../../hooks/useInView'
import { useMediaQuery } from '../../../hooks/useMediaQuery'

export default function TrendChart({ trend = [], range = 30 }) {
  const reduce = useReducedMotion()
  const [ref, inView] = useInView()
  const mobile = useMediaQuery('(max-width: 639px)')
  const rows = trend.slice(-range)
  const data = rows.map(entry => ({ name: entry.label, score: entry.score }))

  return (
    <ChartCard
      title="Score trend"
      subtitle={rows.length ? `Last ${rows.length} completed session${rows.length === 1 ? '' : 's'}` : 'No completed sessions yet'}
      className="h-full"
    >
      {data.length < 2 ? (
        <EmptyState
          icon={TrendingUp}
          title="Two sessions unlock the trend"
          description="Complete another interview and your score line will appear here."
          className="border-0 py-10"
        />
      ) : (
        <div ref={ref} className="h-52 w-full min-w-0 xs:h-56 sm:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: mobile ? -24 : -20 }}>
              <defs>
                <linearGradient id="dash-trend-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c5cff" stopOpacity={0.42} />
                  <stop offset="100%" stopColor="#7c5cff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="rgba(148,163,184,.12)" strokeDasharray="4 6" />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 10 }} interval="preserveStartEnd" minTickGap={mobile ? 28 : 18} />
              <YAxis domain={[0, 100]} ticks={mobile ? [0, 50, 100] : [0, 25, 50, 75, 100]} width={34} tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 10 }} />
              <Tooltip content={<ChartTooltip suffix="%" />} wrapperStyle={{ outline: 'none', zIndex: 20 }} />
              <Area
                type="monotone"
                dataKey="score"
                name="Score"
                stroke="#a78bfa"
                strokeWidth={2.5}
                fill="url(#dash-trend-fill)"
                dot={mobile && data.length > 12 ? false : { r: 3, fill: '#0e1525', stroke: '#a78bfa', strokeWidth: 2 }}
                activeDot={{ r: 6, fill: '#a78bfa' }}
                isAnimationActive={!reduce && inView}
                animationDuration={900}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  )
}
