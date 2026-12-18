import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight, ChevronDown, Cloud, FileText, Layers, ShieldCheck, Sparkles, Timer, Wand2,
} from 'lucide-react'
import { INTERVIEW_STYLES, LEVELS, QUESTION_TYPES } from '../../lib/constants'
import { formatDuration } from '../../lib/formatters'
import { Button, Badge } from '../ui'
import { cx } from '../ui/cx'

const Line = ({ icon: Icon, label, children }) => (
  <div className="flex items-start justify-between gap-3 py-2">
    <span className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted">
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden /> {label}
    </span>
    <span className="min-w-0 text-right text-[11px] font-semibold text-ink">{children}</span>
  </div>
)

export default function StickySummary({
  resumeData,
  fileName,
  selectedStacks = [],
  level,
  qCount,
  qTypes = [],
  difficulty,
  tone,
  timed,
  timePerQ,
  proofSkills = [],
  slots = 1,
  isFinal = false,
  canGenerate = false,
  generating = false,
  onStart,
  className = '',
}) {
  const reduce = useReducedMotion()
  const [expanded, setExpanded] = useState(false)
  const levelMeta = LEVELS.find(item => item.id === level)
  const styleMeta = INTERVIEW_STYLES.find(item => item.id === tone)
  const typeLabels = useMemo(
    () => qTypes.map(id => QUESTION_TYPES.find(type => type.id === id)?.short || id),
    [qTypes],
  )
  const difficultyLabel = useMemo(() => {
    if (!difficulty) return '—'
    const total = (difficulty.easy || 0) + (difficulty.medium || 0) + (difficulty.hard || 0) || 1
    return `E ${Math.round((difficulty.easy / total) * 100)}% · M ${Math.round((difficulty.medium / total) * 100)}% · H ${Math.round((difficulty.hard / total) * 100)}%`
  }, [difficulty])

  return (
    <motion.aside
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className={cx('card min-w-0 overflow-hidden p-4 xs:p-5', className)}
      aria-label="Interview summary"
    >
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
          <Sparkles className="h-4 w-4 text-violet-300" aria-hidden /> Your round
        </p>
        <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] font-semibold text-ink-muted">
          <Cloud className="h-3 w-3 text-lime-300" aria-hidden /> draft saved
        </span>
      </div>

      <button
        type="button"
        onClick={() => setExpanded(current => !current)}
        aria-expanded={expanded}
        aria-controls="upload-summary-details"
        className="mt-3 inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3 py-2 text-xs font-semibold text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] lg:hidden"
      >
        <span className="min-w-0 truncate">{expanded ? 'Hide summary' : `Show summary · ${qCount} questions`}</span>
        <ChevronDown className={cx('h-4 w-4 shrink-0 transition-transform', expanded && 'rotate-180')} aria-hidden />
      </button>

      <div id="upload-summary-details" className={cx('lg:block', expanded ? 'block' : 'hidden')}>
      <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[var(--glass-border)] bg-white/[0.03] p-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-400/10 text-violet-200">
          <FileText className="h-4 w-4" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="break-words-safe text-xs font-semibold text-ink">{resumeData?.name || 'No resume yet'}</p>
          <p className="break-words-safe text-[10px] text-ink-muted">{fileName || (resumeData ? 'Saved resume' : 'Upload a PDF or DOCX')}</p>
        </div>
      </div>

      <div className="mt-4 divide-y divide-white/[0.05]">
        <Line icon={Layers} label="Stacks">
          {selectedStacks.length ? selectedStacks.slice(0, 4).join(', ') + (selectedStacks.length > 4 ? ` +${selectedStacks.length - 4}` : '') : <span className="text-ink-muted/70">Not selected</span>}
        </Line>
        <Line icon={Sparkles} label="Level">
          {levelMeta ? <span className="capitalize">{levelMeta.label}</span> : '—'}
        </Line>
        <Line icon={Wand2} label="Questions">
          {qCount} · {typeLabels.join(' / ')}
        </Line>
        <Line icon={ShieldCheck} label="Difficulty">
          {difficultyLabel}
        </Line>
        <Line icon={Sparkles} label="Style">
          {styleMeta?.label || '—'}
        </Line>
        <Line icon={Timer} label="Time">
          {timed ? formatDuration(qCount * timePerQ) : 'Untimed'}
        </Line>
        <Line icon={ShieldCheck} label="Proof">
          {proofSkills.length ? `${proofSkills.length} skill${proofSkills.length === 1 ? '' : 's'} · ${slots} slot${slots === 1 ? '' : 's'}` : 'General questions only'}
        </Line>
      </div>
      </div>

      <div className="mt-4 hidden lg:block">
        {proofSkills.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1">
            {proofSkills.slice(0, 4).map(skill => (
              <Badge key={skill} tone="violet">
                {skill}
              </Badge>
            ))}
          </div>
        )}
        <Button
          type="button"
          size="lg"
          className="w-full"
          disabled={!canGenerate || generating}
          loading={generating}
          onClick={onStart}
        >
          {!generating && (isFinal ? <Sparkles className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />)}
          {isFinal ? (generating ? 'Crafting your round…' : 'Generate interview') : 'Review & start'}
        </Button>
        <p className="mt-2 hidden break-words-safe text-center text-[10px] leading-relaxed text-ink-muted lg:block">
          {canGenerate
            ? 'Questions are generated fresh for your resume — usually under a minute.'
            : 'Add a resume and pick at least one stack to continue.'}
        </p>
      </div>
    </motion.aside>
  )
}
