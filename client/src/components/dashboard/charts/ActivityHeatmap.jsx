import { useMemo } from 'react'
import { CalendarDays } from 'lucide-react'
import { cx } from '../../ui/cx'

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const levelStyle = (count) => {
  if (!count) return { background: 'rgba(148,163,184,.14)' }
  if (count === 1) return { background: 'rgba(124,92,255,.30)' }
  if (count === 2) return { background: 'rgba(124,92,255,.48)' }
  if (count === 3) return { background: 'rgba(124,92,255,.66)' }
  return { background: 'rgba(163,230,53,.72)' }
}

export default function ActivityHeatmap({ days = [] }) {
  const { weeks, monthLabels } = useMemo(() => {
    if (!days.length) return { weeks: [], monthLabels: [] }
    const first = new Date(`${days[0].date}T00:00:00Z`)
    const pad = Number.isNaN(first.getTime()) ? 0 : first.getUTCDay()
    const cells = [...Array.from({ length: pad }, () => null), ...days]
    const grouped = []
    for (let index = 0; index < cells.length; index += 7) grouped.push(cells.slice(index, index + 7))
    const labels = grouped.map((week) => {
      const firstReal = week.find(Boolean)
      if (!firstReal) return ''
      const date = new Date(`${firstReal.date}T00:00:00Z`)
      const previous = grouped[grouped.indexOf(week) - 1]?.find(Boolean)
      const previousMonth = previous ? new Date(`${previous.date}T00:00:00Z`).getUTCMonth() : null
      return previousMonth !== date.getUTCMonth() ? MONTHS[date.getUTCMonth()] : ''
    })
    return { weeks: grouped, monthLabels: labels }
  }, [days])

  const total = days.reduce((sum, day) => sum + day.count, 0)

  return (
    <div className="card h-full min-w-0 p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div>
          <h3 className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-ink">
            <CalendarDays className="h-4 w-4 text-violet-300" aria-hidden /> Activity
          </h3>
          <p className="mt-0.5 text-xs text-ink-muted">
            {total} completed action{total === 1 ? '' : 's'} in the last 12 weeks
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1 text-[10px] font-semibold text-ink-muted">
          Less
          {[0, 1, 2, 3, 4].map(level => (
            <span key={level} className="h-2.5 w-2.5 rounded-[3px]" style={levelStyle(level)} aria-hidden />
          ))}
          More
        </div>
      </div>

      {!weeks.length ? (
        <p className="py-10 text-center text-sm text-ink-muted">No activity recorded yet.</p>
      ) : (
        <div className="flex max-w-full gap-1.5 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:thin]">
          <div className="flex shrink-0 flex-col gap-[3px] pr-0.5 pt-[15px]">
            {WEEKDAYS.map((day, index) => (
              <span key={`${day}-${index}`} className="flex h-2.5 w-2.5 items-center justify-center text-[8px] font-bold text-ink-muted" aria-hidden>
                {index % 2 === 1 ? day : ''}
              </span>
            ))}
          </div>
          <div className="min-w-0">
            <div className="mb-[3px] flex gap-[3px]">
              {monthLabels.map((label, index) => (
                <span key={`month-${index}`} className="h-3 w-2.5 text-[8px] font-semibold text-ink-muted" aria-hidden>
                  {label}
                </span>
              ))}
            </div>
            <div className="flex gap-[3px]" role="img" aria-label={`Activity heatmap. ${total} actions in the last 12 weeks.`}>
              {weeks.map((week, weekIndex) => (
                <div key={`week-${weekIndex}`} className="flex flex-col gap-[3px]">
                  {Array.from({ length: 7 }, (_, dayIndex) => {
                    const day = week[dayIndex]
                    if (!day) return <span key={`empty-${weekIndex}-${dayIndex}`} className="h-2.5 w-2.5" aria-hidden />
                    return (
                      <span
                        key={day.date}
                        title={`${day.date}: ${day.count} action${day.count === 1 ? '' : 's'}`}
                        className={cx('h-2.5 w-2.5 shrink-0 rounded-[3px] transition hover:ring-1 hover:ring-violet-400/60')}
                        style={levelStyle(day.count)}
                      />
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
