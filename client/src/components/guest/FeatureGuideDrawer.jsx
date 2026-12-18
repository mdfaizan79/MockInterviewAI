import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight, BarChart3, CheckCircle2, ChevronLeft, ChevronRight, Clock,
  FileSearch, Info, Lightbulb, ListChecks, PlayCircle, ShieldCheck, Sparkles,
  Upload, Zap,
} from 'lucide-react'
import Drawer from '../ui/Drawer'
import Badge from '../ui/Badge'
import { cx } from '../ui/cx'
import { hubFeatures, isFeatureAvailable, statusLabel, featureTone } from '../../lib/features'

const STEP_ICONS = [Upload, FileSearch, ListChecks, PlayCircle, BarChart3]

const statusTone = (feature) => {
  if (!feature) return 'neutral'
  if (feature.status === 'new') return 'lime'
  if (feature.status === 'beta') return 'cyan'
  if (feature.status === 'coming-soon') return 'neutral'
  return 'violet'
}

const requirementLabel = (value, yes, no) => (value ? yes : no)

/**
 * Static mini previews. Every preview is hard-coded and interactive for
 * illustration only; nothing here calls an API or stores real data.
 */
export function GuideMiniPreview({ feature }) {
  const preview = feature?.guide?.preview
  const [selected, setSelected] = useState(null)
  const [ran, setRan] = useState(false)

  useEffect(() => {
    setSelected(null)
    setRan(false)
  }, [feature?.id])

  if (!preview) return null

  const label = (
    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">{preview.label}</p>
  )

  if (preview.kind === 'choice') {
    const picked = selected
    const revealed = picked !== null
    return (
      <div>
        {label}
        <div className="mt-2 rounded-2xl border border-[var(--glass-border)] bg-white/[0.025] p-3">
          <p className="text-sm font-semibold text-ink">{preview.prompt}</p>
          <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
            {preview.options.map((option, index) => {
              const correct = revealed && index === preview.answer
              const wrong = revealed && picked === index && index !== preview.answer
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSelected(index)}
                  aria-pressed={picked === index}
                  className={cx(
                    'flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                    correct
                      ? 'border-lime-400/45 bg-lime-400/10 text-lime-200'
                      : wrong
                        ? 'border-rose-400/45 bg-rose-400/10 text-rose-200'
                        : 'border-[var(--glass-border)] bg-white/[0.03] text-ink-muted hover:border-violet-400/35 hover:text-ink',
                  )}
                >
                  {option}
                  {correct && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden />}
                </button>
              )
            })}
          </div>
          {revealed && (
            <p className="mt-2.5 text-[11px] leading-relaxed text-ink-muted">
              {picked === preview.answer ? 'Correct in this static sample. ' : 'Not quite in this static sample. '}
              {preview.note}
            </p>
          )}
        </div>
      </div>
    )
  }

  if (preview.kind === 'timeline') {
    const current = selected ?? 0
    return (
      <div>
        {label}
        <div className="mt-2 rounded-2xl border border-[var(--glass-border)] bg-white/[0.025] p-3">
          <div className="flex flex-wrap gap-1.5">
            {preview.items.map((item, index) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setSelected(index)}
                aria-pressed={current === index}
                className={cx(
                  'inline-flex min-h-11 items-center rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  current === index
                    ? 'border-lime-400/45 bg-lime-400/10 text-lime-200'
                    : 'border-[var(--glass-border)] text-ink-muted hover:text-ink',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">
            {preview.items[current]?.detail}
          </p>
        </div>
      </div>
    )
  }

  if (preview.kind === 'tags') {
    const current = selected ?? 0
    const active = preview.items[current] || preview.items[0]
    const toneClass = { lime: 'border-lime-400/40 bg-lime-400/10 text-lime-200', amber: 'border-amber-400/40 bg-amber-400/10 text-amber-200', rose: 'border-rose-400/40 bg-rose-400/10 text-rose-200' }
    return (
      <div>
        {label}
        <div className="mt-2 rounded-2xl border border-[var(--glass-border)] bg-white/[0.025] p-3">
          <div className="flex flex-wrap gap-1.5">
            {preview.items.map((item, index) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setSelected(index)}
                aria-pressed={current === index}
                className={cx(
                  'inline-flex min-h-11 items-center rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  current === index ? toneClass[item.tone] || 'border-violet-400/40 bg-violet-400/10 text-violet-200' : 'border-[var(--glass-border)] text-ink-muted hover:text-ink',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">{active?.detail}</p>
        </div>
      </div>
    )
  }

  if (preview.kind === 'tabs') {
    const current = selected ?? 0
    const active = preview.items[current] || preview.items[0]
    return (
      <div>
        {label}
        <div className="mt-2 rounded-2xl border border-[var(--glass-border)] bg-white/[0.025] p-3">
          <div className="flex flex-wrap gap-1.5">
            {preview.items.map((item, index) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setSelected(index)}
                aria-pressed={current === index}
                className={cx(
                  'inline-flex min-h-11 items-center rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  current === index ? 'border-violet-400/45 bg-violet-400/10 text-violet-200' : 'border-[var(--glass-border)] text-ink-muted hover:text-ink',
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">{active?.detail}</p>
        </div>
      </div>
    )
  }

  if (preview.kind === 'chat') {
    const current = selected ?? 0
    const visible = preview.messages.slice(0, current + 1)
    return (
      <div>
        {label}
        <div className="mt-2 rounded-2xl border border-[var(--glass-border)] bg-white/[0.025] p-3">
          <div className="space-y-2">
            {visible.map((message, index) => (
              <p
                key={index}
                className={cx(
                  'max-w-[92%] rounded-2xl px-3 py-2 text-xs leading-relaxed',
                  message.from === 'ai'
                    ? 'border border-[var(--glass-border)] bg-white/[0.04] text-ink-muted'
                    : 'ml-auto border border-violet-400/25 bg-violet-400/10 text-violet-100',
                )}
              >
                {message.text}
              </p>
            ))}
          </div>
          {current < preview.messages.length - 1 ? (
            <button
              type="button"
              onClick={() => setSelected(current + 1)}
              className="mt-2.5 inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--glass-border)] px-3 py-1.5 text-[11px] font-semibold text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
            >
              Show next message <ArrowRight className="h-3 w-3" aria-hidden />
            </button>
          ) : (
            <p className="mt-2.5 text-[11px] text-ink-muted">Sample conversation only.</p>
          )}
        </div>
      </div>
    )
  }

  if (preview.kind === 'toggle') {
    const current = selected ?? 0
    const tab = preview.tabs[current] || preview.tabs[0]
    return (
      <div>
        {label}
        <div className="mt-2 rounded-2xl border border-[var(--glass-border)] bg-white/[0.025] p-3">
          <div className="flex gap-1.5" role="group" aria-label="Sample preview tabs">
            {preview.tabs.map((item, index) => (
              <button
                key={item}
                type="button"
                onClick={() => setSelected(index)}
                aria-pressed={current === index}
                className={cx(
                  'inline-flex min-h-11 items-center rounded-lg border px-3 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  current === index ? 'border-cyan-400/45 bg-cyan-400/10 text-cyan-200' : 'border-[var(--glass-border)] text-ink-muted hover:text-ink',
                )}
              >
                {item}
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-xs leading-relaxed text-ink-muted">{preview.content[tab]}</p>
        </div>
      </div>
    )
  }

  if (preview.kind === 'code') {
    return (
      <div>
        {label}
        <div className="mt-2 overflow-hidden rounded-2xl border border-[var(--glass-border)] bg-[#080d18]">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Sample editor
            <button
              type="button"
              onClick={() => setRan(value => !value)}
              className="inline-flex min-h-11 items-center rounded-lg border border-lime-400/35 bg-lime-400/10 px-3 py-1 text-[10px] font-bold text-lime-200 transition hover:bg-lime-400/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
            >
              {ran ? 'Reset visible tests' : 'Run visible tests'}
            </button>
          </div>
          <pre className="max-w-full overflow-x-auto overscroll-x-contain p-3 font-mono text-xs leading-relaxed text-cyan-100"><code>{preview.code}</code></pre>
          <div className="border-t border-white/[0.06] px-3 py-2 text-[11px] text-ink-muted" aria-live="polite">
            {ran
              ? preview.tests.map(test => (
                <p key={test} className={test.includes('failed') ? 'text-rose-300' : 'text-lime-300'}>{test}</p>
              ))
              : 'No code is executed in this static demo.'}
          </div>
        </div>
      </div>
    )
  }

  return null
}

/**
 * The shared ordered guide body used by both the guest drawer and the
 * logged-in Help → Feature guide drawer.
 */
export function FeatureGuideContent({ feature, compact = false }) {
  const scrollRef = useRef(null)
  const reduce = useReducedMotion()
  const tone = featureTone(feature)
  const Icon = feature.icon
  const guide = feature.guide
  const badge = statusLabel(feature)
  const requirements = guide.requirements || {}

  useEffect(() => {
    const container = scrollRef.current?.closest('.overflow-y-auto')
    if (container) container.scrollTop = 0
  }, [feature.id])

  if (!guide) return null

  return (
    <div ref={scrollRef} className={cx('space-y-5', compact && 'space-y-4')}>
      <div className="flex items-start gap-3">
        <span className={cx('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border', tone.border, tone.bg, tone.text)}>
          <Icon className="h-6 w-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={statusTone(feature)}>{badge || 'Ready'}</Badge>
            <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted"><Clock className="h-3 w-3" aria-hidden />{feature.duration}</span>
            <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted"><Zap className="h-3 w-3" aria-hidden />{Number(feature.aiCost) > 0 ? 'Uses AI' : 'No AI calls'}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">{feature.description}</p>
        </div>
      </div>

      <section aria-labelledby={`guide-${feature.id}-what`}>
        <h3 id={`guide-${feature.id}-what`} className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">What it is</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-ink">{guide.summary}</p>
      </section>

      <section aria-labelledby={`guide-${feature.id}-who`}>
        <h3 id={`guide-${feature.id}-who`} className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">Who it is for and when to use it</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{guide.whoFor}</p>
        <p className="mt-2 text-xs leading-relaxed text-ink-muted"><span className="font-semibold text-ink">Best for:</span> {feature.bestFor}</p>
      </section>

      <section aria-labelledby={`guide-${feature.id}-steps`}>
        <h3 id={`guide-${feature.id}-steps`} className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
          <ListChecks className="h-3.5 w-3.5" aria-hidden /> How it works
        </h3>
        <ol className="mt-2 space-y-2">
          {guide.steps.map((step, index) => {
            const StepIcon = STEP_ICONS[index % STEP_ICONS.length]
            return (
              <motion.li
                key={step}
                initial={reduce ? false : { opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: reduce ? 0 : 0.24, delay: reduce ? 0 : index * 0.035, ease: [0.16, 1, 0.3, 1] }}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--glass-border)] bg-white/[0.02] p-2.5"
              >
                <motion.span
                  initial={reduce ? false : { scale: 0.72, rotate: -8 }}
                  animate={{ scale: 1, rotate: 0 }}
                  whileHover={reduce ? undefined : { scale: 1.08, rotate: -3 }}
                  transition={{ delay: reduce ? 0 : 0.05 + index * 0.045, type: 'spring', stiffness: 380, damping: 20 }}
                  className={cx('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border', tone.border, tone.bg, tone.text)}
                >
                  <StepIcon className="h-3.5 w-3.5" aria-hidden />
                </motion.span>
                <span className="min-w-0 text-sm leading-relaxed text-ink-muted">
                  <span className="mr-1 font-mono text-[11px] font-bold text-ink">{index + 1}.</span>
                  {step}
                </span>
              </motion.li>
            )
          })}
        </ol>
      </section>

      <section aria-labelledby={`guide-${feature.id}-report`}>
        <h3 id={`guide-${feature.id}-report`} className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
          <Sparkles className="h-3.5 w-3.5" aria-hidden /> What you will see in your report
        </h3>
        <ul className="mt-2 space-y-1.5">
          {guide.reportIncludes.map(item => (
            <li key={item} className="flex items-start gap-2 text-sm text-ink-muted">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-300" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby={`guide-${feature.id}-rules`}>
        <h3 id={`guide-${feature.id}-rules`} className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Rules and limits
        </h3>
        <ul className="mt-2 space-y-1.5">
          {guide.rules.map(rule => (
            <li key={rule} className="flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet-300" aria-hidden />
              {rule}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby={`guide-${feature.id}-tips`}>
        <h3 id={`guide-${feature.id}-tips`} className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
          <Lightbulb className="h-3.5 w-3.5" aria-hidden /> Tips for best results
        </h3>
        <ul className="mt-2 space-y-1.5 rounded-2xl border border-amber-400/20 bg-amber-400/[0.05] p-3">
          {guide.tips.map(tip => (
            <li key={tip} className="text-xs leading-relaxed text-ink-muted">• {tip}</li>
          ))}
        </ul>
      </section>

      {guide.preview && (
        <section aria-labelledby={`guide-${feature.id}-preview`}>
          <h3 id={`guide-${feature.id}-preview`} className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
            <Info className="h-3.5 w-3.5" aria-hidden /> Mini preview
          </h3>
          <GuideMiniPreview feature={feature} />
        </section>
      )}

      <section aria-labelledby={`guide-${feature.id}-notes`}>
        <h3 id={`guide-${feature.id}-notes`} className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">Privacy and requirements</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <Badge tone={requirements.resume ? 'violet' : 'neutral'}>{requirementLabel(requirements.resume, 'Resume needed', 'No resume needed')}</Badge>
          <Badge tone={requirements.microphone ? 'cyan' : 'neutral'}>{requirementLabel(requirements.microphone, 'Microphone recommended', 'No microphone needed')}</Badge>
          {requirements.sandbox && <Badge tone="lime">Coding sandbox</Badge>}
        </div>
        <ul className="mt-2 space-y-1.5">
          {guide.notes.map(note => (
            <li key={note} className="text-xs leading-relaxed text-ink-muted">• {note}</li>
          ))}
        </ul>
      </section>

      {guide.faqs?.length > 0 && (
        <section aria-labelledby={`guide-${feature.id}-faqs`}>
          <h3 id={`guide-${feature.id}-faqs`} className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">Common questions</h3>
          <dl className="mt-2 space-y-2.5">
            {guide.faqs.map(item => (
              <div key={item.q} className="rounded-xl border border-[var(--glass-border)] bg-white/[0.02] p-3">
                <dt className="text-xs font-semibold text-ink">{item.q}</dt>
                <dd className="mt-1 text-xs leading-relaxed text-ink-muted">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  )
}

/**
 * Logged-in Help → Feature guide drawer. Uses the same guide content as the
 * public guest drawer so copy can never drift between the two.
 */
export default function FeatureGuideDrawer({
  open,
  onClose,
  initialFeatureId = null,
  features = null,
}) {
  // Keep the topic list referentially stable so selecting a chip does not
  // re-run the reset effect below.
  const list = useMemo(() => (features?.length ? features : hubFeatures()), [features])
  const [selectedId, setSelectedId] = useState(initialFeatureId || list[0]?.id)
  const selected = useMemo(
    () => list.find(feature => feature.id === selectedId) || list[0],
    [list, selectedId],
  )

  useEffect(() => {
    if (!open) return
    const wanted = list.find(feature => feature.id === initialFeatureId)
    setSelectedId(wanted?.id || list[0]?.id)
  }, [open, initialFeatureId, list])

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title="Feature guide"
      widthClass="w-[min(96vw,32rem)]"
    >
      <div className="mb-4">
        <p className="mb-2 text-xs text-ink-muted">Choose a feature to read what it is, how it works and what it reports.</p>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Feature guide topics">
          {list.map(feature => {
            const tone = featureTone(feature)
            const active = feature.id === selected?.id
            return (
              <button
                key={feature.id}
                type="button"
                onClick={() => setSelectedId(feature.id)}
                aria-pressed={active}
                className={cx(
                  'inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                  active ? cx(tone.border, tone.bg, tone.text) : 'border-[var(--glass-border)] text-ink-muted hover:text-ink',
                )}
              >
                {feature.name}
              </button>
            )
          })}
        </div>
      </div>
      {selected && <FeatureGuideContent feature={selected} compact />}
      {selected && (
        <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--glass-border)] pt-4">
          {isFeatureAvailable(selected) ? (
            <Link to={selected.route} onClick={onClose} className="btn-primary inline-flex min-h-11 items-center gap-2 px-4 py-2.5 text-xs">
              Open {selected.name} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          ) : (
            <span className="rounded-xl border border-[var(--glass-border)] px-3 py-2 text-xs font-semibold text-ink-muted">
              {selected.disabledReason || 'Coming soon'}
            </span>
          )}
        </div>
      )}
    </Drawer>
  )
}
