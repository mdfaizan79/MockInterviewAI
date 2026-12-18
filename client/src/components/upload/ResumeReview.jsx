import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  BadgeCheck, Briefcase, CheckCircle2, FileText, GraduationCap, Loader2,
  Pencil, Plus, RefreshCw, User, X,
} from 'lucide-react'
import { profileAPI, messageFrom } from '../../services/api'
import { Button, Chip } from '../ui'
import { useToast } from '../ui/Toast'
import { cx } from '../ui/cx'

const Row = ({ icon: Icon, label, value }) => {
  if (!value) return null
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-[var(--glass-border)] bg-white/[0.03] p-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-400/10 text-violet-300">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">{label}</p>
        <p className="mt-0.5 break-words-safe text-sm font-medium leading-snug text-ink">{value}</p>
      </div>
    </div>
  )
}

export default function ResumeReview({ data, fileName, onChange, onReplace }) {
  const reduce = useReducedMotion()
  const toast = useToast()
  const [editing, setEditing] = useState(false)
  const [newSkill, setNewSkill] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const skills = data?.skills || []

  const addSkill = () => {
    const value = newSkill.trim()
    if (!value) return
    if (!skills.some(skill => skill.toLowerCase() === value.toLowerCase())) {
      onChange?.({ ...data, skills: [...skills, value] })
    }
    setNewSkill('')
  }

  const saveToProfile = async () => {
    setSaving(true)
    try {
      await profileAPI.saveResume({ ...data, fileName: fileName || 'resume' })
      setSaved(true)
      toast.success('Resume saved to your profile.', { title: 'Saved' })
    } catch (error) {
      toast.error(messageFrom(error, 'Could not save this resume to your profile.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative min-w-0 overflow-hidden rounded-3xl border border-lime-400/25 bg-[linear-gradient(140deg,rgba(163,230,53,.08),rgba(34,211,238,.04)_45%,transparent)] p-4 xs:p-5 sm:p-6"
    >
      <div aria-hidden className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full bg-lime-400/10 blur-3xl" />

      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-lime-400/30 bg-lime-400/10 text-lime-300">
              <CheckCircle2 className="h-5 w-5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="break-words-safe font-display text-sm font-semibold text-ink">Resume parsed</p>
              <p className="text-xs text-ink-muted">
                {skills.length} skill{skills.length === 1 ? '' : 's'} detected
                {data?.projects ? ` · ${data.projects} project${data.projects === 1 ? '' : 's'}` : ''}
              </p>
            </div>
          </div>
          <span className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-ink-muted">
            <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="min-w-0 break-all">{fileName || 'resume.pdf'}</span>
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Row icon={User} label="Candidate" value={data?.name} />
          <Row icon={Briefcase} label="Experience" value={data?.experience} />
          <div className="sm:col-span-2">
            <Row icon={GraduationCap} label="Education" value={data?.education} />
          </div>
        </div>

        {data?.summary && (
          <p className="mt-4 break-words-safe whitespace-pre-line rounded-2xl border border-[var(--glass-border)] bg-white/[0.02] p-3.5 text-sm leading-relaxed text-ink-muted">
            {data.summary}
          </p>
        )}

        <div className="mt-5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-muted">
              <BadgeCheck className="h-3.5 w-3.5 text-violet-300" aria-hidden /> Skills detected
            </p>
            <button
              type="button"
              onClick={() => setEditing(current => !current)}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-1 text-[11px] font-bold text-violet-300 transition hover:bg-violet-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
            >
              {editing ? <><CheckCircle2 className="h-3.5 w-3.5" /> Done</> : <><Pencil className="h-3.5 w-3.5" /> Edit</>}
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {skills.map(skill => (
              <Chip
                key={skill}
                tone="lime"
                icon={BadgeCheck}
                onRemove={editing ? () => onChange?.({ ...data, skills: skills.filter(item => item !== skill) }) : undefined}
                removeLabel={`Remove ${skill}`}
              >
                {skill}
              </Chip>
            ))}
            {!skills.length && (
              <p className="text-xs text-ink-muted">No skills were detected — add a few manually so questions stay relevant.</p>
            )}
            {editing && (
              <span className={cx('inline-flex min-h-11 w-full max-w-full items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-400/10 py-1 pl-3 pr-1 xs:w-auto')}>
                <input
                  autoFocus
                  value={newSkill}
                  onChange={event => setNewSkill(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') { event.preventDefault(); addSkill() }
                  }}
                  placeholder="Add skill…"
                  aria-label="Add a skill"
                  className="min-w-0 flex-1 bg-transparent py-1 text-base font-semibold text-ink placeholder:text-ink-muted focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addSkill}
                  aria-label="Add skill"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-violet-200 transition hover:bg-violet-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
          <Button
            type="button"
            size="sm"
            variant={saved ? 'outline' : 'secondary'}
            loading={saving}
            disabled={saved}
            onClick={saveToProfile}
          >
            {!saving && (saved ? <BadgeCheck className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />)}
            {saved ? 'Saved to profile' : 'Save to profile'}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={onReplace}>
            <RefreshCw className="h-3.5 w-3.5" /> Replace resume
          </Button>
          {saving && <span className="text-xs text-ink-muted">Storing your resume…</span>}
        </div>
      </div>
    </motion.div>
  )
}
