import {
  PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip,
} from 'recharts'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useInView } from '../../hooks/useInView'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import ChartCard, { ChartTooltip } from './ChartCard'

export default function RadarScoreChart({ data = [], title = 'Skill coverage', subtitle }) {
  const reduce = useReducedMotion()
  const [ref, inView] = useInView()
  const mobile = useMediaQuery('(max-width: 479px)')
  const hasData = data.length >= 3
  const chartData = hasData ? data : [
    { subject: 'Frontend', score: 0 }, { subject: 'Backend', score: 0 }, { subject: 'Database', score: 0 },
    { subject: 'DevOps', score: 0 }, { subject: 'AI/ML', score: 0 }, { subject: 'Core CS', score: 0 },
  ]
  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div ref={ref} className="h-60 w-full min-w-0 xs:h-64 sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={chartData} outerRadius={mobile ? '60%' : '70%'}>
            <defs>
              <linearGradient id="radar-fill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#7c5cff" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.28" />
              </linearGradient>
            </defs>
            <PolarGrid stroke="rgba(148,163,184,.16)" />
            <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: mobile ? 9 : 11, fontWeight: 600 }} />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            <Tooltip content={<ChartTooltip suffix="%" />} wrapperStyle={{ outline: 'none', zIndex: 20 }} />
            <Radar
              name="Score"
              dataKey="score"
              stroke="#a78bfa"
              strokeWidth={2}
              fill="url(#radar-fill)"
              fillOpacity={1}
              isAnimationActive={!reduce && inView}
              animationDuration={900}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}
