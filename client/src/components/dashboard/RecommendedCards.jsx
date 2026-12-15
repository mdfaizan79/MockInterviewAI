import { Link } from 'react-router-dom'
import { ArrowRight, Compass, Sparkles } from 'lucide-react'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import { cx } from '../ui/cx'
import { featureTone, featureTo, getFeature } from '../../lib/features'

export default function RecommendedCards({ recommendations = [] }) {
  if (!recommendations.length) {
    return (
      <EmptyState
        icon={Compass}
        title="Recommendations appear after your first session"
        description="Finish one interview and this space will point at the weakest skill and the next best round."
        action={
          <Link to="/upload" className="btn-secondary inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold">
            Start a baseline test <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        }
      />
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {recommendations.map((item, index) => {
        const feature = getFeature(item.featureId)
        const tone = featureTone(feature)
        const Icon = feature?.icon || Sparkles
        return (
          <div key={`${item.featureId}-${index}`} className="card card-hover flex flex-col p-4">
            <div className="flex items-start justify-between gap-2">
              <span className={cx('flex h-9 w-9 items-center justify-center rounded-xl border', tone.border, tone.bg, tone.text)}>
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <Badge tone={index === 0 ? 'lime' : 'neutral'}>{index === 0 ? 'Best next' : `Pick ${index + 1}`}</Badge>
            </div>
            <h3 className="mt-2.5 font-display text-sm font-semibold text-ink">{item.title}</h3>
            <p className="mt-1 text-xs leading-snug text-ink-muted">{item.reason}</p>
            <div className="mt-auto pt-3">
              {feature ? (
                <Link
                  to={featureTo(feature, item.prefill)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-200 transition hover:text-violet-100"
                >
                  {item.cta || 'Start this'} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              ) : (
                <span className="text-xs text-ink-muted">{item.cta}</span>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
