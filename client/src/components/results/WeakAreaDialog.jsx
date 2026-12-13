import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Sparkles, Target, TrendingUp } from 'lucide-react'
import Button from '../ui/Button'
import Modal from '../ui/Modal'
import { LEVELS, STORAGE_KEYS } from '../../lib/constants'
import { scoreTone } from '../../lib/formatters'
import { cx } from '../ui/cx'

const DEFAULTS = {
  selectedStacks: [],
  level: 'junior',
  qCount: 10,
  qTypes: ['mcq', 'true_false', 'short_answer'],
  difficulty: { easy: 30, medium: 50, hard: 20 },
  timed: true,
  timePerQ: 90,
  tone: 'technical',
  proofSkills: [],
  proofTouched: false,
}

function readDraft() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.wizard)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export default function WeakAreaDialog({ open, onClose, categoryScores = {}, session }) {
  const navigate = useNavigate()
  const weak = useMemo(
    () => Object.entries(categoryScores || {})
      .map(([name, value]) => ({ name, pct: Math.round(Number(value?.pct) || 0) }))
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 6),
    [categoryScores],
  )

  const defaultStacks = useMemo(() => {
    const sessionStacks = Array.isArray(session?.selectedStacks) ? session.selectedStacks : []
    const weakNames = weak.filter(item => item.pct < 70).map(item => item.name)
    return (weakNames.length ? weakNames : sessionStacks).slice(0, 4)
  }, [session, weak])

  const [selected, setSelected] = useState(defaultStacks)
  const [level, setLevel] = useState(session?.level || 'junior')

  const toggle = (name) => setSelected(current => (
    current.includes(name) ? current.filter(item => item !== name) : [...current, name]
  ))

  const start = () => {
    const stacks = selected.length ? selected : defaultStacks
    const draft = {
      ...DEFAULTS,
      ...readDraft(),
      selectedStacks: stacks,
      level,
      qCount: 10,
      timed: true,
      proofTouched: false,
      proofSkills: [],
    }
    try { window.localStorage.setItem(STORAGE_KEYS.wizard, JSON.stringify(draft)) } catch { /* storage optional */ }
    onClose?.()
    navigate('/upload')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Build a weak-area round"
      description="We pre-select the stacks that cost you the most points. Your resume step stays one click away."
      size="md"
      footer={(
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={start} disabled={!selected.length && !defaultStacks.length}>
            <Sparkles className="h-4 w-4" /> Build my round
          </Button>
        </>
      )}
    >
      <div className="space-y-5">
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            <TrendingUp className="h-3.5 w-3.5 text-violet-300" aria-hidden /> Where you lost points
          </p>
          {weak.length ? (
            <div className="space-y-1.5">
              {weak.map(item => {
                const active = selected.includes(item.name)
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => toggle(item.name)}
                    aria-pressed={active}
                    className={cx(
                      'flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                      active
                        ? 'border-violet-400/50 bg-violet-400/10'
                        : 'border-white/[0.07] bg-white/[0.02] hover:border-violet-400/30',
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={cx('h-2 w-2 shrink-0 rounded-full', active ? 'bg-violet-400' : 'bg-white/20')} aria-hidden />
                      <span className="truncate text-sm font-medium text-ink">{item.name}</span>
                    </span>
                    <span className={cx('shrink-0 font-mono text-xs font-bold', scoreTone(item.pct) === 'lime' ? 'text-lime-300' : scoreTone(item.pct) === 'cyan' ? 'text-cyan-300' : scoreTone(item.pct) === 'amber' ? 'text-amber-300' : 'text-rose-300')}>
                      {item.pct}%
                    </span>
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2 text-xs text-ink-muted">
              No category breakdown was recorded, so we&apos;ll reuse this round&apos;s stacks.
            </p>
          )}
        </div>

        <div>
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            <Target className="h-3.5 w-3.5 text-cyan-300" aria-hidden /> Difficulty level
          </p>
          <div className="grid grid-cols-2 gap-2">
            {LEVELS.map(item => {
              const active = level === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLevel(item.id)}
                  aria-pressed={active}
                  className={cx(
                    'rounded-xl border px-3 py-2 text-left text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                    active ? 'border-cyan-400/50 bg-cyan-400/10 text-cyan-100' : 'border-white/[0.07] bg-white/[0.02] text-ink-muted hover:text-ink',
                  )}
                >
                  {item.label}
                </button>
              )
            })}
          </div>
        </div>

        <p className="flex items-start gap-2 rounded-xl border border-violet-400/15 bg-violet-400/[0.05] px-3 py-2.5 text-[11px] leading-relaxed text-ink-muted">
          <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden />
          This creates a fresh 10-question round. You can still change length, formats and timing in the wizard.
        </p>
      </div>
    </Modal>
  )
}
