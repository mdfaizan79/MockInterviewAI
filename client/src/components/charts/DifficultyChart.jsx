import {
  Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useInView } from '../../hooks/useInView'
import ChartCard, { ChartTooltip } from './ChartCard'

export default function DifficultyChart({ data = [], title = 'Score by difficulty', subtitle }) {
  const reduce = useReducedMotion()
  const [ref, inView] = useInView()
  const colors = { easy: '#a3e635', medium: '#fbbf24', hard: '#fb7185' }
  const chartData = data.length ? data : [
    { name: 'Easy', score: 0, total: 0 },
    { name: 'Medium', score: 0, total: 0 },
    { name: 'Hard', score: 0, total: 0 },
  ]
  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div ref={ref} className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} barSize={38} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
            <CartesianGrid vertical={false} stroke="rgba(148,163,184,.12)" strokeDasharray="4 6" />
            <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 600 }} />
            <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 10 }} />
            <Tooltip cursor={{ fill: 'rgba(124,92,255,.08)' }} content={<ChartTooltip suffix="%" />} />
            <Bar dataKey="score" radius={[8, 8, 4, 4]} isAnimationActive={!reduce && inView} animationDuration={800}>
              {chartData.map((entry, index) => (
                <Cell key={entry.name || index} fill={colors[String(entry.name).toLowerCase()] || '#7c5cff'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}
