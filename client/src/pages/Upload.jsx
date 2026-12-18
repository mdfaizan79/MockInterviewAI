import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle, ArrowLeft, ArrowRight, Check, FileText, Layers,
  ShieldCheck, SlidersHorizontal, Sparkles, Wand2, Zap,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Footer from '../components/layout/Footer'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import Stepper from '../components/ui/Stepper'
import { ProgressBar } from '../components/ui/Progress'
import { useToast } from '../components/ui/Toast'
import {
  GeneratingOverlay, ProofSelector, ResumeDropzone, ResumeReview, StickySummary, TestConfig,
} from '../components/upload'
import { profileAPI, messageFrom, testAPI } from '../services/api'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { useReducedMotion as useReducedMotionPref } from '../hooks/useReducedMotion'
import {
  ALL_TECHS, LEVELS, STORAGE_KEYS, TECH_GROUPS,
} from '../lib/constants'
import { canonicalSkill, matchProofSkills, proofCapacity, proofDepthCount } from '../utils/skills'
import { cx } from '../components/ui/cx'
import { useCanRender3D } from '../components/visuals/useCanRender3D'
import { useMediaQuery } from '../hooks/useMediaQuery'

const UploadScannerScene = lazy(() => import('../components/three/UploadScannerScene'))

const DRAFT_DEFAULTS = {
  selectedStacks: [],
  level: 'junior',
  qCount: 10,
  qTypes: ['mcq', 'true_false'],
  difficulty: { easy: 30, medium: 50, hard: 20 },
  timed: true,
  timePerQ: 90,
  tone: 'technical',
  proofSkills: [],
  proofTouched: false,
}

const STEPS = [
  { id: 'resume', label: 'Resume', description: 'Parse your CV', icon: FileText },
  { id: 'stack', label: 'Stack', description: 'What to test', icon: Layers },
  { id: 'format', label: 'Format', description: 'Shape the round', icon: SlidersHorizontal },
  { id: 'prove', label: 'Prove', description: 'Verify skills', icon: ShieldCheck },
]

const inferStacks = (skills = []) => {
  const claimed = new Set(skills.map(canonicalSkill).filter(Boolean))
  return ALL_TECHS.filter(tech => claimed.has(canonicalSkill(tech))).slice(0, 8)
}

function SavedResumeCard({ resume, onUse, busy }) {
  return (
    <div className="mb-4 rounded-3xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-400/10 text-violet-200">
            <FileText className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="break-words-safe text-sm font-semibold text-ink">Use your saved resume</p>
            <p className="break-words-safe text-xs text-ink-muted">
              {resume.fileName || 'saved resume'} · {resume.skills?.length || 0} skills
              {resume.uploadedAt ? ` · saved ${new Date(resume.uploadedAt).toLocaleDateString()}` : ''}
            </p>
          </div>
        </div>
        <Button size="sm" variant="secondary" className="w-full xs:w-auto" loading={busy} onClick={onUse}>
          {!busy && <Zap className="h-3.5 w-3.5" />} Use saved
        </Button>
      </div>
      {resume.skills?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {resume.skills.slice(0, 10).map(skill => (
            <Badge key={skill} tone="neutral">{skill}</Badge>
          ))}
          {resume.skills.length > 10 && <Badge tone="neutral">+{resume.skills.length - 10}</Badge>}
        </div>
      )}
    </div>
  )
}

export default function Upload() {
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const prefersReduced = useReducedMotionPref()
  const toast = useToast()
  const { allowed: canRender3D } = useCanRender3D()
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const showScanner = canRender3D && isDesktop

  const [draft, setDraft] = useLocalStorage(STORAGE_KEYS.wizard, DRAFT_DEFAULTS)
  const config = useMemo(() => ({ ...DRAFT_DEFAULTS, ...(draft || {}) }), [draft])
  const [searchParams, setSearchParams] = useSearchParams()
  const prefillApplied = useRef(false)

  const [step, setStep] = useState(0)
  const [maxStep, setMaxStep] = useState(0)
  const [resumeData, setResumeData] = useState(null)
  const [resumeFileName, setResumeFileName] = useState('')
  const [savedResume, setSavedResume] = useState(null)
  const [usingSaved, setUsingSaved] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState('')

  const patch = useCallback((updates) => {
    setDraft(previous => ({ ...DRAFT_DEFAULTS, ...(previous || {}), ...updates }))
  }, [setDraft])

  /**
   * Dashboard recommendations link here with a prefill query, e.g.
   * /upload?tech=SQL&level=mid&questionCount=10. Apply it once, then strip the
   * params so refreshing does not overwrite later manual changes.
   */
  useEffect(() => {
    if (prefillApplied.current) return
    prefillApplied.current = true
    const aliases = { sql: 'PostgreSQL', node: 'Node.js', js: 'JavaScript', ts: 'TypeScript', postgres: 'PostgreSQL' }
    const techParam = searchParams.get('tech') || searchParams.get('stack')
    const levelParam = searchParams.get('level')
    const countParam = searchParams.get('questionCount') || searchParams.get('qCount')
    const updates = {}

    if (techParam) {
      const stacks = techParam.split(',').map(item => item.trim()).filter(Boolean).map((item) => {
        const exact = ALL_TECHS.find(tech => canonicalSkill(tech) === canonicalSkill(item))
        return exact || aliases[item.toLowerCase()] || null
      }).filter(Boolean)
      if (stacks.length) updates.selectedStacks = [...new Set(stacks)].slice(0, 8)
    }
    if (levelParam && LEVELS.some(levelOption => levelOption.id === levelParam)) updates.level = levelParam
    if (countParam) {
      const count = Number(countParam)
      if ([10, 15, 20].includes(count)) updates.qCount = count
    }

    if (Object.keys(updates).length) patch(updates)
    if (techParam || levelParam || countParam) {
      setSearchParams((previous) => {
        const next = new URLSearchParams(previous)
        ;['tech', 'stack', 'level', 'questionCount', 'qCount', 'focus'].forEach(key => next.delete(key))
        return next
      }, { replace: true })
    }
  }, [patch, searchParams, setSearchParams])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const response = await profileAPI.get()
        if (active) setSavedResume(response.data?.user?.savedResume || null)
      } catch { /* profile optional */ }
    })()
    return () => { active = false }
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' })
  }, [step, prefersReduced])

  const { selectedStacks, level, qCount, qTypes, difficulty, timed, timePerQ, tone } = config

  const matchedProofSkills = useMemo(
    () => matchProofSkills(resumeData?.skills || [], selectedStacks),
    [resumeData, selectedStacks],
  )
  const proofSlots = proofCapacity(qCount)
  const selectedProofSkills = useMemo(() => {
    const pool = config.proofTouched
      ? (config.proofSkills || []).filter(skill => matchedProofSkills.some(match => canonicalSkill(match) === canonicalSkill(skill)))
      : matchedProofSkills
    return pool.slice(0, proofSlots)
  }, [config.proofTouched, config.proofSkills, matchedProofSkills, proofSlots])

  const plannedDepth = proofDepthCount(qCount, selectedProofSkills.length || 1)
  const handleParsed = useCallback((parsed, fileName) => {
    setResumeData(parsed)
    setResumeFileName(fileName || '')
    const inferred = inferStacks(parsed?.skills || [])
    const updates = { proofTouched: false, proofSkills: [] }
    if (inferred.length && !(config.selectedStacks || []).length) updates.selectedStacks = inferred
    patch(updates)
    if (inferred.length && !(config.selectedStacks || []).length) {
      toast.info(`Suggested ${inferred.length} stack${inferred.length === 1 ? '' : 's'} from your resume.`)
    }
  }, [config.selectedStacks, patch, toast])

  const useSavedResume = () => {
    if (!savedResume) return
    setUsingSaved(true)
    handleParsed({ ...savedResume, skills: savedResume.skills || [] }, savedResume.fileName || 'saved resume')
    setUsingSaved(false)
  }

  const replaceResume = () => {
    setResumeData(null)
    setResumeFileName('')
    patch({ proofTouched: false, proofSkills: [] })
  }

  const toggleStack = (stack) => {
    patch({
      selectedStacks: selectedStacks.includes(stack)
        ? selectedStacks.filter(item => item !== stack)
        : [...selectedStacks, stack],
    })
  }

  const toggleType = (type) => {
    patch({
      qTypes: qTypes.includes(type)
        ? (qTypes.length > 1 ? qTypes.filter(item => item !== type) : qTypes)
        : [...qTypes, type],
    })
  }

  const toggleProofSkill = (skill) => {
    if (!config.proofTouched) {
      const base = selectedProofSkills
      const exists = base.some(item => canonicalSkill(item) === canonicalSkill(skill))
      patch({
        proofTouched: true,
        proofSkills: exists
          ? base.filter(item => canonicalSkill(item) !== canonicalSkill(skill))
          : base.length >= proofSlots ? base : [...base, skill],
      })
      return
    }
    const current = config.proofSkills || []
    const exists = current.some(item => canonicalSkill(item) === canonicalSkill(skill))
    if (exists) {
      patch({ proofSkills: current.filter(item => canonicalSkill(item) !== canonicalSkill(skill)) })
    } else if (current.length < proofSlots) {
      patch({ proofSkills: [...current, skill] })
    }
  }

  const canGenerate = Boolean(resumeData && selectedStacks.length)
  const stepValid = step === 0
    ? Boolean(resumeData)
    : step === 1
      ? selectedStacks.length > 0
      : step === 2
        ? qTypes.length > 0
        : canGenerate

  const goToStep = (target) => {
    if (target < 0 || target > 3) return
    setStep(target)
    setMaxStep(current => Math.max(current, target))
  }

  const handleNext = () => {
    setGenError('')
    if (!stepValid) return
    if (step < 3) goToStep(step + 1)
    else handleGenerate()
  }

  const handleBack = () => goToStep(step - 1)

  const handleGenerate = async () => {
    if (!resumeData) { setGenError('Upload your resume first so questions can be tailored to you.'); goToStep(0); return }
    if (!selectedStacks.length) { setGenError('Pick at least one tech stack to test.'); goToStep(1); return }
    setGenError('')
    setGenerating(true)
    try {
      const response = await testAPI.generate({
        resumeText: resumeData.rawText,
        resumeSummary: resumeData.summary,
        resumeSkills: resumeData.skills || [],
        candidateName: resumeData.name,
        candidateExp: resumeData.experience,
        candidateEdu: resumeData.education,
        selectedStacks,
        proofSkills: selectedProofSkills,
        difficulty,
        questionCount: qCount,
        questionTypes: qTypes,
        timeLimit: timed ? qCount * timePerQ : 0,
        level,
        tone,
      })
      if (!response.data?.sessionId) throw new Error('The server did not return a session. Please try again.')
      try {
        window.localStorage.setItem(STORAGE_KEYS.lastConfig, JSON.stringify({
          selectedStacks, level, qCount, qTypes, difficulty, timed, timePerQ, tone,
        }))
      } catch { /* storage optional */ }
      navigate(`/test/${response.data.sessionId}`)
    } catch (error) {
      setGenerating(false)
      setGenError(messageFrom(error, 'Failed to generate your interview. Please try again.'))
    }
  }

  return (
    <div className="min-h-dvh">
      <AppHeader />

      <main className="pb-44 lg:pb-16">
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-violet-600/15 blur-[110px]" />
            <div className="absolute right-0 top-10 h-64 w-64 rounded-full bg-cyan-500/10 blur-[100px]" />
          </div>

          <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 pb-6 pt-6 sm:pb-8 sm:pt-16 lg:grid-cols-[1.15fr_.85fr] lg:pb-10">
            <div>
              <Badge tone="violet" icon={Sparkles}>Interview studio</Badge>
              <h1 className="mt-4 break-words-safe font-display text-2xl font-semibold leading-[1.08] tracking-tight text-ink xs:text-3xl sm:text-4xl lg:text-[2.9rem]">
                Design the round you{' '}
                <span className="bg-[linear-gradient(100deg,#c4b5fd,#22d3ee_55%,#a3e635)] bg-clip-text text-transparent">actually want</span>.
              </h1>
              <p className="mt-3 max-w-xl break-words-safe text-sm leading-relaxed text-ink-muted sm:text-base">
                Upload your resume, choose the stack, tune the pressure — then prove the skills you claim.
                Four focused steps. No noise.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-ink-muted">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1"><ShieldCheck className="h-3.5 w-3.5 shrink-0 text-lime-300" aria-hidden /> Proof-scored</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1"><Wand2 className="h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden /> Resume-aware</span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1"><Zap className="h-3.5 w-3.5 shrink-0 text-cyan-300" aria-hidden /> ~60s setup</span>
              </div>
            </div>
            <div className="relative hidden h-52 lg:block">
              {showScanner && (
                <Suspense fallback={null}>
                  <UploadScannerScene scanning={!resumeData} className="absolute inset-0 h-full w-full" />
                </Suspense>
              )}
              <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,var(--canvas)_78%)]" />
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4">
          <div className="card mb-6 px-4 py-3 sm:px-5">
            <Stepper
              steps={STEPS}
              current={step}
              maxReached={maxStep}
              onStepClick={goToStep}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
            <div className="min-w-0 space-y-4">
              {genError && (
                <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <div>
                    <p className="font-semibold">Could not start the interview</p>
                    <p className="mt-0.5 break-words-safe text-xs text-rose-200/80">{genError}</p>
                  </div>
                </div>
              )}

              <AnimatePresence mode="wait" initial={false}>
                <motion.section
                  key={step}
                  initial={reduce ? false : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: -16 }}
                  transition={{ duration: 0.24, ease: 'easeOut' }}
                  className="card min-w-0 p-4 xs:p-5 sm:p-6"
                  aria-label={`Step ${step + 1}: ${STEPS[step].label}`}
                >
                  {step === 0 && (
                    <div>
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">Step 01</p>
                          <h2 className="mt-1 break-words-safe font-display text-lg font-semibold text-ink xs:text-xl">Start from your resume</h2>
                          <p className="mt-1 break-words-safe text-xs leading-relaxed text-ink-muted">We read your experience and skills so questions feel like they were written for you.</p>
                        </div>
                        <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-400/10 text-violet-200 sm:flex">
                          <FileText className="h-5 w-5" aria-hidden />
                        </span>
                      </div>

                      {resumeData ? (
                        <ResumeReview
                          data={resumeData}
                          fileName={resumeFileName}
                          onChange={setResumeData}
                          onReplace={replaceResume}
                        />
                      ) : (
                        <>
                          {savedResume?.skills?.length > 0 && (
                            <SavedResumeCard resume={savedResume} onUse={useSavedResume} busy={usingSaved} />
                          )}
                          <ResumeDropzone onParsed={handleParsed} />
                          <ul className="mt-4 grid grid-cols-1 gap-2 xs:grid-cols-3">
                            {[
                              ['Experience & seniority', 'Levels the language of the round'],
                              ['Skills & projects', 'Feeds Resume Proof questions'],
                              ['Stack signals', 'Pre-selects what to test'],
                            ].map(([title, copy]) => (
                              <li key={title} className="min-w-0 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3">
                                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink">
                                  <Check className="h-3 w-3 text-lime-300" aria-hidden /> {title}
                                </p>
                                <p className="mt-1 text-[11px] leading-snug text-ink-muted">{copy}</p>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  )}

                  {step === 1 && (
                    <div className="space-y-6">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">Step 02</p>
                        <h2 className="mt-1 break-words-safe font-display text-lg font-semibold text-ink xs:text-xl">Choose your stack & level</h2>
                        <p className="mt-1 break-words-safe text-xs leading-relaxed text-ink-muted">Pick the technologies the interviewer should grill you on. Highlighted chips come from your resume.</p>
                      </div>

                      <div>
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                          <p className="text-xs font-semibold text-ink">Experience level</p>
                          <span className="text-[11px] text-ink-muted">Sets depth & expectations</span>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {LEVELS.map(item => {
                            const active = level === item.id
                            return (
                              <button
                                key={item.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => patch({ level: item.id })}
                                className={cx(
                                  'flex min-h-11 min-w-0 items-start gap-3 rounded-2xl border p-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                                  active
                                    ? 'border-violet-400/50 bg-violet-400/10'
                                    : 'border-white/10 bg-white/[0.03] hover:border-violet-400/30',
                                )}
                              >
                                <span className="text-lg leading-none" aria-hidden>{item.icon}</span>
                                <span className="min-w-0">
                                  <span className={cx('flex items-center gap-1.5 text-sm font-semibold', active ? 'text-violet-100' : 'text-ink')}>
                                    {item.label}
                                    {active && <Check className="h-3.5 w-3.5 text-lime-300" aria-hidden />}
                                  </span>
                                  <span className="mt-0.5 block break-words-safe text-[11px] leading-snug text-ink-muted">{item.sub} · {item.desc}</span>
                                </span>
                              </button>
                            )
                          })}
                        </div>
                      </div>

                      <div>
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                          <p className="text-xs font-semibold text-ink">Tech stacks</p>
                          <span className="font-mono text-[11px] text-ink-muted">{selectedStacks.length} selected</span>
                        </div>
                        <div className="space-y-4">
                          {Object.entries(TECH_GROUPS).map(([group, techs]) => {
                            const claimed = new Set((resumeData?.skills || []).map(canonicalSkill))
                            const suggested = techs.filter(tech => claimed.has(canonicalSkill(tech)))
                            return (
                              <div key={group}>
                                <p className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">
                                  {group}
                                  {suggested.length > 0 && (
                                    <span className="rounded-full border border-lime-400/25 bg-lime-400/10 px-1.5 py-0.5 text-[9px] font-bold text-lime-300">
                                      {suggested.length} from resume
                                    </span>
                                  )}
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {techs.map(tech => {
                                    const active = selectedStacks.includes(tech)
                                    const fromResume = claimed.has(canonicalSkill(tech))
                                    return (
                                      <button
                                        key={tech}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => toggleStack(tech)}
                                        className={cx(
                                          'inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]',
                                          active
                                            ? 'border-violet-400/60 bg-violet-500/90 text-white shadow-[0_10px_30px_-16px_rgba(124,92,255,.9)]'
                                            : fromResume
                                              ? 'border-lime-400/25 bg-lime-400/[0.06] text-lime-200 hover:border-lime-400/50'
                                              : 'border-white/10 bg-white/[0.03] text-ink-muted hover:border-violet-400/30 hover:text-ink',
                                        )}
                                      >
                                        {active && <Check className="h-3 w-3" aria-hidden />}
                                        {tech}
                                        {!active && fromResume && <Sparkles className="h-3 w-3 opacity-70" aria-hidden />}
                                      </button>
                                    )
                                  })}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                        {!selectedStacks.length && (
                          <p className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.07] px-3 py-2 break-words-safe text-[11px] font-medium text-amber-200/90">
                            Select at least one stack to continue. Resume highlights are a good starting point.
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div>
                      <div className="mb-5">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">Step 03</p>
                        <h2 className="mt-1 break-words-safe font-display text-lg font-semibold text-ink xs:text-xl">Shape the round</h2>
                        <p className="mt-1 break-words-safe text-xs leading-relaxed text-ink-muted">Length, formats, difficulty and pressure. Everything is adjustable.</p>
                      </div>
                      <TestConfig
                        qCount={qCount}
                        onQCount={(count) => patch({ qCount: count })}
                        qTypes={qTypes}
                        onToggleType={toggleType}
                        difficulty={difficulty}
                        onDifficulty={(value) => patch({ difficulty: value })}
                        tone={tone}
                        onTone={(value) => patch({ tone: value })}
                        timed={timed}
                        onTimed={(value) => patch({ timed: value })}
                        timePerQ={timePerQ}
                        onTimePerQ={(value) => patch({ timePerQ: value })}
                      />
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-5">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-violet-300">Step 04</p>
                        <h2 className="mt-1 break-words-safe font-display text-lg font-semibold text-ink xs:text-xl">Prove what you claim</h2>
                        <p className="mt-1 break-words-safe text-xs leading-relaxed text-ink-muted">Choose which resume skills deserve deep verification — or go straight to general questions.</p>
                      </div>

                      <ProofSelector
                        matchedSkills={matchedProofSkills}
                        selected={selectedProofSkills}
                        slots={proofSlots}
                        depth={plannedDepth}
                        questionCount={qCount}
                        onToggle={toggleProofSkill}
                        onSkip={() => patch({ proofTouched: true, proofSkills: [] })}
                      />

                      <div className="rounded-2xl border border-[var(--glass-border)] bg-white/[0.02] p-4">
                        <p className="mb-3 text-xs font-semibold text-ink">Launch checklist</p>
                        <ul className="space-y-2">
                          {[
                            { ok: Boolean(resumeData), label: resumeData ? `${resumeData.name || 'Resume'} parsed` : 'Resume parsed' },
                            { ok: selectedStacks.length > 0, label: selectedStacks.length ? `${selectedStacks.length} stack${selectedStacks.length === 1 ? '' : 's'} selected` : 'Pick a stack' },
                            { ok: qTypes.length > 0, label: `${qCount} questions · ${qTypes.length} format${qTypes.length === 1 ? '' : 's'}` },
                            { ok: true, label: timed ? `${timePerQ}s per question · auto-submit on` : 'Untimed · no auto-submit' },
                          ].map(item => (
                            <li key={item.label} className="flex min-w-0 items-center gap-2 break-words-safe text-xs">
                              <span className={cx(
                                'flex h-4 w-4 items-center justify-center rounded-full',
                                item.ok ? 'bg-lime-400/15 text-lime-300' : 'bg-white/[0.06] text-ink-muted',
                              )}>
                                {item.ok ? <Check className="h-2.5 w-2.5" aria-hidden /> : '·'}
                              </span>
                              <span className={item.ok ? 'text-ink-muted' : 'text-ink-muted/60'}>{item.label}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <p className="flex items-start gap-2 break-words-safe rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[11px] leading-relaxed text-ink-muted">
                        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-300" aria-hidden />
                        Correct answers never reach your browser before you submit. Proof labels are computed after evaluation.
                      </p>
                    </div>
                  )}
                </motion.section>
              </AnimatePresence>

              <div className="hidden items-center justify-between gap-3 lg:flex">
                <Button variant="ghost" onClick={handleBack} disabled={step === 0} className={cx(step === 0 && 'invisible')}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <div className="flex items-center gap-2">
                  {step < 3 ? (
                    <Button onClick={handleNext} disabled={!stepValid}>
                      Continue <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <span className="text-[11px] font-medium text-ink-muted">
                      Ready when you are.
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-1">
                <ProgressBar value={step === 0 ? 4 : ((step + 1) / 4) * 100} label={`Step ${step + 1} of 4`} />
              </div>
            </div>

            <StickySummary
              className="lg:sticky lg:top-24"
              resumeData={resumeData}
              fileName={resumeFileName}
              selectedStacks={selectedStacks}
              level={level}
              qCount={qCount}
              qTypes={qTypes}
              difficulty={difficulty}
              tone={tone}
              timed={timed}
              timePerQ={timePerQ}
              proofSkills={selectedProofSkills}
              slots={proofSlots}
              isFinal={step === 3}
              canGenerate={canGenerate}
              generating={generating}
              onStart={step === 3 ? handleGenerate : handleNext}
            />
          </div>

          <p className="mt-6 hidden flex-wrap items-center justify-center gap-1.5 text-center text-[11px] text-ink-muted sm:flex">
            <Sparkles className="h-3 w-3 shrink-0 text-violet-300" aria-hidden />
            Tip: press <kbd className="rounded border border-white/15 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd> to jump anywhere in the studio.
          </p>
        </div>
      </main>

      <Footer />

      <div className="mobile-action-bar fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 border-t border-[var(--glass-border)] bg-[color:var(--glass-bg-strong)] backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-2">
          <Button variant="ghost" size="sm" onClick={handleBack} disabled={step === 0} className={cx('shrink-0', step === 0 && 'invisible')}>
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden /> Back
          </Button>
          <span className="min-w-0 flex-1 truncate text-center text-[11px] font-semibold text-ink-muted">Step {step + 1} of 4</span>
          {step < 3 ? (
            <Button size="sm" onClick={handleNext} disabled={!stepValid} className="shrink-0">
              Continue <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
            </Button>
          ) : (
            <Button size="sm" onClick={handleGenerate} disabled={!canGenerate} loading={generating} className="shrink-0">
              {!generating && <Wand2 className="h-4 w-4 shrink-0" aria-hidden />} Generate
            </Button>
          )}
        </div>
      </div>

      <GeneratingOverlay
        open={generating}
        name={resumeData?.name}
        stacks={selectedStacks}
        questionCount={qCount}
        timed={timed}
        timePerQ={timePerQ}
      />
    </div>
  )
}
