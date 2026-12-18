import { Link } from 'react-router-dom'
import { ShieldCheck, ShieldAlert, ShieldQuestion } from 'lucide-react'
import Badge from '../ui/Badge'
import EmptyState from '../ui/EmptyState'
import { ProgressBar } from '../ui/Progress'
import { cx } from '../ui/cx'

const rows = [
  { key: 'proven', label: 'Proven', tone: 'lime', icon: ShieldCheck },
  { key: 'shaky', label: 'Shaky', tone: 'amber', icon: ShieldAlert },
  { key: 'notShown', label: 'Not shown', tone: 'rose', icon: ShieldQuestion },
]

export default function ProofSummary({ proof }) {
  const total = proof?.total || 0

  return (
    <div className="card h-full min-w-0 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-semibold text-ink">Resume proof</h3>
          <p className="mt-0.5 break-words-safe text-xs text-ink-muted">Claims backed by answers, not just keywords.</p>
        </div>
        <Badge tone={proof?.proven ? 'lime' : 'neutral'}>{proof?.proven || 0} proven</Badge>
      </div>

      {!total ? (
        <EmptyState
          icon={ShieldCheck}
          title="No proof yet"
          description="Take a test with Resume Proof questions to see which skills hold up."
          className="mt-4 border-0 py-8"
          action={<Link to="/upload" className="btn-secondary inline-flex min-h-11 px-3.5 py-2 text-xs font-semibold">Start a proof test</Link>}
        />
      ) : (
        <>
          <div className="mt-4 space-y-3">
            {rows.map(row => {
              const value = proof?.[row.key] || 0
              const percent = total ? Math.round((value / total) * 100) : 0
              const Icon = row.icon
              return (
                <div key={row.key}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                      <Icon className="h-3.5 w-3.5" aria-hidden /> {row.label}
                    </span>
                    <span className="shrink-0 font-mono text-ink-muted">{value} · {percent}%</span>
                  </div>
                  <ProgressBar value={percent} tone={row.tone} size="sm" />
                </div>
              )
            })}
          </div>

          {proof?.weakSkills?.length > 0 && (
            <div className="mt-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">Prove these next</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {proof.weakSkills.map(skill => (
                  <Link
                    key={skill.skill}
                    to={`/upload?tech=${encodeURIComponent(skill.skill)}`}
                    className={cx(
                      'inline-flex min-h-11 max-w-full flex-wrap items-center gap-1 break-words-safe rounded-full border px-3 py-1 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                      skill.label === 'Shaky'
                        ? 'border-amber-400/30 bg-amber-400/10 text-amber-200 hover:bg-amber-400/15'
                        : 'border-[var(--glass-border)] text-ink-muted hover:border-violet-400/30 hover:text-ink',
                    )}
                  >
                    {skill.skill} · {skill.percentage}%
                  </Link>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
