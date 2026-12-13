import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useInView } from '../../hooks/useInView'
import ChartCard, { ChartTooltip } from './ChartCard'

const COLORS = ['#7c5cff', '#22d3ee', '#f472b6', '#a3e635', '#fbbf24']

export default function TypeDonut({ data = [], title = 'Question types', subtitle }) {
  const reduce = useReducedMotion()
  const [ref, inView] = useInView()
  const chartData = data.length ? data : [{ name: 'No data', value: 1 }]
  const total = chartData.reduce((sum, item) => sum + (Number(item.value) || 0), 0)

  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div ref={ref} className="relative h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip content={<ChartTooltip />} />
            <Pie
              data={chartData}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="86%"
              paddingAngle={3}
              stroke="rgba(7,10,18,.9)"
              strokeWidth={2}
              isAnimationActive={!reduce && inView}
              animationDuration={800}
            >
              {chartData.map((entry, index) => (
                <Cell key={entry.name || index} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-bold text-ink">{total}</span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">questions</span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        {chartData.map((entry, index) => (
          <span key={entry.name || index} className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: COLORS[index % COLORS.length] }} />
            {entry.name}
          </span>
        ))}
      </div>
    </ChartCard>
  )
}
