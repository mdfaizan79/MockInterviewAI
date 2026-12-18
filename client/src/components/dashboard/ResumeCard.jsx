import { Link } from 'react-router-dom'
import { ArrowUpRight, CheckCircle2, Circle, FileText, Upload } from 'lucide-react'
import { ProgressRing } from '../ui/Progress'
import { formatDate } from '../../lib/formatters'
import { cx } from '../ui/cx'

export default function ResumeCard({ resume }) {
  const data = resume || { exists: false, completeness: 0, checks: [] }
  const checks = data.checks || []

  return (
    <div className="card h-full min-w-0 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-200">
          <FileText className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-sm font-semibold text-ink">Resume &amp; profile</h3>
          <p className="mt-0.5 break-words-safe text-xs text-ink-muted">
            {data.exists
              ? `${data.fileName || 'Saved resume'} · ${data.skillsCount || 0} skills${data.uploadedAt ? ` · ${formatDate(data.uploadedAt)}` : ''}`
              : 'No resume saved yet.'}
          </p>
        </div>
        <ProgressRing value={data.completeness} size={56} strokeWidth={5} />
      </div>

      <ul className="mt-3 space-y-1.5">
        {checks.map(check => (
          <li key={check.id} className="flex items-center gap-2 text-xs">
            {check.done ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-lime-300" aria-hidden />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0 text-ink-muted" aria-hidden />
            )}
            <span className={cx('min-w-0 flex-1 break-words-safe', check.done ? 'text-ink-muted line-through decoration-white/20' : 'text-ink')}>
              {check.label}
            </span>
            {!check.done && check.fixHref && (
              <Link to={check.fixHref} className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-1 text-[11px] font-semibold text-violet-200 hover:text-violet-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]">
                Fix
              </Link>
            )}
          </li>
        ))}
      </ul>

      <Link
        to={data.exists ? '/profile' : '/upload'}
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-lg text-[11px] font-semibold text-violet-200 transition hover:text-violet-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
      >
        {data.exists ? 'Manage profile' : 'Upload a resume'} <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
      </Link>
      {!data.exists && (
        <span className="ml-2 inline-flex flex-wrap items-center gap-1 break-words-safe text-[11px] text-ink-muted">
          <Upload className="h-3 w-3" aria-hidden /> unlocks every resume round
        </span>
      )}
    </div>
  )
}
