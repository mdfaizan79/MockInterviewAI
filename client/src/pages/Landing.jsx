import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight, Award, BarChart3, Brain, Check, ChevronDown, Clock, FileSearch,
  Flame, Layers, LineChart, Lock, Play, Quote, Shield, ShieldAlert, ShieldCheck,
  ShieldX, Sparkles, Star, Target, Upload, Wand2, Zap,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Footer from '../components/layout/Footer'
import AuroraBackdrop from '../components/layout/AuroraBackdrop'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import Card from '../components/ui/Card'
import TiltCard from '../components/ui/TiltCard'
import AnimatedNumber from '../components/ui/AnimatedNumber'
import Kbd from '../components/ui/Kbd'
import Chip from '../components/ui/Chip'
import { RadarScoreChart, DifficultyChart } from '../components/charts'
import NeuralFallback from '../components/three/NeuralFallback'
import { useCanRender3D } from '../components/visuals/useCanRender3D'
import { useInView } from '../hooks/useInView'
import { useAuth } from '../context/AuthContext'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { applyLandingSeo } from '../lib/seo'

const HeroScene = lazy(() => import('../components/three/HeroScene'))

const PHRASES = [
  'from YOUR resume.',
  'that proves real skills.',
  'with a fix-first roadmap.',
  'in under 30 seconds.',
]

function useTypewriter(phrases, { typeMs = 46, holdMs = 2200 } = {}) {
  const reduce = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [text, setText] = useState(reduce ? phrases[0] : '')

  useEffect(() => {
    if (reduce) { setText(phrases[0]); return undefined }
    let cancelled = false
    let timeout
    const phrase = phrases[index]
    let cursor = 0
    const type = () => {
      if (cancelled) return
      cursor += 1
      setText(phrase.slice(0, cursor))
      if (cursor < phrase.length) timeout = setTimeout(type, typeMs)
      else timeout = setTimeout(() => {
        if (cancelled) return
        setIndex(current => (current + 1) % phrases.length)
      }, holdMs)
    }
    setText('')
    timeout = setTimeout(type, 220)
    return () => { cancelled = true; clearTimeout(timeout) }
  }, [index, phrases, reduce, typeMs, holdMs])

  return text
}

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

function SectionHeading({ eyebrow, title, description, align = 'center' }) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <span className="eyebrow"><Sparkles className="h-3.5 w-3.5 text-violet-300" /> {eyebrow}</span>
      <h2 className="mt-3 font-display text-[clamp(1.7rem,3.6vw,2.7rem)] font-bold leading-tight tracking-tight text-balance">{title}</h2>
      {description && <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">{description}</p>}
    </div>
  )
}

function Hero() {
  const typed = useTypewriter(PHRASES)
  const { user } = useAuth()
  const { allowed } = useCanRender3D()
  const [artRef, artInView] = useInView({ threshold: 0.05 })
  const showScene = allowed && artInView

  return (
    <section className="relative overflow-hidden pb-16 pt-8 sm:pb-24 sm:pt-12">
      <AuroraBackdrop />
      <div className="page-shell relative grid items-center gap-10 lg:grid-cols-[1.05fr_.95fr] lg:gap-8">
        <div className="relative z-10">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <span className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-violet-400/25 bg-violet-400/[0.08] px-3 py-1.5 text-center text-[11px] font-semibold text-violet-200">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-400 opacity-70 motion-reduce:animate-none" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-lime-400" />
              </span>
              AI interview studio · built around your resume
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.05 }}
            className="mt-5 font-display text-[clamp(2.35rem,5.6vw,4.4rem)] font-bold leading-[1.02] tracking-[-0.035em]"
          >
            Interview prep<br />
            <span className="text-gradient-aurora">{typed}</span>
            <span className="ml-0.5 inline-block h-[0.9em] w-[3px] translate-y-[0.08em] animate-pulse bg-violet-300 align-baseline" aria-hidden />
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12 }}
            className="mt-5 max-w-xl text-[0.98rem] leading-relaxed text-ink-muted sm:text-lg"
          >
            MockAI reads your real experience, generates a focused interview, and shows you exactly which skills are
            <span className="font-semibold text-ink"> proven, shaky or not shown</span>.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18 }}
            className="mt-7 flex flex-wrap items-center gap-3"
          >
            <Link to={user ? '/upload' : '/login'} className="inline-flex w-full justify-center xs:w-auto">
              <Button size="lg" className="w-full xs:w-auto" leftIcon={<Sparkles className="h-4 w-4 shrink-0" />} rightIcon={<ArrowRight className="h-4 w-4 shrink-0" />}>
                Start free interview
              </Button>
            </Link>
            <Link to="/#how" className="inline-flex w-full justify-center xs:w-auto">
              <Button size="lg" variant="secondary" className="w-full xs:w-auto" leftIcon={<Play className="h-4 w-4 shrink-0" />}>
                See how it works
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.35 }}
            className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-ink-muted"
          >
            <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-lime-400" /> No credit card</span>
            <span className="inline-flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-cyan-400" /> Answers stay private</span>
            <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-violet-300" /> Setup in ~30s</span>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="relative mx-auto h-[320px] w-full max-w-xl xs:h-[380px] sm:h-[460px] lg:h-[540px]"
        >
          <div ref={artRef} className="h-full w-full">
            {showScene ? (
              <Suspense fallback={<NeuralFallback />}>
                <HeroScene className="h-full w-full" />
              </Suspense>
            ) : (
              <NeuralFallback />
            )}
          </div>
          <div className="pointer-events-none absolute inset-x-3 bottom-2 mx-auto max-w-xs">
            <div className="glass rounded-2xl px-4 py-3 shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-lime-400/25 bg-lime-400/10 text-lime-300"><ShieldCheck className="h-4 w-4" /></span>
                  <div>
                    <p className="text-[11px] font-semibold text-ink">Resume proof</p>
                    <p className="text-[10px] text-ink-muted">React · Node · SQL</p>
                  </div>
                </div>
                <span className="font-mono text-lg font-bold text-lime-300">3/3</span>
              </div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: '78%' }}
                  transition={{ delay: 0.9, duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded-full bg-[linear-gradient(90deg,#a3e635,#22d3ee)]"
                />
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
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-[var(--glass-border)] bg-[var(--glass-border)] sm:grid-cols-4">
        {STATS.map(stat => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="bg-[rgba(9,13,24,.72)] px-4 py-5 text-center backdrop-blur sm:px-6">
              <Icon className="mx-auto h-4 w-4 text-violet-300" aria-hidden />
              <AnimatedNumber
                value={stat.value}
                decimals={stat.decimals || 0}
                suffix={stat.suffix || ''}
                className="mt-2 block font-display text-2xl font-bold text-ink sm:text-3xl"
              />
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">{stat.label}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function TechMarquee() {
  const items = [...TECHS, ...TECHS]
  return (
    <section className="mt-10 overflow-hidden border-y border-[var(--glass-border)] bg-white/[0.015] py-4" aria-label="Supported technologies">
      <div className="mask-fade-x">
        <div className="animate-marquee flex w-max items-center gap-3">
          {items.map((tech, index) => (
            <span key={`${tech}-${index}`} className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-[var(--glass-border)] bg-white/[0.03] px-3 py-1.5 font-mono text-[11px] font-medium text-ink-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-[linear-gradient(135deg,#7c5cff,#22d3ee)]" />
              {tech}
            </span>
          ))}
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
      <SectionHeading eyebrow="How it works" title="From resume to report, without the guesswork" description="Five steps. No generic question bank. Every question traces back to something you actually claimed." />
      <div className="mt-12 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <ol className="space-y-2">
            {STEPS.map((step, index) => {
              const Icon = step.icon
              const isActive = index === active
              return (
                <li key={step.id} data-index={index} ref={node => { refs.current[index] = node }}>
                  <button
                    type="button"
                    onClick={() => setActive(index)}
                    aria-pressed={isActive}
                    className={`min-h-11 w-full rounded-2xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] ${isActive ? 'border-violet-400/35 bg-[rgba(124,92,255,.09)]' : 'border-transparent hover:bg-white/[0.03]'}`}
                  >
                    <div className="flex items-start gap-3">
                      <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${isActive ? 'border-violet-400/40 bg-violet-400/15 text-violet-200' : 'border-white/10 bg-white/[0.04] text-ink-muted'}`}>
                        <Icon className="h-4 w-4" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                          <span className="font-mono text-[10px] text-ink-muted">0{index + 1}</span> {step.title}
                        </p>
                        <AnimatePresence initial={false}>
                          {isActive && (
                            <motion.div initial={reduce ? false : { height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={reduce ? undefined : { height: 0, opacity: 0 }} className="overflow-hidden">
                              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{step.desc}</p>
                              <ul className="mt-2 space-y-1">
                                {step.points.map(point => (
                                  <li key={point} className="flex items-center gap-1.5 text-[11px] text-ink-muted"><Check className="h-3 w-3 text-lime-400" /> {point}</li>
                                ))}
                              </ul>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </button>
                </li>
              )
            })}
          </ol>
        </div>

        <div className="relative min-h-0 lg:min-h-[360px]">
          <div className="lg:sticky lg:top-28">
            <AnimatePresence mode="wait">
              <motion.div
                key={active}
                initial={reduce ? false : { opacity: 0, y: 16, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? undefined : { opacity: 0, y: -12, scale: 0.985 }}
                transition={{ duration: 0.35 }}
                className="card relative overflow-hidden p-6 sm:p-8"
              >
                <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl" />
                <span className="eyebrow">Step 0{active + 1} / 05</span>
                <h3 className="mt-3 break-words-safe font-display text-xl font-bold xs:text-2xl">{STEPS[active].title}</h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-muted">{STEPS[active].desc}</p>
                <div className="mt-6 rounded-2xl border border-[var(--glass-border)] bg-[rgba(4,7,14,.45)] p-4">
                  {active === 0 && (
                    <div className="relative flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-violet-400/30 bg-[rgba(124,92,255,.05)]">
                      <div className="animate-scan absolute inset-x-4 h-px bg-[linear-gradient(90deg,transparent,#22d3ee,transparent)]" />
                      <Upload className="h-8 w-8 text-violet-300" />
                      <p className="mt-3 text-xs font-semibold text-ink">resume.pdf</p>
                      <p className="text-[10px] text-ink-muted">Drop to scan · 5MB max</p>
                    </div>
                  )}
                  {active === 1 && (
                    <div className="space-y-2.5">
                      {[['React', 94], ['Node.js', 88], ['MongoDB', 72], ['AWS', 41]].map(([skill, score]) => (
                        <div key={skill}>
                          <div className="mb-1 flex justify-between text-[11px]"><span className="font-medium text-ink">{skill}</span><span className="font-mono text-ink-muted">{score}%</span></div>
                          <div className="h-1.5 rounded-full bg-white/10"><div className="h-full rounded-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee)]" style={{ width: `${score}%` }} /></div>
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
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px]"><span className="text-ink-muted">Question 7 of 20</span><span className="font-mono text-cyan-300">18:42</span></div>
                      <div className="h-1.5 rounded-full bg-white/10"><div className="h-full w-[35%] rounded-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee)]" /></div>
                      <div className="mt-3 rounded-xl border border-[var(--glass-border)] bg-white/[0.03] p-3">
                        <p className="text-xs font-semibold text-ink">Which hook runs after every render in React?</p>
                        <div className="mt-2 space-y-1.5">
                          {['useMemo', 'useEffect', 'useLayoutEffect'].map((option, index) => (
                            <div key={option} className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${index === 1 ? 'border-lime-400/35 bg-lime-400/[0.08] text-lime-200' : 'border-white/10 text-ink-muted'}`}>{option}</div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  {active === 4 && (
                    <div className="flex flex-wrap items-center justify-center gap-5">
                      <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-4 border-lime-400/30">
                        <span className="font-display text-3xl font-bold text-lime-300">86</span>
                      </div>
                      <div className="space-y-2">
                        <Badge tone="lime"><ShieldCheck className="h-3 w-3" /> 3 skills proven</Badge>
                        <p className="text-xs text-ink-muted">2 shaky · 1 not shown</p>
                        <Button size="sm" variant="secondary" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>Sample report</Button>
                      </div>
                    </div>
                  )}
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
    <section className="page-shell">
      <SectionHeading eyebrow="Built different" title="Everything you need to walk in ready" description="A complete interview loop: parse, target, practice, evaluate and improve." />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(feature => {
          const Icon = feature.icon
          return (
            <TiltCard key={feature.title} className={`group ${feature.span || ''}`}>
              <Card className="h-full border-white/[0.07] p-5 transition group-hover:border-violet-400/30 sm:p-6">
                <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] ${
                  feature.tone === 'lime' ? 'text-lime-300' : feature.tone === 'cyan' ? 'text-cyan-300' : feature.tone === 'magenta' ? 'text-pink-300' : feature.tone === 'amber' ? 'text-amber-300' : 'text-violet-300'
                }`}>
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold">{feature.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{feature.desc}</p>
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
      <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
        <div>
          <SectionHeading align="left" eyebrow="Resume Proof Score" title="A skill on your resume is a claim. We check it." description="Each claimed skill is tested at three depths. The label is based on evidence, never vibes. Tap a badge to see the states." />
          <div className="mt-6 grid gap-2 sm:grid-cols-3">
            {[['Proven', 'Passed fundamentals, applied and production depth.', 'lime'], ['Shaky', 'Some depth missing or inconsistent answers.', 'amber'], ['Not Shown', 'Not enough evidence to verify the skill.', 'neutral']].map(([label, desc, toneName]) => (
              <div key={label} className="rounded-xl border border-[var(--glass-border)] bg-white/[0.025] p-3">
                <Badge tone={toneName}>{label}</Badge>
                <p className="mt-2 text-[11px] leading-snug text-ink-muted">{desc}</p>
              </div>
            ))}
          </div>
        </div>
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">Live demo</p>
            <span className="text-[10px] text-ink-muted">tap to cycle →</span>
          </div>
          <div className="space-y-2.5">
            {states.map(item => {
              const ProofIcon = Icon[item.state]
              return (
                <button
                  key={item.skill}
                  type="button"
                  onClick={() => cycle(item.skill)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-[var(--glass-border)] bg-white/[0.025] p-3.5 text-left transition hover:border-violet-400/35 hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                >
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                    item.state === 'proven' ? 'border-lime-400/30 bg-lime-400/10 text-lime-300' : item.state === 'shaky' ? 'border-amber-400/30 bg-amber-400/10 text-amber-300' : 'border-white/10 bg-white/[0.04] text-ink-muted'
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
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-cyan-400/15 bg-cyan-400/[0.05] px-3 py-2.5 text-[11px] text-cyan-200">
            <Lock className="h-3.5 w-3.5 shrink-0" /> Correct answers are never stored in the browser before you submit.
          </div>
        </Card>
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
      <SectionHeading eyebrow="Sample report" title="A report you can act on" description="Not just a score. See the proof behind it, the questions you missed, and what to fix first." />
      <Card className="mt-10 overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--glass-border)] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-lime-400/25 bg-lime-400/10 text-lime-300"><Award className="h-4 w-4" /></span>
            <div>
              <p className="text-sm font-semibold text-ink">Full-stack interview · 20 questions</p>
              <p className="text-[11px] text-ink-muted">Intermediate · 18m 42s · 2 skills flagged</p>
            </div>
          </div>
          <div className="flex gap-1 rounded-xl border border-[var(--glass-border)] bg-white/[0.03] p-1">
            {['overview', 'skills'].map(item => (
              <button key={item} type="button" onClick={() => setTab(item)} className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold capitalize transition ${tab === item ? 'bg-violet-400/15 text-violet-200' : 'text-ink-muted hover:text-ink'}`}>{item}</button>
            ))}
          </div>
        </div>
        <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--glass-border)] bg-[rgba(4,7,14,.4)] p-5 text-center">
            <div className="relative flex h-36 w-36 items-center justify-center">
              <svg className="-rotate-90" width="144" height="144" aria-hidden>
                <circle cx="72" cy="72" r="62" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="10" />
                <motion.circle cx="72" cy="72" r="62" fill="none" stroke="#a3e635" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${2 * Math.PI * 62 * 0.78} ${2 * Math.PI * 62}`} initial={{ strokeDasharray: `0 ${2 * Math.PI * 62}` }} whileInView={{ strokeDasharray: `${2 * Math.PI * 62 * 0.78} ${2 * Math.PI * 62}` }} viewport={{ once: true }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-4xl font-bold text-lime-300">78</span>
                <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">overall</span>
              </div>
            </div>
            <Badge tone="lime" className="mt-3">Good · interview ready</Badge>
            <p className="mt-3 text-[11px] leading-relaxed text-ink-muted">Top 28% of intermediate attempts. Backend depth is the fastest win.</p>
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
                  <div key={item.skill} className="rounded-2xl border border-[var(--glass-border)] bg-white/[0.025] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">{item.skill}</p>
                      <Badge tone={item.state === 'Proven' ? 'lime' : item.state === 'Shaky' ? 'amber' : 'neutral'}>{item.state}</Badge>
                    </div>
                    <div className="mt-3 h-1.5 rounded-full bg-white/10"><div className={`h-full rounded-full ${item.state === 'Proven' ? 'bg-lime-400' : item.state === 'Shaky' ? 'bg-amber-400' : 'bg-slate-600'}`} style={{ width: `${item.score}%` }} /></div>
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
  const [index, setIndex] = useState(0)
  const reduce = useReducedMotion()

  useEffect(() => {
    if (reduce) return undefined
    const id = window.setInterval(() => setIndex(value => (value + 1) % TESTIMONIALS.length), 6500)
    return () => window.clearInterval(id)
  }, [reduce])

  const active = TESTIMONIALS[index]
  return (
    <section className="page-shell">
      <SectionHeading eyebrow="Candidate stories" title="Signal beats guesswork" />
      <div className="mx-auto mt-10 max-w-3xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.name}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="relative p-6 text-center sm:p-10">
              <Quote className="mx-auto h-8 w-8 text-violet-400/40" aria-hidden />
              <blockquote className="mt-4 font-display text-lg font-medium leading-relaxed text-ink sm:text-2xl">
                “{active.quote}”
              </blockquote>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/40 to-cyan-500/30 font-display text-sm font-bold text-white">
                  {active.name.split(' ').map(part => part[0]).join('')}
                </span>
                <div className="min-w-0 text-left">
                  <p className="break-words-safe text-sm font-semibold text-ink">{active.name}</p>
                  <p className="break-words-safe text-xs text-ink-muted">{active.role}</p>
                </div>
                <Badge tone="lime" className="ml-2 shrink-0">Scored {active.score}</Badge>
              </div>
            </Card>
          </motion.div>
        </AnimatePresence>
        <div className="mt-3 flex justify-center gap-0.5">
          {TESTIMONIALS.map((item, i) => (
            <button
              key={item.name}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Show testimonial ${i + 1}`}
              aria-current={i === index}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full p-0 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
            >
              <span className={`block h-1.5 rounded-full transition-all ${i === index ? 'w-7 bg-violet-400' : 'w-1.5 bg-white/20'}`} />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section id="faq" className="section-pad page-shell scroll-mt-24">
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <SectionHeading align="left" eyebrow="FAQ" title="Questions, answered" description="Everything about accounts, data and how the interview works." />
        </div>
        <div className="space-y-2">
          {FAQS.map((item, index) => {
            const expanded = open === index
            return (
              <div key={item.q} className="overflow-hidden rounded-2xl border border-[var(--glass-border)] bg-white/[0.02]">
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? -1 : index)}
                  aria-expanded={expanded}
                  className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                >
                  <span className="min-w-0 break-words-safe text-sm font-semibold text-ink">{item.q}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-ink-muted transition-transform ${expanded ? 'rotate-180' : ''}`} aria-hidden />
                </button>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                      <p className="px-4 pb-4 text-sm leading-relaxed text-ink-muted">{item.a}</p>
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
  return (
    <section className="page-shell">
      <div className="relative overflow-hidden rounded-[32px] border border-violet-400/20 p-8 text-center sm:p-14">
        <AuroraBackdrop variant="lime" />
        <div className="relative">
          <span className="eyebrow justify-center"><Flame className="h-3.5 w-3.5 text-amber-300" /> Your next interview starts here</span>
          <h2 className="mx-auto mt-4 max-w-2xl font-display text-[clamp(1.8rem,4vw,3rem)] font-bold leading-tight text-balance">
            Stop rehearsing generic answers. Prove the ones on <span className="text-gradient-aurora">your resume</span>.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink-muted">
            One upload, one focused interview, one clear report. Free to start, no credit card, no noise.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link to="/upload" className="inline-flex w-full justify-center sm:w-auto"><Button size="lg" className="w-full sm:w-auto" leftIcon={<Target className="h-4 w-4" />} rightIcon={<ArrowRight className="h-4 w-4" />}>Start free interview</Button></Link>
            <Link to="/login" className="inline-flex w-full justify-center sm:w-auto"><Button size="lg" variant="secondary" className="w-full sm:w-auto">Log in with a code</Button></Link>
          </div>
          <p className="mt-4 text-[11px] text-ink-muted">Tip: press <Kbd>⌘</Kbd> <Kbd>K</Kbd> anywhere to jump around.</p>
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
