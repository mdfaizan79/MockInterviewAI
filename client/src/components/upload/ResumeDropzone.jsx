import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, CheckCircle2, FileText, Loader2, ScanLine, UploadCloud } from 'lucide-react'
import { resumeAPI, messageFrom } from '../../services/api'
import { RESUME_ACCEPTED, RESUME_MAX_BYTES } from '../../lib/constants'
import { cx } from '../ui/cx'

const STEPS = [
  'File received — checking format',
  'Reading pages and layout',
  'Extracting skills and experience',
  'Mapping your stack',
]

export default function ResumeDropzone({ onParsed, className = '' }) {
  const reduce = useReducedMotion()
  const inputRef = useRef(null)
  const timerRef = useRef(null)
  const [dragOver, setDragOver] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [step, setStep] = useState(-1)
  const [error, setError] = useState('')

  useEffect(() => () => window.clearInterval(timerRef.current), [])

  const processFile = useCallback(async (file) => {
    if (!file) return
    const ext = `.${String(file.name.split('.').pop() || '').toLowerCase()}`
    if (!RESUME_ACCEPTED.includes(ext)) {
      setError('Only PDF and DOCX files are supported. Export legacy .doc files as .docx first.')
      return
    }
    if (file.size > RESUME_MAX_BYTES) {
      setError('That file is over 5MB. Try compressing it or exporting a smaller PDF.')
      return
    }

    setError('')
    setUploading(true)
    setStep(0)
    window.clearInterval(timerRef.current)
    timerRef.current = window.setInterval(() => {
      setStep(prev => (prev < STEPS.length - 1 ? prev + 1 : prev))
    }, 850)

    try {
      const form = new FormData()
      form.append('resume', file)
      const response = await resumeAPI.parse(form)
      const data = response.data?.data || {}
      const parsed = {
        ...data,
        skills: Array.isArray(data.skills)
          ? data.skills.map(skill => String(skill).trim()).filter(Boolean)
          : [],
      }
      window.clearInterval(timerRef.current)
      setStep(STEPS.length)
      window.setTimeout(() => onParsed?.(parsed, file.name), reduce ? 0 : 320)
    } catch (parseError) {
      window.clearInterval(timerRef.current)
      setStep(-1)
      setUploading(false)
      setError(messageFrom(parseError, 'Failed to parse that resume. Please try another file.'))
    }
  }, [onParsed, reduce])

  const onDrop = (event) => {
    event.preventDefault()
    setDragOver(false)
    if (uploading) return
    processFile(event.dataTransfer.files?.[0])
  }

  return (
    <div className={cx('space-y-3', className)}>
      <div
        role="button"
        tabIndex={0}
        aria-busy={uploading}
        aria-disabled={uploading}
        onClick={() => !uploading && inputRef.current?.click()}
        onKeyDown={(event) => {
          if ((event.key === 'Enter' || event.key === ' ') && !uploading) {
            event.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(event) => { event.preventDefault(); if (!uploading) setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={cx(
          'group relative min-w-0 overflow-hidden rounded-3xl border border-dashed p-4 text-center transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] xs:p-6 sm:p-10',
          dragOver
            ? 'border-violet-400/70 bg-violet-400/[0.08] shadow-[0_0_60px_-24px_rgba(124,92,255,.8)]'
            : 'border-white/15 bg-white/[0.02] hover:border-violet-400/40 hover:bg-white/[0.04]',
          uploading && 'cursor-wait',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={RESUME_ACCEPTED.join(',')}
          aria-label="Choose resume file (PDF or DOCX)"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            processFile(file)
          }}
        />

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{ background: 'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(124,92,255,.16), transparent 70%)' }}
        />

        <AnimatePresence mode="wait">
          {uploading ? (
            <motion.div
              key="scanning"
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -8 }}
              className="relative mx-auto max-w-sm text-left"
              role="status"
              aria-live="polite"
            >
              <div className="mb-5 flex items-center gap-3 text-left">
                <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-400/10 text-cyan-300">
                  <ScanLine className="h-5 w-5" />
                  {!reduce && <span className="absolute inset-0 animate-ping rounded-2xl border border-cyan-400/40" />}
                </span>
                <div>
                  <p className="font-display text-sm font-semibold text-ink">Scanning your resume</p>
                  <p className="text-xs text-ink-muted">AI is reading between the lines…</p>
                </div>
              </div>
              <ol className="space-y-2.5">
                {STEPS.map((label, index) => {
                  const done = step > index
                  const active = step === index
                  return (
                    <li key={label} className="flex items-center gap-2.5 text-xs">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-lime-300" aria-hidden />
                      ) : active ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-300" aria-hidden />
                      ) : (
                        <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/15" aria-hidden />
                      )}
                      <span className={cx(
                        'transition-colors',
                        done ? 'text-ink-muted' : active ? 'font-semibold text-ink' : 'text-ink-muted/50',
                      )}>
                        {label}
                      </span>
                    </li>
                  )
                })}
              </ol>
              <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <motion.div
                  className="h-full rounded-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee,#a3e635)]"
                  animate={{ width: `${Math.min(96, ((step + 1) / STEPS.length) * 100)}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? undefined : { opacity: 0 }}
              className="relative"
            >
              <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--glass-border)] bg-[linear-gradient(135deg,rgba(124,92,255,.28),rgba(34,211,238,.14))] text-violet-200 shadow-[0_18px_50px_-24px_rgba(124,92,255,.8)] transition-transform duration-300 group-hover:-translate-y-1">
                <UploadCloud className="h-7 w-7" />
              </div>
              <p className="break-words-safe font-display text-base font-semibold text-ink xs:text-lg">Drop your resume to begin</p>
              <p className="mx-auto mt-1 max-w-sm break-words-safe text-sm text-ink-muted">
                PDF or DOCX, up to 5MB. We parse your experience, skills and projects locally — then craft questions around them.
              </p>
              <span className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-violet-400/30 bg-violet-400/10 px-4 py-2.5 text-xs font-semibold text-ink transition group-hover:border-violet-400/50 group-hover:bg-violet-400/15">
                <FileText className="h-4 w-4 text-violet-300" aria-hidden /> Choose file
              </span>
              <p className="mt-3 break-words-safe text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted/70">
                or drag & drop here
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {error && (
        <motion.p
          initial={reduce ? false : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          role="alert"
          className="flex min-w-0 items-start gap-2 break-words-safe rounded-2xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-xs font-medium text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{error}</span>
        </motion.p>
      )}
    </div>
  )
}
