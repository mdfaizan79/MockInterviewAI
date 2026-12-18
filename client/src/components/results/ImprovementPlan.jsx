import { useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { CheckCheck, Circle, ListTodo, RotateCcw, Sparkles, Target } from 'lucide-react'
import { STORAGE_KEYS } from '../../lib/constants'
import { cx } from '../ui/cx'

const TASK_PREFIX = /^(?:[-*•]|\d+[.)])\s+/
const SECTION_PREFIX = /^(?:#{1,6}\s*|🔴|🟡|🟢|📅|📌|✅|🎯|🧭|💡)/u

const cleanInline = (value) => String(value || '')
  .replace(/\*\*/g, '')
  .replace(/`/g, '')
  .replace(/^#{1,6}\s*/, '')
  .trim()

const isTask = (line) => TASK_PREFIX.test(line)
const isSection = (line) => !isTask(line) && (SECTION_PREFIX.test(line) || /^\*\*[^*]+\*\*$/.test(line))

function readStore(key) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export default function ImprovementPlan({ plan = '', sessionId, className = '' }) {
  const reduce = useReducedMotion()
  const storageKey = STORAGE_KEYS.roadmap(sessionId || 'unknown')
  const [done, setDone] = useState(() => readStore(storageKey))

  useEffect(() => { setDone(readStore(storageKey)) }, [storageKey])

  const lines = useMemo(
    () => String(plan || '')
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean),
    [plan],
  )

  const tasks = useMemo(
    () => lines
      .map((line, index) => ({ line, index }))
      .filter(item => isTask(item.line) || (!isSection(item.line) && item.line.length > 40))
      .map(item => ({
        ...item,
        id: `task-${item.index}-${cleanInline(item.line).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`,
        label: cleanInline(item.line.replace(TASK_PREFIX, '')),
      })),
    [lines],
  )

  const taskIds = useMemo(() => new Set(tasks.map(task => task.id)), [tasks])
  const completed = tasks.filter(task => done[task.id]).length
  const percent = tasks.length ? Math.round((completed / tasks.length) * 100) : 0

  useEffect(() => {
    try { window.localStorage.setItem(storageKey, JSON.stringify(done)) } catch { /* storage optional */ }
  }, [done, storageKey])

  const toggle = (id) => setDone(previous => {
    const next = { ...previous }
    if (next[id]) delete next[id]
    else next[id] = true
    return next
  })

  const markAll = () => setDone(Object.fromEntries([...taskIds].map(id => [id, true])))
  const reset = () => setDone({})

  if (!lines.length) return null

  return (
    <section className={cx('card relative min-w-0 overflow-hidden p-4 xs:p-5 sm:p-6', className)} aria-labelledby="plan-title">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-violet-600/15 blur-[100px]" />
        <div className="absolute -left-16 bottom-0 h-48 w-48 rounded-full bg-lime-500/10 blur-[90px]" />
      </div>

      <div className="relative min-w-0">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="flex min-w-0 flex-wrap items-center gap-1.5 break-words-safe text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">Generated for you</span>
            </p>
            <h2 id="plan-title" className="mt-1 break-words-safe font-display text-xl font-semibold tracking-tight text-ink">Improvement roadmap</h2>
            <p className="mt-1 max-w-xl break-words-safe text-xs leading-relaxed text-ink-muted">
              A focused plan based on this round. Tick items off as you close the gaps.
            </p>
          </div>
          {tasks.length > 0 && (
            <div className="flex shrink-0 items-center gap-2">
              <div className="text-right">
                <p className="font-mono text-sm font-bold text-ink">{completed}/{tasks.length}</p>
                <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-ink-muted">done</p>
              </div>
              <div className="relative h-10 w-10">
                <svg viewBox="0 0 36 36" className="h-10 w-10 -rotate-90" aria-hidden>
                  <circle cx="18" cy="18" r="15" fill="none" strokeWidth="3.5" className="stroke-white/10" />
                  <circle
                    cx="18" cy="18" r="15" fill="none" strokeWidth="3.5" strokeLinecap="round"
                    stroke={percent === 100 ? '#a3e635' : '#7c5cff'}
                    strokeDasharray={`${(percent / 100) * 94.2} 94.2`}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-bold text-ink">{percent}%</span>
              </div>
            </div>
          )}
        </div>

        {tasks.length > 0 && (
          <div className="mt-4 flex min-w-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={markAll}
              disabled={completed === tasks.length}
              className="inline-flex min-h-11 min-w-11 max-w-full items-center justify-center gap-1.5 break-words-safe rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] font-semibold text-ink-muted transition hover:border-lime-400/40 hover:text-ink disabled:opacity-40"
            >
              <CheckCheck className="h-3.5 w-3.5 shrink-0" aria-hidden /> Mark all done
            </button>
            <button
              type="button"
              onClick={reset}
              disabled={!completed}
              className="inline-flex min-h-11 min-w-11 max-w-full items-center justify-center gap-1.5 break-words-safe rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 text-[11px] font-semibold text-ink-muted transition hover:text-ink disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden /> Reset
            </button>
            {percent === 100 && (
              <span className="inline-flex max-w-full items-center gap-1.5 break-words-safe rounded-full border border-lime-400/25 bg-lime-400/10 px-2.5 py-1 text-[10px] font-bold text-lime-300">
                <Target className="h-3 w-3 shrink-0" aria-hidden /> Roadmap complete
              </span>
            )}
          </div>
        )}

        <div className="mt-5 min-w-0 space-y-2">
          {lines.map((line, index) => {
            const heading = isSection(line)
            const task = tasks.find(item => item.index === index)
            if (task) {
              const checked = Boolean(done[task.id])
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggle(task.id)}
                  aria-pressed={checked}
                  className={cx(
                    'flex min-h-11 w-full min-w-0 items-start gap-2.5 rounded-2xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                    checked
                      ? 'border-lime-400/25 bg-lime-400/[0.06]'
                      : 'border-white/[0.07] bg-white/[0.02] hover:border-violet-400/30 hover:bg-white/[0.04]',
                  )}
                >
                  <span className={cx(
                    'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition',
                    checked ? 'border-lime-400/50 bg-lime-400/20 text-lime-300' : 'border-white/20 text-transparent',
                  )}>
                    <CheckCheck className="h-2.5 w-2.5" aria-hidden />
                  </span>
                  <span className={cx(
                    'min-w-0 flex-1 break-words-safe text-left text-xs leading-relaxed transition-colors',
                    checked ? 'text-ink-muted line-through decoration-lime-400/40' : 'text-ink',
                  )}>
                    {task.label}
                  </span>
                </button>
              )
            }
            if (heading) {
              return (
                <p key={`h-${index}`} className="flex min-w-0 items-start gap-1.5 break-words-safe pt-2 text-[11px] font-bold uppercase tracking-[0.14em] text-violet-300">
                  <ListTodo className="mt-0.5 h-3 w-3 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{cleanInline(line)}</span>
                </p>
              )
            }
            return (
              <motion.p
                key={`p-${index}`}
                initial={reduce ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex min-w-0 items-start gap-1.5 break-words-safe pl-1 text-xs leading-relaxed text-ink-muted"
              >
                <Circle className="mt-1 h-1.5 w-1.5 shrink-0 fill-current opacity-50" aria-hidden />
                <span className="min-w-0 break-words-safe">{cleanInline(line)}</span>
              </motion.p>
            )
          })}
        </div>
      </div>
    </section>
  )
}
