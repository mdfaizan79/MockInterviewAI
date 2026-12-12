import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion, AnimatePresence } from 'framer-motion'
import {
  Upload, Brain, BarChart2, ArrowRight, CheckCircle,
  Zap, Shield, Clock, Target, Menu, X, Sparkles, ChevronDown,
  FileSearch, LineChart, Star
} from 'lucide-react'
import ThemeToggle from '../components/ThemeToggle'
import UserMenu from '../components/UserMenu'
import HeroVisual from '../components/visuals/HeroVisual'

const STEPS = [
  { icon: Upload,    title: 'Upload your resume',  desc: 'Drop a PDF or DOCX. MockAI reads your real skills and experience.', accent: 'from-indigo-500 to-violet-500' },
  { icon: Brain,     title: 'Get a tailored test', desc: 'AI generates interview questions matched to your stack and level.', accent: 'from-violet-500 to-fuchsia-500' },
  { icon: BarChart2, title: 'Learn what to fix',   desc: 'See your score, explanations, and a focused improvement plan.', accent: 'from-amber-400 to-gold-500' },
]

const FEATURES = [
  { icon: Brain,     title: 'Resume-aware questions',  desc: 'Questions are built from your actual skills, not a generic quiz bank.' },
  { icon: Target,    title: 'Real interview formats',  desc: 'MCQ, true/false, fill-in-blank, code output, and short answers.' },
  { icon: Clock,     title: 'Focused practice',        desc: 'Timed sessions that feel real, without overwhelming the interface.' },
  { icon: BarChart2, title: 'Clear score reports',     desc: 'Category breakdowns and explanations that show exactly what went wrong.' },
  { icon: FileSearch,title: 'ATS resume checker',      desc: 'Get a rule-based ATS score, priority fixes, and an editable draft.' },
  { icon: Shield,    title: 'Private by design',       desc: 'Your resume, reports, and results stay inside your account.' },
]

const FAQS = [
  { q: 'Do I need an account?', a: 'Yes. Sign in is required so your resume, tests, ATS reports, and progress stay private and saved to you.' },
  { q: 'What file types are supported?', a: 'Resume upload and ATS checks support PDF and DOCX files up to 5MB. Scanned or image-only files are rejected with a clear message.' },
  { q: 'How is the ATS score calculated?', a: 'Parsing, sections, keywords, and content checks are calculated by deterministic rules in code. AI is only used for content suggestions and draft help.' },
  { q: 'Is this the same as a real ATS?', a: 'No. It is a practical estimate. Different ATS systems parse and rank resumes differently, so the report focuses on clear, fixable issues.' },
]

function CountUp({ value, suffix = '%' }) {
  const reduce = useReducedMotion()
  const [n, setN] = useState(0)
  useEffect(() => {
    if (reduce) { setN(value); return }
    let frame; const start = performance.now(); const dur = 900
    const tick = (now) => {
      const p = Math.min(1, (now - start) / dur)
      const eased = 1 - Math.pow(1 - p, 3)
      setN(Math.round(eased * value))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, reduce])
  return <>{n}{suffix}</>
}

function TiltCard({ children, className = '' }) {
  const reduceMotion = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [6, -6]), { stiffness: 180, damping: 20 })
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-6, 6]), { stiffness: 180, damping: 20 })
  function onMove(e) {
    if (reduceMotion) return
    const rect = e.currentTarget.getBoundingClientRect()
    x.set((e.clientX - rect.left) / rect.width - 0.5)
    y.set((e.clientY - rect.top) / rect.height - 0.5)
  }
  function onLeave() { x.set(0); y.set(0) }
  return (
    <motion.div onMouseMove={onMove} onMouseLeave={onLeave}
      style={reduceMotion ? undefined : { rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
      className={className}>
      {children}
    </motion.div>
  )
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-slate-200/70 dark:border-white/10 last:border-b-0">
      <button onClick={() => setOpen(v => !v)} className="w-full flex items-center justify-between gap-4 py-5 text-left">
        <span className="font-semibold text-slate-900 dark:text-slate-100">{q}</span>
        <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <p className="pb-5 text-sm leading-7 text-slate-600 dark:text-slate-400 max-w-3xl">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function Landing() {
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="min-h-screen bg-[#f7f7fb] dark:bg-[#0a0d1a] text-slate-900 dark:text-slate-100 overflow-x-hidden transition-colors duration-300">
      {/* Navbar */}
      <nav className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/82 dark:bg-[#0a0d1a]/82 backdrop-blur-xl border-b border-slate-200/70 dark:border-white/10 shadow-[0_10px_30px_-20px_rgba(0,0,0,.45)]' : 'bg-transparent border-b border-transparent'}`}>
        <div className={`max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-3 transition-all duration-300 ${scrolled ? 'h-16' : 'h-20'}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-indigo-700 flex items-center justify-center shadow-lg shadow-indigo-500/25 ring-1 ring-white/20">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <span className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white">MockAI</span>
              <span className="hidden sm:inline ml-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400 dark:text-slate-500">Interview Studio</span>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-1">
            {['How it works', 'Features', 'FAQ'].map((item) => (
              <a key={item} href={`#${item.toLowerCase().replace(/\s+/g, '-')}`} className="relative px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-colors group">
                {item}
                <span className="absolute left-4 right-4 -bottom-0.5 h-px bg-gradient-to-r from-transparent via-indigo-500 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              </a>
            ))}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <div className="hidden sm:block"><UserMenu /></div>
            <button onClick={() => navigate('/upload')} className="hidden md:inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all active:scale-[0.98]">
              Start practice
              <ArrowRight className="w-4 h-4" />
            </button>
            <button onClick={() => setMenuOpen(v => !v)} className="md:hidden p-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 bg-white/50 dark:bg-white/5" aria-label="Toggle menu">
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="md:hidden border-t border-slate-200/70 dark:border-white/10 bg-white/95 dark:bg-[#0f1424]/95 backdrop-blur-xl overflow-hidden">
              <div className="px-4 py-4 space-y-1">
                {['How it works', 'Features', 'FAQ'].map((item) => (
                  <a key={item} href={`#${item.toLowerCase().replace(/\s+/g, '-')}`} onClick={() => setMenuOpen(false)} className="block px-3 py-3 rounded-xl text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5">{item}</a>
                ))}
                <button onClick={() => { setMenuOpen(false); navigate('/upload') }} className="w-full mt-2 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-indigo-600 text-white text-sm font-semibold">Start practice <ArrowRight className="w-4 h-4" /></button>
                <div className="pt-2 border-t border-slate-200/70 dark:border-white/10"><UserMenu /></div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 sm:pt-36 lg:pt-40 pb-16 sm:pb-20 px-4 sm:px-6 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,.18),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,.22),transparent_65%)]" />
          <div className="absolute top-24 right-[10%] w-72 h-72 bg-violet-500/10 dark:bg-violet-500/15 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-[5%] w-64 h-64 bg-gold-400/10 dark:bg-gold-400/10 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-indigo-200/70 dark:border-indigo-400/20 bg-white/70 dark:bg-white/5 backdrop-blur text-sm text-slate-700 dark:text-slate-300 mb-7">
              <span className="w-1.5 h-1.5 rounded-full bg-gold-400 shadow-[0_0_0_4px_rgba(212,168,83,.12)]" />
              AI-powered practice, built for real interviews
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tight leading-[1.04] text-slate-950 dark:text-white">
              Prepare with
              <span className="block mt-1 bg-gradient-to-r from-indigo-600 via-violet-500 to-indigo-400 dark:from-indigo-300 dark:via-violet-300 dark:to-indigo-200 bg-clip-text text-transparent">quiet confidence.</span>
            </h1>

            <p className="mt-7 text-lg sm:text-xl leading-8 text-slate-600 dark:text-slate-400 max-w-xl">
              Upload your resume, get a personalized mock interview, and see exactly where to improve — before the real one.
            </p>

            <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center gap-4">
              <button onClick={() => navigate('/upload')} className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-base shadow-xl shadow-indigo-500/25 hover:shadow-indigo-500/35 transition-all active:scale-[0.98] w-full sm:w-auto">
                Start free practice
                <ArrowRight className="w-5 h-5 group-hover:translate-x-0.5 transition-transform" />
              </button>
              <a href="#how-it-works" className="inline-flex items-center gap-2 px-2 py-3 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors">
                See how it works
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3">
              {['Private to your account', 'Resume-aware questions', 'ATS checker included'].map((item) => (
                <span key={item} className="inline-flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                  <CheckCircle className="w-4 h-4 text-gold-500" />
                  {item}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.1 }} className="relative">
            <div className="absolute -inset-4 bg-gradient-to-tr from-indigo-500/10 via-transparent to-gold-400/10 rounded-[2.5rem] blur-2xl pointer-events-none" />
            <HeroVisual />
          </motion.div>
        </div>
      </section>

      {/* Preview */}
      <section className="px-4 sm:px-6 pb-8 sm:pb-12">
        <div className="max-w-6xl mx-auto">
          <div className="grid lg:grid-cols-5 gap-6 items-stretch">
            <TiltCard className="lg:col-span-3">
              <div className="h-full rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] backdrop-blur-xl p-6 sm:p-8 shadow-[0_20px_60px_-30px_rgba(15,23,42,.35)] dark:shadow-[0_20px_60px_-30px_rgba(0,0,0,.6)]">
                <div className="flex items-start justify-between gap-4 mb-6">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-slate-400 dark:text-slate-500">Sample result preview</p>
                    <h3 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">Frontend Developer mock</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">React · Node.js · JavaScript</p>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-4xl font-bold text-indigo-600 dark:text-indigo-300"><CountUp value={78} /></div>
                    <p className="text-xs text-slate-400 mt-1">overall score</p>
                  </div>
                </div>
                <div className="space-y-4">
                  {[
                    { label: 'React', pct: 88, color: 'bg-indigo-500' },
                    { label: 'JavaScript', pct: 90, color: 'bg-violet-500' },
                    { label: 'Node.js', pct: 65, color: 'bg-sky-500' },
                    { label: 'MongoDB', pct: 50, color: 'bg-gold-400' },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-4">
                      <span className="w-20 text-sm text-slate-500 dark:text-slate-400">{item.label}</span>
                      <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                        <motion.div initial={reduceMotion ? false : { width: 0 }} whileInView={{ width: `${item.pct}%` }} viewport={{ once: true }} transition={{ duration: 0.8, ease: 'easeOut' }} className={`h-full rounded-full ${item.color}`} />
                      </div>
                      <span className="w-10 text-sm font-semibold text-slate-700 dark:text-slate-300 tabular-nums">{item.pct}%</span>
                    </div>
                  ))}
                </div>
                <div className="mt-6 p-4 rounded-2xl bg-[#fbf7ef] dark:bg-gold-500/10 border border-gold-200/70 dark:border-gold-500/20">
                  <p className="text-sm text-slate-700 dark:text-slate-200"><span className="font-semibold text-gold-700 dark:text-gold-300">Focus next:</span> MongoDB aggregation pipelines — practice explaining stages and real use cases.</p>
                </div>
              </div>
            </TiltCard>

            <div className="lg:col-span-2 grid gap-4">
              {[
                { icon: Sparkles, title: 'Personalized', desc: 'Built around the skills on your resume.', tone: 'text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10' },
                { icon: LineChart, title: 'Actionable', desc: 'Clear feedback, not just a score.', tone: 'text-violet-500 bg-violet-50 dark:bg-violet-500/10' },
                { icon: Shield, title: 'Private', desc: 'Saved to your account, visible only to you.', tone: 'text-gold-600 bg-gold-50 dark:bg-gold-500/10' },
              ].map((card) => (
                <div key={card.title} className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] p-5 flex items-start gap-4">
                  <div className={`w-11 h-11 rounded-2xl flex items-center justify-center ${card.tone}`}><card.icon className="w-5 h-5" /></div>
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">{card.title}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 leading-6">{card.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-20 sm:py-24 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="max-w-2xl mb-14">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-indigo-600 dark:text-indigo-300 mb-3">How it works</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">A simple path to better answers.</h2>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">Three steps, no clutter — just useful practice.</p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {STEPS.map((step, i) => (
              <motion.div key={step.title} initial={reduceMotion ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
                <TiltCard className="h-full">
                  <div className="group h-full rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-white/[0.03] p-7 hover:border-indigo-300/60 dark:hover:border-indigo-400/20 hover:-translate-y-1 transition-all duration-300 hover:shadow-[0_20px_50px_-25px_rgba(99,102,241,.35)]">
                    <div className="flex items-center justify-between mb-8">
                      <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${step.accent} flex items-center justify-center shadow-lg shadow-indigo-500/15`}>
                        <step.icon className="w-6 h-6 text-white" />
                      </div>
                      <span className="font-display text-5xl font-bold text-slate-100 dark:text-white/[0.06]">0{i + 1}</span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-slate-900 dark:text-white">{step.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-400">{step.desc}</p>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 sm:py-24 px-4 sm:px-6 bg-white/50 dark:bg-white/[0.02] border-y border-slate-200/60 dark:border-white/5">
        <div className="max-w-6xl mx-auto">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-indigo-600 dark:text-indigo-300 mb-3">Features</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">Everything you need, nothing noisy.</h2>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">Designed to help you practice, understand, and improve.</p>
          </motion.div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => (
              <motion.div key={f.title} initial={reduceMotion ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}>
                <div className="group h-full rounded-3xl border border-slate-200/80 dark:border-white/10 bg-[#fbfbfe] dark:bg-[#11162a]/70 p-6 hover:-translate-y-1 hover:border-indigo-300/50 dark:hover:border-indigo-400/20 transition-all duration-300 hover:shadow-[0_18px_45px_-28px_rgba(99,102,241,.45)]">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-500/15 dark:to-violet-500/10 border border-indigo-100/80 dark:border-indigo-400/10 flex items-center justify-center mb-5">
                    <f.icon className="w-5 h-5 text-indigo-600 dark:text-indigo-300" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">{f.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-400">{f.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 sm:py-24 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-indigo-600 dark:text-indigo-300 mb-3">FAQ</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">A few good questions.</h2>
          </motion.div>
          <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] px-6 sm:px-8">
            {FAQS.map((faq) => <FaqItem key={faq.q} {...faq} />)}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 sm:px-6 pb-20">
        <div className="max-w-6xl mx-auto">
          <div className="relative overflow-hidden rounded-[2rem] border border-indigo-200/50 dark:border-indigo-400/15 bg-gradient-to-br from-[#121936] via-[#1a1f45] to-[#241a3f] px-6 sm:px-10 py-12 sm:py-16">
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute -top-20 right-0 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-10 w-56 h-56 bg-gold-400/10 rounded-full blur-3xl" />
            </div>
            <div className="relative max-w-2xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-gold-300/90 mb-4">Ready when you are</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">Your next interview deserves better preparation.</h2>
              <p className="mt-4 text-lg text-slate-300 leading-8">Practice with questions that match your resume, then fix what matters most.</p>
              <div className="mt-8">
                <button onClick={() => navigate('/upload')} className="inline-flex items-center gap-2 px-7 py-4 rounded-2xl bg-white text-slate-900 font-semibold hover:bg-slate-100 transition-all active:scale-[0.98] shadow-xl shadow-black/10">
                  Start free practice
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-4 sm:px-6 py-10 border-t border-slate-200/70 dark:border-white/10 bg-white/40 dark:bg-transparent">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
              <Brain className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-display font-semibold text-slate-900 dark:text-white">MockAI</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Practice smarter. Interview calmer.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500 dark:text-slate-400">
            <a href="#how-it-works" className="hover:text-slate-900 dark:hover:text-white transition-colors">How it works</a>
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition-colors">Features</a>
            <a href="#faq" className="hover:text-slate-900 dark:hover:text-white transition-colors">FAQ</a>
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500">© {new Date().getFullYear()} MockAI. Built with care.</p>
        </div>
      </footer>
    </div>
  )
}
