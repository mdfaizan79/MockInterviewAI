import { Check, Layers, Minus } from 'lucide-react'
import Badge from '../ui/Badge'
import { compareFeatureRows, hubFeatures, statusLabel } from '../../lib/features'

const columns = [
  { key: 'format', label: 'Format' },
  { key: 'duration', label: 'Time' },
  { key: 'usesAI', label: 'Uses AI' },
  { key: 'needsResume', label: 'Resume' },
  { key: 'needsMicrophone', label: 'Microphone' },
  { key: 'scoreReport', label: 'Scored report' },
]

const BoolCell = ({ value, yes = 'Yes', no = 'No' }) => (
  <span className={value ? 'inline-flex items-center gap-1 text-ink' : 'inline-flex items-center gap-1 text-ink-muted'}>
    {value ? <Check className="h-3.5 w-3.5 text-lime-300" aria-hidden /> : <Minus className="h-3.5 w-3.5 text-ink-muted" aria-hidden />}
    {value ? yes : no}
  </span>
)

/** Responsive comparison of all eight hub features, driven by one config. */
export default function CompareTable() {
  const features = hubFeatures()
  const rows = compareFeatureRows(features)
  const statusFor = (id) => statusLabel(features.find(feature => feature.id === id))

  return (
    <section id="compare" className="page-shell scroll-mt-24" aria-labelledby="compare-title">
      <div className="mb-5 max-w-2xl">
        <p className="eyebrow"><Layers className="h-3.5 w-3.5" aria-hidden /> Compare</p>
        <h2 id="compare-title" className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
          Compare all eight rounds
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          Formats, time, AI use and requirements come straight from the shared feature config. The daily AI quota applies to AI Follow-up Interview and Voice transcription requests; other rounds have their own request limits.
        </p>
      </div>

      {/* Mobile stacked cards */}
      <div className="grid gap-3 sm:grid-cols-2 md:hidden">
        {rows.map(row => {
          const Icon = row.icon
          const badge = statusFor(row.id)
          return (
            <article key={row.id} className="card min-w-0 p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-400/10 text-violet-200">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-semibold text-ink">{row.name}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {badge && <Badge tone={row.status === 'new' ? 'lime' : row.status === 'beta' ? 'cyan' : 'neutral'}>{badge}</Badge>}
                    <span className="text-[11px] text-ink-muted">{row.format}</span>
                  </div>
                </div>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-[var(--glass-border)] pt-3 text-[11px]">
                <div><dt className="text-ink-muted">Time</dt><dd className="mt-0.5 font-semibold text-ink">{row.duration}</dd></div>
                <div><dt className="text-ink-muted">Uses AI</dt><dd className="mt-0.5"><BoolCell value={row.usesAI} yes="Yes" no="No" /></dd></div>
                <div><dt className="text-ink-muted">Resume</dt><dd className="mt-0.5"><BoolCell value={row.needsResume} yes="Needed" no="Not needed" /></dd></div>
                <div><dt className="text-ink-muted">Microphone</dt><dd className="mt-0.5"><BoolCell value={row.needsMicrophone} yes="Recommended" no="Not needed" /></dd></div>
                <div className="col-span-2"><dt className="text-ink-muted">Scored report</dt><dd className="mt-0.5"><BoolCell value={row.scoreReport} yes="Included" no="Not included" /></dd></div>
              </dl>
              <p className="mt-3 text-[11px] leading-snug text-ink-muted"><span className="font-semibold text-ink">Best for:</span> {row.bestFor}</p>
            </article>
          )
        })}
      </div>

      {/* Desktop/tablet table */}
      <div className="card hidden overflow-hidden p-0 md:block">
        <div className="overflow-x-auto overscroll-x-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--violet)]" tabIndex={0} role="region" aria-label="Feature comparison table, scroll horizontally if needed">
          <table className="w-full min-w-[44rem] border-collapse text-left text-xs">
            <caption className="sr-only">Comparison of all eight MockAI interview features</caption>
            <thead>
              <tr className="border-b border-[var(--glass-border)] text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                <th scope="col" className="px-4 py-3 font-bold">Feature</th>
                {columns.map(column => (
                  <th key={column.key} scope="col" className="px-3 py-3 font-bold">{column.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(row => {
                const Icon = row.icon
                const badge = statusFor(row.id)
                return (
                  <tr key={row.id} className="border-b border-[var(--glass-border)] align-top last:border-b-0 hover:bg-white/[0.025]">
                    <th scope="row" className="px-4 py-3.5 font-semibold text-ink">
                      <span className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-violet-400/25 bg-violet-400/10 text-violet-200">
                          <Icon className="h-3.5 w-3.5" aria-hidden />
                        </span>
                        <span className="min-w-0">
                          <span className="block">{row.name}</span>
                          <span className="mt-1 flex flex-wrap items-center gap-1.5 font-normal">
                            {badge && <Badge tone={row.status === 'new' ? 'lime' : row.status === 'beta' ? 'cyan' : 'neutral'}>{badge}</Badge>}
                            <span className="text-[10px] font-normal leading-snug text-ink-muted">{row.bestFor}</span>
                          </span>
                        </span>
                      </span>
                    </th>
                    <td className="px-3 py-3.5 text-ink-muted">{row.format}</td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-ink-muted">{row.duration}</td>
                    <td className="px-3 py-3.5"><BoolCell value={row.usesAI} /></td>
                    <td className="px-3 py-3.5"><BoolCell value={row.needsResume} /></td>
                    <td className="px-3 py-3.5"><BoolCell value={row.needsMicrophone} /></td>
                    <td className="px-3 py-3.5"><BoolCell value={row.scoreReport} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
