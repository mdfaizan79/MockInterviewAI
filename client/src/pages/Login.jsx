import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, Brain, CheckCircle, KeyRound, Loader2, Mail, ShieldCheck, Smartphone, Sparkles, User } from 'lucide-react'
import ThemeToggle from '../components/ThemeToggle'
import Button from '../components/Button'
import { useAuth } from '../context/AuthContext'
import { messageFrom } from '../services/api'

const PERKS = [
  { emoji: '📊', title: 'Saved history', desc: 'Every interview, score and plan in one place.' },
  { emoji: '🏅', title: 'Sticker badges', desc: 'Earn badges as your scores climb.' },
  { emoji: '📈', title: 'Progress tracking', desc: 'See trends and focus on weak areas.' },
  { emoji: '🔒', title: 'Private reports', desc: 'Sessions and results visible only to you.' },
]

const inputClass = 'w-full pl-12 pr-4 py-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-white/[0.04] text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-medium'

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
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', ''])
  const [meta, setMeta] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [resendIn, setResendIn] = useState(0)
  const otpRefs = useRef([])

  const otp = otpDigits.join('')

  useEffect(() => { if (user) navigate(from, { replace: true }) }, [user, from, navigate])
  useEffect(() => {
    if (resendIn <= 0) return
    const timer = setInterval(() => setResendIn(v => Math.max(0, v - 1)), 1000)
    return () => clearInterval(timer)
  }, [resendIn])

  const handleRequest = async (event) => {
    event?.preventDefault()
    if (!identifier.trim()) { setError('Enter your email or mobile number first.'); return }
    setBusy(true); setError('')
    try {
      const data = await requestOtp(identifier.trim(), name.trim())
      setMeta(data)
      setOtpDigits(['', '', '', '', '', ''])
      setStep('otp')
      setResendIn(Number(data.resendAfter) || 30)
      setTimeout(() => otpRefs.current[0]?.focus(), 100)
    } catch (requestError) {
      const retryAfter = requestError?.response?.data?.retryAfter
      if (retryAfter) setResendIn(Number(retryAfter) || 0)
      setError(messageFrom(requestError, 'Could not send the code. Please try again.'))
    } finally { setBusy(false) }
  }

  const handleVerify = async (event) => {
    event?.preventDefault()
    if (!/^\d{6}$/.test(otp)) { setError('Enter the 6-digit code from your message.'); return }
    setBusy(true); setError('')
    try {
      await verifyOtp(identifier.trim(), otp, name.trim())
      navigate(from, { replace: true })
    } catch (verifyError) {
      setError(messageFrom(verifyError, 'That code did not work. Please try again.'))
    } finally { setBusy(false) }
  }

  const setDigit = (index, value) => {
    const digit = value.replace(/\D/g, '').slice(-1)
    const next = [...otpDigits]
    next[index] = digit
    setOtpDigits(next)
    setError('')
    if (digit && index < 5) otpRefs.current[index + 1]?.focus()
  }

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) otpRefs.current[index - 1]?.focus()
    if (e.key === 'ArrowLeft' && index > 0) otpRefs.current[index - 1]?.focus()
    if (e.key === 'ArrowRight' && index < 5) otpRefs.current[index + 1]?.focus()
  }

  const handleOtpPaste = (e) => {
    const text = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6)
    if (!text) return
    e.preventDefault()
    const next = ['','','','','','']
    text.split('').forEach((ch, i) => { next[i] = ch })
    setOtpDigits(next)
    setError('')
    otpRefs.current[Math.min(text.length, 6) - 1]?.focus()
  }

  const resetIdentifier = () => { setStep('identifier'); setOtpDigits(['','','','','','']); setError(''); setMeta(null) }
  const isEmail = identifier.includes('@')

  return (
    <div className="min-h-screen bg-[#f7f7fb] dark:bg-[#0a0d1a] transition-colors overflow-hidden">
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-indigo-400/15 dark:bg-indigo-900/20 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-80 h-80 rounded-full bg-violet-400/15 dark:bg-violet-900/20 blur-3xl" />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 py-6 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Brain className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-slate-900 dark:text-white text-lg">MockAI</span>
        </Link>
        <ThemeToggle />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 pb-16 grid lg:grid-cols-2 gap-10 items-center min-h-[calc(100vh-5rem)]">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="hidden lg:block">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/70 dark:bg-white/5 border border-indigo-200/60 dark:border-indigo-400/20 text-indigo-700 dark:text-indigo-300 text-sm font-semibold mb-7">
            <Sparkles className="w-4 h-4" /> Your interview journey, remembered
          </div>
          <h1 className="font-display text-5xl font-bold text-slate-950 dark:text-white leading-[1.08] mb-5">
            Track every score.
            <br />
            <span className="bg-gradient-to-r from-indigo-600 to-violet-500 dark:from-indigo-300 dark:to-violet-300 bg-clip-text text-transparent">Build every skill.</span>
          </h1>
          <p className="text-lg text-slate-600 dark:text-slate-400 max-w-md mb-9 leading-relaxed">Log in with just an email or mobile number — no password to remember.</p>
          <div className="grid sm:grid-cols-2 gap-3 max-w-lg">
            {PERKS.map((perk, index) => (
              <motion.div key={perk.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + index * 0.07 }}
                className="rounded-2xl border border-slate-200/70 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] p-4 flex gap-3">
                <span className="text-2xl">{perk.emoji}</span>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white text-sm">{perk.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">{perk.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md mx-auto">
          <div className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] backdrop-blur-xl shadow-[0_30px_80px_-30px_rgba(79,70,229,0.35)] dark:shadow-black/40 p-7 sm:p-9">
            {step === 'identifier' ? (
              <form onSubmit={handleRequest} className="space-y-5">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 mb-1">
                  <KeyRound className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Welcome to MockAI</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">We&apos;ll send a 6-digit code. No password needed.</p>
                </div>
                <div>
                  <label htmlFor="identifier" className="block text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Email or mobile number</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">{isEmail ? <Mail className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}</span>
                    <input id="identifier" autoFocus value={identifier} onChange={e => { setIdentifier(e.target.value); setError('') }} placeholder="you@example.com or +91 98765 43210" autoComplete="username" className={inputClass} />
                  </div>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-2 flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5" /> Include your country code for mobile numbers.</p>
                </div>
                <div>
                  <label htmlFor="name" className="block text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">Name <span className="normal-case tracking-normal font-medium">(optional)</span></label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="What should we call you?" autoComplete="name" maxLength={80} className={inputClass} />
                  </div>
                </div>
                {error && <ErrorBanner message={error} />}
                <Button type="submit" loading={busy} className="w-full" size="lg">
                  {!busy && <>Send me a code <ArrowRight className="w-5 h-5" /></>}
                  {busy && 'Sending code…'}
                </Button>
                <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">Sign in is required to upload resumes, take tests, and view results.</p>
              </form>
            ) : (
              <form onSubmit={handleVerify} className="space-y-5">
                <button type="button" onClick={resetIdentifier} className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  <ArrowLeft className="w-4 h-4" /> Change {meta?.channel === 'sms' ? 'number' : 'email'}
                </button>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25">
                  <CheckCircle className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">Check your {meta?.channel === 'sms' ? 'messages' : 'inbox'}</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">We sent a 6-digit code to <strong className="text-slate-700 dark:text-slate-200">{meta?.masked || identifier}</strong>.</p>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">Verification code</label>
                  <div className="flex gap-2 sm:gap-3 justify-between" onPaste={handleOtpPaste}>
                    {otpDigits.map((digit, i) => (
                      <input
                        key={i}
                        ref={el => { otpRefs.current[i] = el }}
                        value={digit}
                        onChange={e => setDigit(i, e.target.value)}
                        onKeyDown={e => handleOtpKeyDown(i, e)}
                        inputMode="numeric"
                        autoComplete={i === 0 ? 'one-time-code' : 'off'}
                        maxLength={1}
                        aria-label={`Digit ${i + 1}`}
                        className="w-full aspect-[0.85] max-w-[56px] rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-white/[0.04] text-center text-2xl font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                      />
                    ))}
                  </div>
                </div>

                {error && <ErrorBanner message={error} />}

                <Button type="submit" loading={busy} className="w-full" size="lg">
                  {!busy && <>Verify & continue <ArrowRight className="w-5 h-5" /></>}
                  {busy && 'Verifying…'}
                </Button>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-400 dark:text-slate-500">Didn&apos;t get it?</span>
                  <button type="button" onClick={handleRequest} disabled={busy || resendIn > 0} className="font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors">
                    {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function ErrorBanner({ message }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">
      <span className="mt-0.5">⚠️</span>
      <span>{message}</span>
    </div>
  )
}
