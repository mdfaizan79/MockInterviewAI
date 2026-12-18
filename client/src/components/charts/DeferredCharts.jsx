import { lazy, Suspense } from 'react'
import ChartCard from './ChartCard'
import { useInView } from '../../hooks/useInView'

const RadarScoreChart = lazy(() => import('./RadarScoreChart'))
const DifficultyChart = lazy(() => import('./DifficultyChart'))
const TypeDonut = lazy(() => import('./TypeDonut'))

const pulse = 'animate-pulse rounded-xl bg-white/[0.04]'

function RadarPlaceholder({ title, subtitle }) {
  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div aria-hidden className={`${pulse} h-60 w-full xs:h-64 sm:h-72`} />
    </ChartCard>
  )
}

function DifficultyPlaceholder({ title, subtitle }) {
  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div aria-hidden className={`${pulse} h-56 w-full xs:h-60`} />
    </ChartCard>
  )
}

function DonutPlaceholder({ title, subtitle }) {
  return (
    <ChartCard title={title} subtitle={subtitle}>
      <div aria-hidden className={`${pulse} h-52 w-full xs:h-56 sm:h-60`} />
      <div aria-hidden className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
        <span className="h-3 w-16 rounded-full bg-white/[0.05]" />
        <span className="h-3 w-20 rounded-full bg-white/[0.05]" />
        <span className="h-3 w-14 rounded-full bg-white/[0.05]" />
      </div>
    </ChartCard>
  )
}

function Deferred({ Chart, Placeholder, props }) {
  const [ref, inView] = useInView({ threshold: 0.01, once: true, rootMargin: '160px 0px' })
  return (
    <div ref={ref} className="min-w-0">
      {inView ? (
        <Suspense fallback={<Placeholder {...props} />}>
          <Chart {...props} />
        </Suspense>
      ) : (
        <Placeholder {...props} />
      )}
    </div>
  )
}

export function DeferredRadarScoreChart(props) {
  return <Deferred Chart={RadarScoreChart} Placeholder={RadarPlaceholder} props={props} />
}

export function DeferredDifficultyChart(props) {
  return <Deferred Chart={DifficultyChart} Placeholder={DifficultyPlaceholder} props={props} />
}

export function DeferredTypeDonut(props) {
  return <Deferred Chart={TypeDonut} Placeholder={DonutPlaceholder} props={props} />
}
