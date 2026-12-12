import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion'
import {
  Upload, Brain, BarChart2, ArrowRight, CheckCircle,
  Zap, Star, Shield, Clock, Target, Menu, X, Sparkles
} from 'lucide-react'
import ThemeToggle from '../components/ThemeToggle'
import UserMenu from '../components/UserMenu'
import HeroVisual from '../components/visuals/HeroVisual'

const TECH_TAGS = [
  'React', 'Vue', 'Angular', 'Next.js', 'Node.js', 'Express', 'Django',
  'FastAPI', 'Spring Boot', 'MongoDB', 'MySQL', 'PostgreSQL', 'Redis',
  'Docker', 'Kubernetes', 'AWS', 'Linux', 'Python', 'Java', 'TypeScript',
  'Go', 'Rust', 'TensorFlow', 'PyTorch', 'GraphQL', 'REST APIs', 'Git',
  'CI/CD', 'Microservices', 'Kafka', 'Elasticsearch',
]

const STEPS = [
  { icon: Upload,    color: 'from-blue-500 to-cyan-500',   title: 'Upload Resume',        desc: 'PDF or DOCX — AI reads your skills in seconds' },
  { icon: Brain,     color: 'from-violet-500 to-fuchsia-500', title: 'AI Generates Test', desc: '10–20 personalized questions in your tech stack' },
  { icon: BarChart2, color: 'from-emerald-500 to-teal-500', title: 'Get Detailed Results', desc: 'Score, explanations & a tailored improvement plan' },
]

const FEATURES = [
  { icon: Brain,     title: 'Personalized Questions',  desc: 'AI tailors every question to YOUR resume skills, not generic content' },
  { icon: Target,    title: '5 Question Types',        desc: 'MCQ, True/False, Fill-in-blank, Code output, Short answer' },
  { icon: Clock,     title: 'Timed Practice',          desc: 'Real interview pressure with per-question timer and auto-submit' },
  { icon: BarChart2, title: 'Detailed Score Report',   desc: 'Category breakdown, per-question explanations, why others are wrong' },
  { icon: Zap,       title: 'AI Improvement Plan',     desc: '5-day personalized study schedule targeting your exact weak spots' },
  { icon: Shield,    title: 'Private & Secure',        desc: 'Your resume, tests and results are visible only to your account' },
]

function TiltCard({ children, className = '' }) {
  const reduceMotion = useReducedMotion()
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rx = useSpring(useTransform(y, [-0.5, 0.5], [8, -8]), { stiffness: 180, damping: 20 })
  const ry = useSpring(useTransform(x, [-0.5, 0.5], [-8, 8]), { stiffness: 180, damping: 20 })

  function onMove(e) {
    if (reduceMotion) return
    const rect = e.currentTarget.getBoundingClientRect()
    x.set((e.clientX - rect.left) / rect.width - 0.5)
    y.set((e.clientY - rect.top) / rect.height - 0.5)
  }
  function onLeave() { x.set(0); y.set(0) }

  return (
    <motion.div
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={reduceMotion ? undefined : { rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
      className={className}
    >
      {children}
    </motion.div>
  )
}

function Badge3D({ label }) {
  return (
    <motion.span
      whileHover={{ y: -4, scale: 1.04, rotateX: 8, rotateY: -8 }}
      transition={{ type: 'spring', stiffness: 260, damping: 18 }}
      className="inline-flex items-center px-4 py-2.5 sm:px-6 sm:py-3 bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap shadow-[0_10px_20px_-12px_rgba(79,70,229,.45)] hover:shadow-[0_18px_30px_-14px_rgba(79,70,229,.45)] cursor-default"
      style={{ transformStyle: 'preserve-3d' }}
    >
      <span style={{ transform: 'translateZ(14px)' }}>{label}</span>
    </motion.span>
  )
}

export default function Landing() {
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-[#fcfcff] dark:bg-slate-950 overflow-x-hidden transition-colors duration-300">
      <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-100 dark:border-slate-800 transition-colors">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-primary-500/20">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <span className="font-black text-slate-900 dark:text-white text-lg tracking-tight">MockAI</span>
          </div>

          <div className="hidden md:flex items-center gap-2">
            <a href="#how" className="px-3 py-2 text-sm font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white">How it works</a>
            <a href="#features" className="px-3 py-2 text-sm font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white">Features</a>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <div className="hidden sm:block"><UserMenu /></div>
            <button onClick={() => navigate('/upload')} className="btn-primary text-sm py-2.5 hidden md:inline-flex">
              Start Free Test
            </button>
            <button
              onClick={() => setMenuOpen(v => !v)}
              className="md:hidden p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-slate-100 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl px-4 py-4 space-y-2">
            <a href="#how" onClick={() => setMenuOpen(false)} className="block px-3 py-3 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">How it works</a>
            <a href="#features" onClick={() => setMenuOpen(false)} className="block px-3 py-3 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">Features</a>
            <button onClick={() => { setMenuOpen(false); navigate('/upload') }} className="btn-primary w-full justify-center flex">Start Free Test</button>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800"><UserMenu /></div>
          </div>
        )}
      </nav>

      <section className="relative pt-28 sm:pt-32 pb-16 sm:pb-24 px-4 overflow-hidden">
        <div className="absolute top-20 left-1/4 w-72 sm:w-96 h-72 sm:h-96 bg-primary-200 dark:bg-primary-900/20 rounded-full blur-3xl opacity-60 pointer-events-none animate-aurora" />
        <div className="absolute top-40 right-1/4 w-56 sm:w-72 h-56 sm:h-72 bg-violet-200 dark:bg-violet-900/20 rounded-full blur-3xl opacity-60 pointer-events-none animate-drift" />
        <div className="absolute inset-x-0 top-16 h-[500px] bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,.18),transparent_60%)] pointer-events-none" />

        <div className="relative max-w-6xl mx-auto grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-800/50 rounded-full text-primary-700 dark:text-primary-300 text-sm font-medium mb-6">
              <Zap className="w-3.5 h-3.5" /> Powered by Gemini AI · Secure Login
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-black text-slate-900 dark:text-white leading-[1.05] mb-6">
              Test Your Tech Skills.{' '}
              <span className="bg-gradient-to-r from-primary-600 via-violet-600 to-indigo-500 bg-clip-text text-transparent">
                Know Exactly
              </span>{' '}
              Where You Stand.
            </h1>

            <p className="text-lg sm:text-xl text-slate-500 dark:text-slate-400 max-w-2xl mx-auto lg:mx-0 mb-10 leading-relaxed">
              Upload your resume, let AI read your skills, and get a personalized interview test in <strong className="text-slate-700 dark:text-slate-200">30 seconds</strong>.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
              <button
                onClick={() => navigate('/upload')}
                className="btn-primary text-base sm:text-lg px-7 sm:px-8 py-4 flex items-center gap-2 shadow-2xl shadow-primary-500/20 w-full sm:w-auto justify-center"
              >
                Start My Mock Interview <ArrowRight className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <div className="flex -space-x-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <span className="text-sm font-medium">Trusted by 10,000+ devs</span>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap justify-center lg:justify-start gap-3">
              {['Resume-aware questions', '3D learning experience', 'Private progress tracking'].map((item) => (
                <span key={item} className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> {item}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div initial={reduceMotion ? false : { opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="w-full">
            <HeroVisual />
          </motion.div>
        </div>
      </section>

      <section className="px-4 -mt-2 pb-10">
        <div className="max-w-5xl mx-auto">
          <TiltCard className="max-w-2xl mx-auto">
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl rounded-3xl shadow-[0_32px_80px_-32px_rgba(79,70,229,.42)] dark:shadow-[0_32px_80px_-32px_rgba(0,0,0,.6)] border border-white dark:border-slate-800 p-5 sm:p-6 ring-1 ring-slate-200/50 dark:ring-slate-700/50 transition-all">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wider font-semibold">React + Node.js · Junior</p>
                  <p className="font-bold text-slate-900 dark:text-white text-lg">Your Mock Results</p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-black text-primary-600 dark:text-primary-400">78%</div>
                  <div className="text-xs text-slate-400 dark:text-slate-500">14/18 correct</div>
                </div>
              </div>

              {[
                { label: 'React',      pct: 88, color: 'bg-blue-500' },
                { label: 'Node.js',    pct: 65, color: 'bg-green-500' },
                { label: 'JavaScript', pct: 90, color: 'bg-yellow-500' },
                { label: 'MongoDB',    pct: 50, color: 'bg-red-400' },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-3 mb-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400 w-16 sm:w-20 text-right">{item.label}</span>
                  <div className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                    <motion.div initial={reduceMotion ? false : { width: 0 }} whileInView={{ width: `${item.pct}%` }} viewport={{ once: true }} className={`h-2 rounded-full ${item.color}`} />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 w-8">{item.pct}%</span>
                </div>
              ))}
              <div className="mt-3 px-3 py-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800/50 rounded-xl text-xs text-amber-800 dark:text-amber-300">
                <strong>AI Plan:</strong> Focus on MongoDB aggregation pipelines — asked in 90% of backend interviews
              </div>
            </div>
          </TiltCard>
        </div>
      </section>

      <section id="how" className="py-20 sm:py-24 px-4 bg-slate-50 dark:bg-slate-900/50 transition-colors">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14 sm:mb-16">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-primary-600 dark:text-primary-400 mb-3">Simple flow</p>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white mb-4">How It Works</h2>
            <p className="text-slate-500 dark:text-slate-400">From resume to results in under 5 minutes</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {STEPS.map((step, i) => (
              <motion.div key={step.title} initial={reduceMotion ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
                <TiltCard className="h-full">
                  <div className="card p-7 sm:p-8 text-center h-full border-transparent hover:border-primary-200 dark:hover:border-primary-800/60">
                    <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center mx-auto mb-6 shadow-lg`} style={{ transform: 'translateZ(20px)' }}>
                      <step.icon className="w-8 h-8 text-white" />
                    </div>
                    <div className="w-7 h-7 rounded-full bg-primary-600 text-white text-xs font-bold flex items-center justify-center mx-auto -mt-2 mb-4 shadow-lg shadow-primary-500/30">
                      {i + 1}
                    </div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-xl mb-3">{step.title}</h3>
                    <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed">{step.desc}</p>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="py-20 sm:py-24 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14 sm:mb-16">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-primary-600 dark:text-primary-400 mb-3">Built for growth</p>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white mb-4">Everything You Need to Ace Your Interview</h2>
            <p className="text-slate-500 dark:text-slate-400">Built for developers who want to actually improve</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {FEATURES.map((f, i) => (
              <motion.div key={f.title} initial={reduceMotion ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
                <TiltCard className="h-full">
                  <div className="card p-6 h-full border-transparent hover:border-primary-100 dark:hover:border-primary-900/50">
                    <div className="w-12 h-12 rounded-xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center mb-4 shadow-inner">
                      <f.icon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                    </div>
                    <h3 className="font-semibold text-slate-900 dark:text-white text-lg mb-2">{f.title}</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">{f.desc}</p>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-slate-50 dark:bg-slate-900/30 overflow-hidden transition-colors">
        <div className="text-center mb-8 px-4">
          <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-[0.2em]">Supported Tech Stacks</p>
        </div>
        <div className="flex gap-4 overflow-hidden py-4">
          <div className="flex gap-4 animate-[scroll_40s_linear_infinite] min-w-max px-4">
            {[...TECH_TAGS, ...TECH_TAGS].map((tag, i) => (
              <Badge3D key={`${tag}-${i}`} label={tag} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 sm:py-24 px-4 bg-gradient-to-br from-primary-600 via-indigo-600 to-violet-700 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none bg-mesh-gradient" />
        <div className="absolute -top-20 right-0 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
        <div className="relative max-w-2xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 text-white/90 text-sm font-semibold mb-6 border border-white/10">
            <Sparkles className="w-4 h-4" /> Your next interview win starts here
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-6">Ready to Know Where You Stand?</h2>
          <p className="text-primary-100 text-lg mb-10 opacity-90">Log in, track your progress, and practice with AI-powered mock interviews.</p>
          <button
            onClick={() => navigate('/upload')}
            className="px-8 sm:px-10 py-4 sm:py-5 bg-white text-primary-700 font-bold rounded-2xl text-lg sm:text-xl hover:shadow-2xl hover:scale-105 transition-all flex items-center gap-3 mx-auto shadow-xl"
          >
            Take My Mock Interview <ArrowRight className="w-6 h-6" />
          </button>
        </div>
      </section>

      <footer className="py-12 px-4 border-t border-slate-100 dark:border-slate-900 text-center text-sm text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-950 transition-colors">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 opacity-70">
            <Brain className="w-4 h-4" />
            <span className="font-bold">MockAI</span>
          </div>
          <p>© {new Date().getFullYear()} MockAI · Built with Gemini AI</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-primary-500 transition-colors">Privacy</a>
            <a href="#" className="hover:text-primary-500 transition-colors">Terms</a>
            <a href="#" className="hover:text-primary-500 transition-colors">Feedback</a>
          </div>
        </div>
      </footer>

      <style>{`
        @keyframes scroll {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  )
}
