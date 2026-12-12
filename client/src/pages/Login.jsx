import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, Brain, CheckCircle, Code2, KeyRound, Loader2,
  Mail, ShieldCheck, Smartphone, Sparkles, User,
} from 'lucide-react'
import ThemeToggle from '../components/ThemeToggle'
import { useAuth } from '../context/AuthContext'
import { messageFrom } from '../services/api'

const PERKS = [
  { emoji: '📊', title: 'Saved history', desc: 'Every interview, score and improvement plan in one place.' },
  { emoji: '🏅', title: 'Sticker badges', desc: 'Earn original badges as your scores climb.' },
  { emoji: '📈', title: 'Progress tracking', desc: 'See your score trend and focus on weak areas.' },
  { emoji: '🔒', title: 'Private reports', desc: 'Your sessions and results are only visible to you.' },
]

const inputClass =
  'w-full pl-12 pr-4 py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/80 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all font-medium'

export default function Login() {
  const { user, requestOtp, verifyOtp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const nextParam = params.get('next')
  const safeNext = nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : null
  const from = location.state?.from || safeNext || '/profile'

  const [step, setStep] = useState('identifier')
  const [identifier, setIdentifier] = useState('')
  const [name, setName] = useState('')
  const [otp, setOtp] = useState('')
  const [meta, setMeta] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [resendIn, setResendIn] = useState(0)

  useEffect(() => {
    if (user) navigate(from, { replace: true })
  }, [user, from, navigate])

  useEffect(() => {
    if (resendIn <= 0) return
    const timer = setInterval(() => setResendIn(value => Math.max(0, value - 1)), 1000)
    return () => clearInterval(timer)
  }, [resendIn > 0]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleRequest = async (event) => {
    event?.preventDefault()
    if (!identifier.trim()) {
      setError('Enter your email or mobile number first.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const data = await requestOtp(identifier.trim(), name.trim())
      setMeta(data)
      setOtp('')
      setStep('otp')
      setResendIn(Number(data.resendAfter) || 30)
    } catch (requestError) {
      const retryAfter = requestError?.response?.data?.retryAfter
      if (retryAfter) setResendIn(Number(retryAfter) || 0)
      setError(messageFrom(requestError, 'Could not send the code. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const handleVerify = async (event) => {
    event.preventDefault()
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit code from your message.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await verifyOtp(identifier.trim(), otp.trim(), name.trim())
      navigate(from, { replace: true })
    } catch (verifyError) {
      setError(messageFrom(verifyError, 'That code did not work. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const resetIdentifier = () => {
    setStep('identifier')
    setOtp('')
    setError('')
    setMeta(null)
  }

  const isEmail = identifier.includes('@')

  return (
    <div className="min-h-screen bg-[#fcfcff] dark:bg-slate-950 transition-colors overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-primary-300/30 dark:bg-primary-900/20 blur-3xl animate-aurora" />
        <div className="absolute top-1/3 -right-24 w-80 h-80 rounded-full bg-violet-300/30 dark:bg-violet-900/20 blur-3xl animate-drift" />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 py-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-primary-500/25">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <span className="font-black text-slate-900 dark:text-white text-lg">MockAI</span>
        </Link>
        <ThemeToggle />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 pb-16 grid lg:grid-cols-2 gap-10 items-center min-h-[calc(100vh-5rem)]">
        {/* Marketing panel */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="hidden lg:block"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/80 dark:bg-slate-900/70 border border-primary-100 dark:border-primary-900/60 text-primary-700 dark:text-primary-300 text-sm font-bold mb-7 shadow-sm">
            <Sparkles className="w-4 h-4" /> Your interview journey, remembered
          </div>
          <h1 className="text-5xl font-black text-slate-900 dark:text-white leading-[1.08] mb-5">
            Track every score.
            <br />
            <span className="bg-gradient-to-r from-primary-600 to-violet-600 bg-clip-text text-transparent">
              Build every skill.
            </span>
          </h1>
          <p className="text-lg text-slate-500 dark:text-slate-400 max-w-md mb-9 leading-relaxed">
            Log in with just an email or mobile number — no password to remember. Your interviews, badges and progress stay with you.
          </p>

          <div className="grid sm:grid-cols-2 gap-3 max-w-lg">
            {PERKS.map((perk, index) => (
              <motion.div
                key={perk.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.07 }}
                className="glass rounded-2xl p-4 flex gap-3"
              >
                <span className="text-2xl">{perk.emoji}</span>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white text-sm">{perk.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">{perk.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Auth card */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md mx-auto"
        >
          <div className="glass rounded-3xl shadow-[0_30px_80px_-30px_rgba(79,70,229,0.4)] dark:shadow-black/50 p-7 sm:p-9">
            {step === 'identifier' ? (
              <form onSubmit={handleRequest} className="space-y-5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-primary-500/30 mb-1">
                  <KeyRound className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-white">Welcome to MockAI 👋</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                    We&apos;ll send a 6-digit code. No password needed.
                  </p>
                </div>

                <div>
                  <label htmlFor="identifier" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">
                    Email or mobile number
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                      {isEmail ? <Mail className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}
                    </span>
                    <input
                      id="identifier"
                      autoFocus
                      value={identifier}
                      onChange={event => { setIdentifier(event.target.value); setError('') }}
                      placeholder="you@example.com or +91 98765 43210"
                      autoComplete="username"
                      className={inputClass}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-2 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> Include your country code for mobile numbers.
                  </p>
                </div>

                <div>
                  <label htmlFor="name" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">
                    Name <span className="normal-case tracking-normal font-semibold">(optional)</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input
                      id="name"
                      value={name}
                      onChange={event => setName(event.target.value)}
                      placeholder="What should we call you?"
                      autoComplete="name"
                      maxLength={80}
                      className={inputClass}
                    />
                  </div>
                </div>

                {error && <ErrorBanner message={error} />}

                <button type="submit" disabled={busy} className="btn-primary w-full py-4 flex items-center justify-center gap-2 text-base">
                  {busy ? <><Loader2 className="w-5 h-5 animate-spin" /> Sending code…</> : <>Send me a code <ArrowRight className="w-5 h-5" /></>}
                </button>

                <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
                  Sign in is required to upload resumes, take tests, and view results.
                </p>
              </form>
            ) : (
              <form onSubmit={handleVerify} className="space-y-5">
                <button type="button" onClick={resetIdentifier} className="flex items-center gap-1.5 text-xs font-bold text-slate-400 dark:text-slate-500 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                  <ArrowLeft className="w-4 h-4" /> Change {meta?.channel === 'sms' ? 'number' : 'email'}
                </button>

                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/30">
                  <CheckCircle className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-white">Check your {meta?.channel === 'sms' ? 'messages' : 'inbox'} 📬</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                    We sent a 6-digit code to <strong className="text-slate-700 dark:text-slate-200">{meta?.masked || identifier}</strong>.
                  </p>
                </div>

                <div>
                  <label htmlFor="otp" className="block text-xs font-black uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">
                    Verification code
                  </label>
                  <input
                    id="otp"
                    autoFocus
                    value={otp}
                    onChange={event => {
                      setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))
                      setError('')
                    }}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    maxLength={6}
                    className="w-full py-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/80 text-center text-3xl font-black tracking-[0.55em] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                  />
                </div>

                {meta?.dev && (
                  <div className="rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 p-3.5 flex gap-2.5">
                    <Code2 className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed font-medium">
                      <strong>Development mode:</strong> the code is printed in the server console. No real email/SMS was sent.
                    </p>
                  </div>
                )}

                {error && <ErrorBanner message={error} />}

                <button type="submit" disabled={busy || otp.length < 6} className="btn-primary w-full py-4 flex items-center justify-center gap-2 text-base">
                  {busy ? <><Loader2 className="w-5 h-5 animate-spin" /> Verifying…</> : <>Verify &amp; log in <ArrowRight className="w-5 h-5" /></>}
                </button>

                <div className="text-center text-xs text-slate-400 dark:text-slate-500">
                  {resendIn > 0 ? (
                    <span>Resend code in <strong className="text-slate-600 dark:text-slate-300">{resendIn}s</strong></span>
                  ) : (
                    <button type="button" onClick={handleRequest} disabled={busy} className="font-bold text-primary-600 dark:text-primary-400 hover:underline">
                      Didn&apos;t get it? Resend code
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>

          <p className="text-center text-[11px] text-slate-400 dark:text-slate-600 mt-5 leading-relaxed">
            Your code expires in {Math.round((meta?.expiresIn || 300) / 60)} minutes. Guest interviews still work without an account.
          </p>
        </motion.div>
      </div>
    </div>
  )
}

function ErrorBanner({ message }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-2.5 rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/50 p-3.5"
    >
      <span className="text-base leading-none mt-0.5">⚠️</span>
      <p className="text-xs font-semibold text-red-600 dark:text-red-400 leading-relaxed">{message}</p>
    </motion.div>
  )
}
