import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight, Award, BarChart3, Brain, Check, ChevronDown, Clock, FileSearch,
  Flame, Layers, LineChart, Lock, Play, Plus, Quote, ShieldAlert, ShieldCheck,
  ShieldX, Sparkles, Star, Target, Upload, Wand2, Zap,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Footer from '../components/layout/Footer'
import AuroraBackdrop from '../components/layout/AuroraBackdrop'
import Badge from '../components/ui/Badge'
import Card from '../components/ui/Card'
import TiltCard from '../components/ui/TiltCard'
import AnimatedNumber from '../components/ui/AnimatedNumber'
import Kbd from '../components/ui/Kbd'
import Chip from '../components/ui/Chip'
import { DeferredRadarScoreChart as RadarScoreChart, DeferredDifficultyChart as DifficultyChart } from '../components/charts/DeferredCharts'
import NeuralFallback from '../components/three/NeuralFallback'
import { useCanRender3D } from '../components/visuals/useCanRender3D'
import { useInView } from '../hooks/useInView'
import { useDeviceCapabilities } from '../hooks/useDeviceCapabilities'
import { useAuth } from '../context/AuthContext'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { applyLandingSeo } from '../lib/seo'

const HeroScene = lazy(() => import('../components/three/HeroScene'))

const STATS = [
  { label: 'Interviews run', value: 12800, suffix: '+', icon: Brain },
  { label: 'Avg. score lift', value: 23, suffix: '%', icon: LineChart },
  { label: 'Skills proven', value: 46, suffix: 'k', icon: ShieldCheck },
  { label: 'Candidate rating', value: 4.9, decimals: 1, suffix: '/5', icon: Star },
]

const TECHS = ['React', 'Node.js', 'Python', 'Java', 'TypeScript', 'MongoDB', 'SQL', 'Docker', 'AWS', 'Next.js', 'Django', 'Kubernetes', 'Redis', 'GraphQL', 'Spring Boot', 'PyTorch']

const STEPS = [
  { id: 'upload', title: 'Upload your resume', desc: 'Drop a PDF or DOCX. We read projects, skills and experience — not just keywords.', icon: Upload, points: ['PDF / DOCX up to 5MB', 'Works with scanned files', 'Nothing is shared publicly'] },
  { id: 'analyze', title: 'We analyze the signal', desc: 'Skills are matched with aliases, ranked by evidence, and mapped to interview depth.', icon: FileSearch, points: ['Alias-aware skill matching', 'Evidence-based confidence', 'Edit anything before continuing'] },
  { id: 'configure', title: 'Configure the interview', desc: 'Pick technologies, level, question mix and difficulty. Timed or untimed.', icon: Layers, points: ['5 question types', 'Custom difficulty split', 'Estimated time shown live'] },
  { id: 'interview', title: 'Sit the interview', desc: 'A focused room with a navigator, flags, timer, keyboard shortcuts and autosave.', icon: Brain, points: ['Autosave on every change', 'Resume after refresh', 'Auto-submit at zero'] },
  { id: 'report', title: 'Get the report', desc: 'Score, per-skill proof, question review and a roadmap you can actually follow.', icon: BarChart3, points: ['PDF download', 'Weak-area practice', 'Shareable score card'] },
]

const FEATURES = [
  { icon: FileSearch, title: 'Resume analysis', desc: 'Real parsing with confidence scoring — not a keyword dump.', span: 'lg:col-span-2', tone: 'violet' },
  { icon: Wand2, title: 'Smart generator', desc: 'Questions built from your stack, your level and your projects.', tone: 'cyan' },
  { icon: ShieldCheck, title: 'Resume Proof Score', desc: 'Proven, Shaky or Not Shown. Depth is checked across three layers.', tone: 'lime' },
  { icon: Brain, title: 'AI evaluation', desc: 'Objective answers are checked exactly; written answers are graded for depth.', span: 'lg:col-span-2', tone: 'magenta' },
  { icon: Zap, title: 'Instant report', desc: 'A clean, branded PDF with charts, feedback and next steps.', tone: 'amber' },
  { icon: Award, title: 'Badges & streaks', desc: 'Earn XP, unlock badges and keep a daily practice streak.', tone: 'violet' },
]

const FEATURE_TONES = {
  violet: { icon: 'border-violet-400/30 bg-violet-400/10 text-violet-300', glow: 'bg-violet-500/20', line: 'from-violet-400 to-violet-400/0' },
  cyan: { icon: 'border-cyan-400/30 bg-cyan-400/10 text-cyan-300', glow: 'bg-cyan-500/15', line: 'from-cyan-400 to-cyan-400/0' },
  lime: { icon: 'border-lime-400/30 bg-lime-400/10 text-lime-300', glow: 'bg-lime-500/15', line: 'from-lime-400 to-lime-400/0' },
  magenta: { icon: 'border-pink-400/30 bg-pink-400/10 text-pink-300', glow: 'bg-pink-500/15', line: 'from-pink-400 to-pink-400/0' },
  amber: { icon: 'border-amber-400/30 bg-amber-400/10 text-amber-300', glow: 'bg-amber-500/15', line: 'from-amber-400 to-amber-400/0' },
}

const PROOF_DEMO = [
  { skill: 'React', state: 'proven', note: 'Fundamentals, applied and production depth all passed.' },
  { skill: 'Node.js', state: 'shaky', note: 'Strong on APIs; production trade-offs need work.' },
  { skill: 'System Design', state: 'notShown', note: 'Not enough evidence in this resume to test deeply.' },
]

const TESTIMONIALS = [
  { name: 'Aarav Mehta', role: 'SDE-2 · fintech', quote: 'The Resume Proof section was brutal in the best way. It showed me exactly which “skills” I could not defend.', score: 92 },
  { name: 'Priya Nair', role: 'Frontend engineer', quote: 'I closed the tab mid-test, reopened it, and every answer was still there. The focus mode is genuinely calm.', score: 88 },
  { name: 'Daniel Okafor', role: 'New grad', quote: 'The roadmap after the report is the first “improvement plan” I have actually used. Three weeks later I passed.', score: 84 },
]

const FAQS = [
  { q: 'Is the interview really based on my resume?', a: 'Yes. We parse your resume, match skills with aliases, and allocate questions to the skills you claim. You review and edit the parsed profile before anything is generated.' },
  { q: 'What is the Resume Proof Score?', a: 'It checks whether a skill you list is Proven, Shaky or Not Shown by testing it across fundamentals, applied and production depth. The labels are never changed or inferred from a single question.' },
  { q: 'Can I pause or leave the interview?', a: 'Answers, flags, current question and remaining time are saved locally as you go. If you refresh or close the tab, you can resume. With a timed interview the clock keeps running.' },
  { q: 'Do I need an account?', a: 'You can explore the studio without one, but saving history, results and profile settings requires logging in with a one-time code.' },
  { q: 'How is my data handled?', a: 'Your resume is used to build your interview. Correct answers are never sent to the browser before submission, and you can delete your resume or account from your profile.' },
]

const LOOP = [
  { icon: Upload, label: 'Upload your resume', meta: 'PDF or DOCX, parsed around your experience' },
  { icon: Brain, label: 'Sit the interview', meta: 'Focused questions built from what you claim' },
  { icon: BarChart3, label: 'Read the report', meta: 'Proof, gaps and the next fix in one place' },
]

function SectionHeading({ index, eyebrow, title, description, align = 'center' }) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <div className={`flex items-center gap-3 ${align === 'center' ? 'justify-center' : ''}`}>
        {index && (
          <>
            <span className="font-mono text-[10px] font-bold tracking-[0.18em] text-violet-300">{index}</span>
            <span className="h-px w-6 bg-[var(--glass-border-strong)]" aria-hidden />
          </>
        )}
        <span className="eyebrow">{eyebrow}</span>
      </div>
      <h2 className="mt-3 font-display text-[clamp(1.8rem,3.8vw,2.9rem)] font-bold leading-[1.08] tracking-tight text-balance">{title}</h2>
      {description && <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">{description}</p>}
    </div>
  )
}

function Hero() {
  const { user } = useAuth()
  const { allowed } = useCanRender3D()
  const reduce = useReducedMotion()
  const [artRef, artInView] = useInView({ threshold: 0.05 })
  const showScene = allowed && artInView

  return (
    <section className="relative isolate overflow-hidden pb-14 pt-6 sm:pb-20 sm:pt-10">
      <AuroraBackdrop />
      <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 opacity-55 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />

      <div className="page-shell relative grid gap-10 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,.98fr)] lg:items-center lg:gap-8 xl:gap-14">
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10"
        >
          <div className="inline-flex max-w-full items-center gap-2.5 rounded-full border border-violet-400/25 bg-[color:var(--glass-bg)] px-3 py-1.5 backdrop-blur">
            <span className="relative flex h-1.5 w-1.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-400 opacity-70 motion-reduce:animate-none" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-lime-400" />
            </span>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-violet-200">
              AI interview studio · built around your resume
            </span>
          </div>

          <h1 className="mt-5 font-display text-[clamp(2.65rem,6vw,4.8rem)] font-bold leading-[0.96] tracking-[-0.045em] text-balance">
            Your resume is the blueprint.
            <span className="mt-1 block text-gradient-aurora">The interview proves it.</span>
          </h1>

          <p className="mt-6 max-w-xl text-[0.98rem] leading-relaxed text-ink-muted sm:text-lg">
            MockAI reads your real experience, generates a focused interview, and shows you exactly which skills are
            <span className="font-semibold text-ink"> proven, shaky or not shown</span>.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to={user ? '/upload' : '/login'}
              className="btn-primary inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-base font-semibold xs:w-auto"
            >
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden />
              <span>Start free interview</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
            </Link>
            <a
              href="#how"
              className="btn-secondary inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-base font-semibold xs:w-auto"
            >
              <Play className="h-4 w-4 shrink-0" aria-hidden />
              <span>See how it works</span>
            </a>
          </div>

          <div className="mt-8 flex max-w-lg flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-[var(--glass-border)] pt-5 text-xs text-ink-muted">
            <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-lime-400" aria-hidden /> No credit card</span>
            <span className="inline-flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-cyan-400" aria-hidden /> Answers stay private</span>
            <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-violet-300" aria-hidden /> Setup in ~30s</span>
          </div>
        </motion.div>

        <motion.div
          initial={reduce ? false : { opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: reduce ? 0 : 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto w-full max-w-[580px]"
        >
          <div aria-hidden className="pointer-events-none absolute -inset-8 -z-10 rounded-[48px] bg-[radial-gradient(circle_at_50%_40%,rgba(124,92,255,.2),transparent_66%)] blur-2xl" />

          <div className="landing-panel relative overflow-hidden rounded-[30px] p-2">
            <div className="flex items-center justify-between gap-3 rounded-[22px] border border-[var(--glass-border)] bg-[color:var(--glass-bg)] px-3.5 py-2.5 sm:px-4">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex shrink-0 gap-1.5" aria-hidden>
                  <span className="h-2 w-2 rounded-full bg-rose-400/70" />
                  <span className="h-2 w-2 rounded-full bg-amber-400/70" />
                  <span className="h-2 w-2 rounded-full bg-lime-400/70" />
                </span>
                <span className="ml-1 truncate font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">Signal console</span>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-lime-300">
                <span className="h-1.5 w-1.5 rounded-full bg-lime-400 shadow-[0_0_10px_rgba(163,230,53,.8)]" aria-hidden />
                Profile parsed
              </span>
            </div>

            <div className="landing-inset relative mt-2 overflow-hidden rounded-[22px]">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(124,92,255,.16),transparent_62%)]" aria-hidden />
              <div ref={artRef} className="relative h-[290px] w-full xs:h-[330px] sm:h-[375px] lg:h-[395px]">
                {showScene ? (
                  <Suspense fallback={<NeuralFallback />}>
                    <HeroScene className="h-full w-full" />
                  </Suspense>
                ) : (
                  <NeuralFallback />
                )}
              </div>
              <span className="pointer-events-none absolute left-3 top-3 rounded-lg border border-[var(--glass-border)] bg-[color:var(--glass-bg-strong)] px-2 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-ink-muted backdrop-blur sm:left-4 sm:top-4">
                Resume → interview
              </span>
            </div>

            <div className="mt-2 rounded-[22px] border border-[var(--glass-border)] bg-[color:var(--glass-bg)] px-4 py-4 sm:px-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-lime-400/25 bg-lime-400/10 text-lime-300">
                    <ShieldCheck className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink">Resume proof</p>
                    <p className="truncate text-[10px] text-ink-muted">React · Node · SQL</p>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-xl font-bold text-lime-300">3/3</span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[rgba(148,163,184,.18)]">
                <motion.div
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: '78%' }}
                  transition={{ delay: reduce ? 0 : 0.7, duration: reduce ? 0 : 1.2, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full bg-[linear-gradient(90deg,#a3e635,#22d3ee)]"
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-medium text-ink-muted">
                <span className="inline-flex items-center gap-1"><Check className="h-3 w-3 text-lime-400" aria-hidden /> Fundamentals</span>
                <span className="inline-flex items-center gap-1"><Check className="h-3 w-3 text-cyan-400" aria-hidden /> Applied</span>
                <span className="inline-flex items-center gap-1"><Check className="h-3 w-3 text-violet-300" aria-hidden /> Production</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

function StatsStrip() {
  return (
    <section className="page-shell">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[28px] border border-[var(--glass-border)] bg-[var(--glass-border)] sm:grid-cols-4">
        {STATS.map(stat => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="relative bg-[color:var(--glass-bg-strong)] px-5 py-6 backdrop-blur sm:px-7 sm:py-7">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-ink-muted">{stat.label}</p>
                <Icon className="h-4 w-4 shrink-0 text-violet-300" aria-hidden />
              </div>
              <AnimatedNumber
                value={stat.value}
                decimals={stat.decimals || 0}
                suffix={stat.suffix || ''}
                className="mt-4 block font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
              />
              <div className="mt-3 h-px w-8 bg-[linear-gradient(90deg,#7c5cff,#22d3ee)]" aria-hidden />
            </div>
          )
        })}
      </div>
    </section>
  )
}

function TechMarquee() {
  const reduce = useReducedMotion()
  const { lowPower } = useDeviceCapabilities()
  const loop = !reduce && !lowPower
  const items = loop ? [...TECHS, ...TECHS] : TECHS
  return (
    <section className="mt-12 border-y border-[var(--glass-border)] bg-white/[0.015] py-4 sm:mt-16" aria-label="Supported technologies">
      <div className="page-shell flex items-center gap-4 sm:gap-6">
        <span className="hidden shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-muted sm:block">
          Stack coverage
        </span>
        <span aria-hidden className="hidden h-5 w-px shrink-0 bg-[var(--glass-border-strong)] sm:block" />
        <div className={`min-w-0 flex-1 overflow-hidden ${loop ? 'mask-fade-x' : ''}`}>
          <div className={loop ? 'animate-marquee flex w-max items-center gap-2.5' : 'flex flex-wrap items-center gap-2'}>
            {items.map((tech, index) => (
              <span key={`${tech}-${index}`} className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[var(--glass-border)] bg-[color:var(--glass-bg)] px-3 py-1.5 font-mono text-[11px] font-medium text-ink-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-[linear-gradient(135deg,#7c5cff,#22d3ee)]" aria-hidden />
                {tech}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function HowItWorks() {
  const [active, setActive] = useState(0)
  const refs = useRef([])
  const reduce = useReducedMotion()
  const isDesktop = useMediaQuery('(min-width: 1024px)')

  useEffect(() => {
    if (!isDesktop) return undefined
    if (typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) setActive(Number(entry.target.dataset.index))
      })
    }, { rootMargin: '-40% 0px -45% 0px', threshold: 0.1 })
    refs.current.forEach(node => node && observer.observe(node))
    return () => observer.disconnect()
  }, [isDesktop])

  return (
    <section id="how" className="section-pad page-shell scroll-mt-24">
      <SectionHeading
        align="left"
        index="01"
        eyebrow="How it works"
        title="From resume to report, without the guesswork"
        description="Five steps. No generic question bank. Every question traces back to something you actually claimed."
      />

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,.86fr)_minmax(0,1.14fr)] lg:gap-8">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <ol className="relative space-y-1.5">
            {STEPS.map((step, index) => {
              const Icon = step.icon
              const isActive = index === active
              return (
                <li key={step.id} data-index={index} ref={node => { refs.current[index] = node }}>
                  <button
                    type="button"
                    onClick={() => setActive(index)}
                    aria-pressed={isActive}
                    className={`group flex min-h-11 w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] sm:p-4 ${
                      isActive
                        ? 'border-violet-400/35 bg-[linear-gradient(100deg,rgba(124,92,255,.13),rgba(34,211,238,.04))] shadow-[inset_0_1px_0_rgba(255,255,255,.06)]'
                        : 'border-transparent hover:bg-white/[0.03]'
                    }`}
                  >
                    <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
                      isActive
                        ? 'border-violet-400/45 bg-violet-400/15 text-violet-200'
                        : 'border-[var(--glass-border)] bg-[color:var(--glass-bg)] text-ink-muted group-hover:text-ink'
                    }`}>
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                          <span className={`font-mono text-[10px] ${isActive ? 'text-violet-300' : 'text-ink-muted'}`}>0{index + 1}</span>
                          {step.title}
                        </span>
                        {isActive && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-lime-400 shadow-[0_0_10px_rgba(163,230,53,.8)]" aria-hidden />}
                      </span>
                      <AnimatePresence initial={false}>
                        {isActive && (
                          <motion.span
                            initial={reduce ? false : { height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={reduce ? undefined : { height: 0, opacity: 0 }}
                            className="block overflow-hidden"
                          >
                            <span className="mt-1.5 block text-xs leading-relaxed text-ink-muted">{step.desc}</span>
                            <span className="mt-2 block space-y-1">
                              {step.points.map(point => (
                                <span key={point} className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                                  <Check className="h-3 w-3 shrink-0 text-lime-400" aria-hidden /> {point}
                                </span>
                              ))}
                            </span>
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>

        <div className="relative min-h-0 lg:min-h-[440px]">
          <div className="lg:sticky lg:top-28">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={reduce ? false : { opacity: 0, y: 16, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, y: -12, scale: 0.985 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="landing-panel relative overflow-hidden rounded-[28px] p-2.5 sm:p-3"
              >
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--glass-border)] bg-[color:var(--glass-bg)] px-3.5 py-2.5">
                  <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                    <span className="flex gap-1.5" aria-hidden>
                      <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
                      <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                      <span className="h-1.5 w-1.5 rounded-full bg-pink-400" />
                    </span>
                    Stage 0{active + 1} / 05
                  </span>
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-lime-300">Preview</span>
                </div>

                <div className="relative mt-2.5 overflow-hidden rounded-[22px] p-5 sm:p-7">
                  <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl" />
                  <span aria-hidden className="pointer-events-none absolute right-4 top-3 font-display text-6xl font-bold text-ink/[0.045] sm:text-7xl">
                    0{active + 1}
                  </span>
                  <div className="relative">
                    <h3 className="break-words-safe font-display text-xl font-bold xs:text-2xl">{STEPS[active].title}</h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">{STEPS[active].desc}</p>

                    <div className="landing-inset mt-6 rounded-[22px] p-4 sm:p-5">
                      {active === 0 && (
                        <div className="relative flex h-48 flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-violet-400/35 bg-violet-400/[0.05]">
                          <div className="animate-scan absolute inset-x-4 h-px bg-[linear-gradient(90deg,transparent,#22d3ee,transparent)]" aria-hidden />
                          <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-400/10 text-violet-300">
                            <Upload className="h-5 w-5" aria-hidden />
                          </span>
                          <p className="mt-3 text-xs font-semibold text-ink">resume.pdf</p>
                          <p className="mt-0.5 text-[10px] text-ink-muted">Drop to scan · 5MB max</p>
                        </div>
                      )}
                      {active === 1 && (
                        <div className="space-y-3">
                          {[['React', 94], ['Node.js', 88], ['MongoDB', 72], ['AWS', 41]].map(([skill, score]) => (
                            <div key={skill}>
                              <div className="mb-1.5 flex justify-between text-[11px]">
                                <span className="font-medium text-ink">{skill}</span>
                                <span className="font-mono text-ink-muted">{score}%</span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-[rgba(148,163,184,.18)]">
                                <div className="h-full rounded-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee)]" style={{ width: `${score}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {active === 2 && (
                        <div className="grid grid-cols-3 gap-2">
                          {['React', 'Node.js', 'MongoDB', 'SQL', 'Docker', 'AWS'].map((tech, index) => (
                            <Chip key={tech} selected={index < 4} tone={index < 4 ? 'accent' : 'neutral'}>{tech}</Chip>
                          ))}
                        </div>
                      )}
                      {active === 3 && (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-ink-muted">Question 7 of 20</span>
                            <span className="font-mono text-cyan-300">18:42</span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-[rgba(148,163,184,.18)]">
                            <div className="h-full w-[35%] rounded-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee)]" />
                          </div>
                          <div className="mt-3 rounded-xl border border-[var(--glass-border)] bg-[color:var(--glass-bg)] p-3">
                            <p className="text-xs font-semibold text-ink">Which hook runs after every render in React?</p>
                            <div className="mt-2.5 space-y-1.5">
                              {['useMemo', 'useEffect', 'useLayoutEffect'].map((option, index) => (
                                <div key={option} className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${index === 1 ? 'border-lime-400/35 bg-lime-400/[0.08] text-lime-200' : 'border-[var(--glass-border)] text-ink-muted'}`}>
                                  {option}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                      {active === 4 && (
                        <div className="flex flex-wrap items-center justify-center gap-5 py-2">
                          <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-4 border-lime-400/30">
                            <span className="font-display text-3xl font-bold text-lime-300">86</span>
                          </div>
                          <div className="space-y-2">
                            <Badge tone="lime"><ShieldCheck className="h-3 w-3" aria-hidden /> 3 skills proven</Badge>
                            <p className="text-xs text-ink-muted">2 shaky · 1 not shown</p>
                            <a href="#report" className="btn-secondary inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold">
                              Sample report <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}

function Features() {
  return (
    <section id="features" className="section-pad page-shell scroll-mt-24">
      <SectionHeading
        eyebrow="Built different"
        index="02"
        title="Everything you need to walk in ready"
        description="A complete interview loop: parse, target, practice, evaluate and improve."
      />

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((feature, index) => {
          const Icon = feature.icon
          const tone = FEATURE_TONES[feature.tone] || FEATURE_TONES.violet
          return (
            <TiltCard key={feature.title} className={`group ${feature.span || ''}`}>
              <Card padding={false} className="relative h-full overflow-hidden border-[var(--glass-border)]">
                <span aria-hidden className={`pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-3xl transition-opacity duration-300 group-hover:opacity-100 ${tone.glow} opacity-60`} />
                <span aria-hidden className={`absolute inset-x-5 top-0 h-px bg-gradient-to-r opacity-70 ${tone.line}`} />
                <div className="relative flex h-full min-h-[190px] flex-col p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl border ${tone.icon}`}>
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-ink-muted">0{index + 1}</span>
                  </div>
                  <div className="mt-auto pt-8">
                    <h3 className="font-display text-base font-semibold tracking-tight text-ink sm:text-lg">{feature.title}</h3>
                    <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">{feature.desc}</p>
                  </div>
                </div>
              </Card>
            </TiltCard>
          )
        })}
      </div>
    </section>
  )
}

function ProofDemo() {
  const [states, setStates] = useState(PROOF_DEMO)

  const cycle = (skill) => {
    setStates(current => current.map(item => {
      if (item.skill !== skill) return item
      const order = ['proven', 'shaky', 'notShown']
      const next = order[(order.indexOf(item.state) + 1) % order.length]
      return { ...item, state: next, note: next === 'proven' ? 'All three depth layers passed.' : next === 'shaky' ? 'Strong basics; production depth needs work.' : 'Not enough evidence to verify deeply.' }
    }))
  }

  const tone = { proven: 'lime', shaky: 'amber', notShown: 'neutral' }
  const Icon = { proven: ShieldCheck, shaky: ShieldAlert, notShown: ShieldX }
  const Label = { proven: 'Proven', shaky: 'Shaky', notShown: 'Not Shown' }

  return (
    <section id="proof" className="section-pad page-shell scroll-mt-24">
      <div className="relative overflow-hidden rounded-[32px] border border-[var(--glass-border)] bg-[linear-gradient(140deg,rgba(124,92,255,.1),rgba(10,15,28,.25)_42%,rgba(34,211,238,.07))] p-5 sm:p-8 lg:p-10">
        <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 opacity-45 [mask-image:radial-gradient(ellipse_at_left,black,transparent_72%)]" />
        <div className="relative grid gap-8 lg:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-10">
          <div>
            <SectionHeading
              align="left"
              index="03"
              eyebrow="Resume Proof Score"
              title="A skill on your resume is a claim. We check it."
              description="Each claimed skill is tested at three depths. The label is based on evidence, never vibes. Tap a badge to see the states."
            />
            <div className="mt-7 grid gap-2.5 sm:grid-cols-3">
              {[
                ['Proven', 'Passed fundamentals, applied and production depth.', 'lime'],
                ['Shaky', 'Some depth missing or inconsistent answers.', 'amber'],
                ['Not Shown', 'Not enough evidence to verify the skill.', 'neutral'],
              ].map(([label, desc, toneName]) => (
                <div key={label} className="rounded-2xl border border-[var(--glass-border)] bg-[color:var(--glass-bg)] p-3.5">
                  <Badge tone={toneName}>{label}</Badge>
                  <p className="mt-2 text-[11px] leading-snug text-ink-muted">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="landing-panel rounded-[28px] p-2.5 sm:p-3">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--glass-border)] bg-[color:var(--glass-bg)] px-3.5 py-2.5">
              <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,.8)]" aria-hidden />
                Live proof checker
              </span>
              <span className="font-mono text-[10px] text-ink-muted">Tap to cycle →</span>
            </div>

            <div className="mt-2.5 space-y-2.5 p-1 sm:p-2">
              {states.map(item => {
                const ProofIcon = Icon[item.state]
                return (
                  <button
                    key={item.skill}
                    type="button"
                    onClick={() => cycle(item.skill)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-[var(--glass-border)] bg-[color:var(--glass-bg)] p-3.5 text-left transition hover:border-violet-400/35 hover:bg-[rgba(124,92,255,.07)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                      item.state === 'proven' ? 'border-lime-400/30 bg-lime-400/10 text-lime-300' : item.state === 'shaky' ? 'border-amber-400/30 bg-amber-400/10 text-amber-300' : 'border-[var(--glass-border)] bg-white/[0.04] text-ink-muted'
                    }`}>
                      <ProofIcon className="h-5 w-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-ink">{item.skill}</span>
                        <Badge tone={tone[item.state]}>{Label[item.state]}</Badge>
                      </span>
                      <span className="mt-0.5 block text-[11px] leading-snug text-ink-muted">{item.note}</span>
                    </span>
                  </button>
                )
              })}
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.05] px-3 py-2.5 text-[11px] text-cyan-200">
                <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden /> Correct answers are never stored in the browser before you submit.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function SampleReport() {
  const [tab, setTab] = useState('overview')
  const radar = [
    { subject: 'Frontend', score: 88 }, { subject: 'Backend', score: 74 }, { subject: 'Database', score: 69 },
    { subject: 'DevOps', score: 52 }, { subject: 'AI/ML', score: 38 }, { subject: 'Core CS', score: 81 },
  ]
  const difficulty = [{ name: 'Easy', score: 92 }, { name: 'Medium', score: 78 }, { name: 'Hard', score: 61 }]

  return (
    <section id="report" className="section-pad page-shell scroll-mt-24">
      <SectionHeading
        eyebrow="Sample report"
        index="04"
        title="A report you can act on"
        description="Not just a score. See the proof behind it, the questions you missed, and what to fix first."
      />

      <Card padding={false} className="mt-10 overflow-hidden rounded-[30px] p-0">
        <div className="flex flex-col gap-4 border-b border-[var(--glass-border)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-lime-400/25 bg-lime-400/10 text-lime-300">
              <Award className="h-4 w-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-ink">Full-stack interview · 20 questions</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">Intermediate · 18m 42s · 2 skills flagged</p>
            </div>
          </div>
          <div className="flex w-fit gap-1 rounded-xl border border-[var(--glass-border)] bg-[color:var(--glass-bg)] p-1" role="tablist" aria-label="Report sections">
            {['overview', 'skills'].map(item => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={tab === item}
                onClick={() => setTab(item)}
                className={`min-h-11 rounded-lg px-3.5 py-1.5 text-[11px] font-semibold capitalize transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] ${tab === item ? 'bg-violet-400/15 text-violet-200 shadow-[inset_0_0_0_1px_rgba(124,92,255,.25)]' : 'text-ink-muted hover:text-ink'}`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[0.78fr_1.22fr]">
          <div className="landing-inset flex flex-col items-center justify-center rounded-[24px] p-5 text-center">
            <div className="relative flex h-36 w-36 items-center justify-center">
              <svg className="-rotate-90" width="144" height="144" aria-hidden>
                <circle cx="72" cy="72" r="62" fill="none" stroke="rgba(148,163,184,.18)" strokeWidth="10" />
                <motion.circle
                  cx="72" cy="72" r="62" fill="none" stroke="#a3e635" strokeWidth="10" strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 62 * 0.78} ${2 * Math.PI * 62}`}
                  initial={{ strokeDasharray: `0 ${2 * Math.PI * 62}` }}
                  whileInView={{ strokeDasharray: `${2 * Math.PI * 62 * 0.78} ${2 * Math.PI * 62}` }}
                  viewport={{ once: true }}
                  transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-4xl font-bold text-lime-300">78</span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">overall</span>
              </div>
            </div>
            <Badge tone="lime" className="mt-3">Good · interview ready</Badge>
            <p className="mt-3 max-w-[220px] text-[11px] leading-relaxed text-ink-muted">Top 28% of intermediate attempts. Backend depth is the fastest win.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {tab === 'overview' ? (
              <>
                <div className="sm:col-span-2"><RadarScoreChart data={radar} title="Skill coverage" /></div>
                <div className="sm:col-span-2"><DifficultyChart data={difficulty} title="Score by difficulty" /></div>
              </>
            ) : (
              <>
                {[{ skill: 'React', state: 'Proven', score: 92 }, { skill: 'Node.js', state: 'Shaky', score: 71 }, { skill: 'System Design', state: 'Not Shown', score: 0 }].map(item => (
                  <div key={item.skill} className="rounded-2xl border border-[var(--glass-border)] bg-[color:var(--glass-bg)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">{item.skill}</p>
                      <Badge tone={item.state === 'Proven' ? 'lime' : item.state === 'Shaky' ? 'amber' : 'neutral'}>{item.state}</Badge>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[rgba(148,163,184,.18)]">
                      <div className={`h-full rounded-full ${item.state === 'Proven' ? 'bg-lime-400' : item.state === 'Shaky' ? 'bg-amber-400' : 'bg-slate-500'}`} style={{ width: `${item.score}%` }} />
                    </div>
                    <p className="mt-2 text-[11px] text-ink-muted">{item.score}% depth score</p>
                  </div>
                ))}
                <div className="rounded-2xl border border-dashed border-cyan-400/25 bg-cyan-400/[0.04] p-4 sm:col-span-2">
                  <p className="text-xs font-semibold text-cyan-200">Recommended next step</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-muted">Run an 8-question Node.js proof interview focused on production trade-offs, caching and failure modes.</p>
                </div>
              </>
            )}
          </div>
        </div>
      </Card>
    </section>
  )
}

function Testimonials() {
  return (
    <section className="page-shell pb-4 sm:pb-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <SectionHeading align="left" eyebrow="Candidate stories" index="05" title="Signal beats guesswork" />
        <p className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted md:block" aria-hidden>
          3 candidate perspectives
        </p>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {TESTIMONIALS.map(item => (
          <figure key={item.name} className="card flex h-full flex-col p-6">
            <div className="flex items-center justify-between gap-3">
              <Quote className="h-6 w-6 text-violet-400/50" aria-hidden />
              <Badge tone="lime">Scored {item.score}</Badge>
            </div>
            <blockquote className="mt-5 flex-1 text-sm leading-relaxed text-ink sm:text-[15px]">
              “{item.quote}”
            </blockquote>
            <figcaption className="mt-6 flex items-center gap-3 border-t border-[var(--glass-border)] pt-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/40 to-cyan-500/30 font-display text-sm font-bold text-white">
                {item.name.split(' ').map(part => part[0]).join('')}
              </span>
              <span className="min-w-0 text-left">
                <span className="block break-words-safe text-sm font-semibold text-ink">{item.name}</span>
                <span className="block break-words-safe text-xs text-ink-muted">{item.role}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

function Faq() {
  const [open, setOpen] = useState(0)
  const reduce = useReducedMotion()

  return (
    <section id="faq" className="section-pad page-shell scroll-mt-24">
      <div className="grid gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-12">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading
            align="left"
            index="06"
            eyebrow="FAQ"
            title="Questions, answered"
            description="Everything about accounts, data and how the interview works."
          />
        </div>

        <div className="space-y-2.5">
          {FAQS.map((item, index) => {
            const expanded = open === index
            return (
              <div
                key={item.q}
                className={`overflow-hidden rounded-2xl border transition ${expanded ? 'border-violet-400/30 bg-[linear-gradient(110deg,rgba(124,92,255,.08),transparent_65%)]' : 'border-[var(--glass-border)] bg-[color:var(--glass-bg)]'}`}
              >
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? -1 : index)}
                  aria-expanded={expanded}
                  className="flex w-full items-center gap-3 px-4 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] sm:px-5"
                >
                  <span className={`font-mono text-[10px] font-semibold ${expanded ? 'text-violet-300' : 'text-ink-muted'}`}>0{index + 1}</span>
                  <span className="min-w-0 flex-1 break-words-safe text-sm font-semibold text-ink">{item.q}</span>
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition ${expanded ? 'rotate-45 border-violet-400/35 bg-violet-400/10 text-violet-200' : 'border-[var(--glass-border)] text-ink-muted'}`}>
                    <Plus className="h-3.5 w-3.5" aria-hidden />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={reduce ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={reduce ? undefined : { height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <p className="px-4 pb-4 pl-[3.1rem] text-sm leading-relaxed text-ink-muted sm:px-5 sm:pb-5 sm:pl-[3.35rem]">{item.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function FinalCta() {
  const { user } = useAuth()
  return (
    <section className="page-shell pb-4 sm:pb-8">
      <div className="final-cta-surface relative overflow-hidden rounded-[36px] border border-violet-400/20 p-6 sm:p-10 lg:p-14">
        <AuroraBackdrop variant="lime" />
        <div aria-hidden className="bg-grid pointer-events-none absolute inset-0 opacity-35 [mask-image:linear-gradient(to_right,black,transparent_75%)]" />

        <div className="relative grid gap-10 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,.88fr)] lg:items-center">
          <div>
            <span className="eyebrow"><Flame className="h-3.5 w-3.5 text-amber-300" aria-hidden /> Your next interview starts here</span>
            <h2 className="mt-4 max-w-2xl font-display text-[clamp(1.9rem,4.2vw,3.2rem)] font-bold leading-[1.06] tracking-tight text-balance">
              Stop rehearsing generic answers. Prove the ones on <span className="text-gradient-aurora">your resume</span>.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
              One upload, one focused interview, one clear report. Free to start, no credit card, no noise.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to={user ? '/upload' : '/login'}
                className="btn-primary inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-base font-semibold sm:w-auto"
              >
                <Target className="h-4 w-4 shrink-0" aria-hidden />
                <span>Start free interview</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
              </Link>
              <Link
                to={user ? '/dashboard' : '/login'}
                className="btn-secondary inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-base font-semibold sm:w-auto"
              >
                {user ? 'Open dashboard' : 'Log in with a code'}
              </Link>
            </div>
            <p className="mt-4 text-[11px] text-ink-muted">Tip: press <Kbd>⌘</Kbd> <Kbd>K</Kbd> anywhere to jump around.</p>
          </div>

          <div className="landing-panel rounded-[26px] p-3 sm:p-4">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--glass-border)] px-2 pb-3">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">The interview loop</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-lime-300">
                <span className="h-1.5 w-1.5 rounded-full bg-lime-400 shadow-[0_0_8px_rgba(163,230,53,.8)]" aria-hidden />
                Ready when you are
              </span>
            </div>
            <ol className="mt-2 divide-y divide-[var(--glass-border)]">
              {LOOP.map((item, index) => {
                const Icon = item.icon
                return (
                  <li key={item.label} className="flex items-center gap-3 px-2 py-3.5">
                    <span className="font-mono text-[10px] font-semibold text-ink-muted">0{index + 1}</span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-400/25 bg-violet-400/10 text-violet-300">
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink">{item.label}</span>
                      <span className="block text-[11px] leading-snug text-ink-muted">{item.meta}</span>
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}

export default function Landing() {
  useEffect(() => applyLandingSeo(), [])

  return (
    <div className="min-h-dvh">
      <AppHeader />
      <main>
        <Hero />
        <StatsStrip />
        <TechMarquee />
        <HowItWorks />
        <Features />
        <ProofDemo />
        <SampleReport />
        <Testimonials />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  )
}
