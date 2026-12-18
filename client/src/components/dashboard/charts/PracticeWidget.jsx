import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { Brain } from 'lucide-react'
import ChartCard, { ChartTooltip } from '../../charts/ChartCard'
import { useReducedMotion } from '../../../hooks/useReducedMotion'
import { useInView } from '../../../hooks/useInView'

const COLORS = ['#fbbf24', '#22d3ee', '#a3e635']

export default function PracticeWidget({ practice, onReview }) {
  const reduce = useReducedMotion()
  const [ref, inView] = useInView()
  const due = (practice?.dueToday || 0) + (practice?.overdue || 0)
  const data = [
    { name: 'Due now', value: due },
    { name: 'Upcoming', value: practice?.upcoming || 0 },
    { name: 'Learned', value: practice?.learned || 0 },
  ].filter(item => item.value > 0)
  const total = data.reduce((sum, item) => sum + item.value, 0)

  return (
    <ChartCard title="Practice queue" subtitle="Spaced reviews at 1, 3 and 7 days" className="h-full">
      {!total ? (
        <div className="flex flex-col items-center py-8 text-center">
          <Brain className="h-8 w-8 text-lime-300/70" aria-hidden />
          <p className="mt-2 text-sm font-semibold text-ink">Queue is clear</p>
          <p className="mt-1 max-w-[16rem] text-xs text-ink-muted">Wrong and flagged questions return here after your next test.</p>
        </div>
      ) : (
        <>
          <div ref={ref} className="relative h-40 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip content={<ChartTooltip />} wrapperStyle={{ outline: 'none', zIndex: 20 }} />
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="60%"
                  outerRadius="86%"
                  paddingAngle={3}
                  stroke="rgba(7,10,18,.9)"
                  strokeWidth={2}
                  isAnimationActive={!reduce && inView}
                  animationDuration={800}
                >
                  {data.map((entry, index) => (
                    <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-bold text-ink">{due}</span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">due now</span>
            </div>
          </div>
          <div className="mt-2 flex min-w-0 flex-wrap gap-x-3 gap-y-1.5">
            {data.map((entry, index) => (
              <span key={entry.name} className="inline-flex items-center gap-1.5 break-words-safe text-xs text-ink-muted sm:text-[11px]">
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: COLORS[index % COLORS.length] }} />
                {entry.name}: <strong className="font-mono text-ink">{entry.value}</strong>
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={onReview}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-center text-xs font-semibold text-amber-100 transition hover:bg-amber-400/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
          >
            Review {due || total} question{due === 1 ? '' : 's'}
          </button>
        </>
      )}
    </ChartCard>
  )
}
