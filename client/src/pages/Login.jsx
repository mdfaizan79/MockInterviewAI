import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowLeft, ArrowRight, Check, KeyRound, Mail, ShieldCheck,
  Smartphone, Sparkles, User, AlertCircle,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import AuthAside from '../components/auth/AuthAside'
import DevOtpNotice from '../components/auth/DevOtpNotice'
import Button from '../components/ui/Button'
import IconButton from '../components/ui/IconButton'
import { Input } from '../components/ui/Input'
import Select from '../components/ui/Select'
import OTPInput from '../components/ui/OTPInput'
import SegmentedControl from '../components/ui/SegmentedControl'
import { ProgressRing } from '../components/ui/Progress'
import { useToast } from '../components/ui/Toast'
import { useAuth } from '../context/AuthContext'
import { messageFrom } from '../services/api'
import { COUNTRY_CODES } from '../lib/constants'
import { formatClock } from '../lib/formatters'
import { DEFAULT_RETURN_TO, sanitizeReturnTo } from '../lib/features'

const isEmailValue = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

export default function Login() {
  const { user, requestOtp, verifyOtp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const toast = useToast()
  const reduce = useReducedMotion()

  const params = new URLSearchParams(location.search)
  const nextParam = params.get('next')
  const from = sanitizeReturnTo(location.state?.from || nextParam, DEFAULT_RETURN_TO)

  const [step, setStep] = useState('identifier')
  const [channel, setChannel] = useState('email')
  const [country, setCountry] = useState('+91')
  const [identifier, setIdentifier] = useState('')
  const [name, setName] = useState('')
  const [otp, setOtp] = useState('')
  const [meta, setMeta] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [otpError, setOtpError] = useState(false)
  const [resendIn, setResendIn] = useState(0)
  const [expiresIn, setExpiresIn] = useState(0)
  const [attemptsLeft, setAttemptsLeft] = useState(5)
  const [verified, setVerified] = useState(false)

  useEffect(() => {
    if (user && !verified) navigate(from, { replace: true })
  }, [user, from, navigate, verified])

  useEffect(() => {
    if (resendIn <= 0) return undefined
    const timer = window.setInterval(() => setResendIn(value => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [resendIn])

  useEffect(() => {
    if (step !== 'otp' || expiresIn <= 0) return undefined
    const timer = window.setInterval(() => setExpiresIn(value => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [step, expiresIn])

  const composed = useMemo(() => {
    const raw = identifier.trim()
    if (channel === 'email') return raw
    const compact = raw.replace(/[^\d+]/g, '')
    if (compact.startsWith('+')) return compact
    return `${country}${compact.replace(/^0+/, '')}`
  }, [identifier, channel, country])

  const handleIdentifierChange = (value) => {
    setIdentifier(value)
    setError('')
    if (value.includes('@')) setChannel('email')
    else if (/^\+?\d{7,}$/.test(value.replace(/\s/g, ''))) setChannel('mobile')
  }

  const handleRequest = async (event) => {
    event?.preventDefault()
    if (!identifier.trim()) { setError(channel === 'email' ? 'Enter your email address.' : 'Enter your mobile number.'); return }
    if (channel === 'email' && !isEmailValue(identifier.trim())) { setError('Enter a valid email address.'); return }
    if (channel === 'mobile' && composed.replace(/\D/g, '').length < 8) { setError('Enter a valid mobile number with country code.'); return }
    setBusy(true); setError('')
    try {
      const data = await requestOtp(composed, name.trim())
      setMeta(data)
      setOtp('')
      setOtpError(false)
      setStep('otp')
      setResendIn(Number(data.resendAfter) || 30)
      setExpiresIn(Number(data.expiresIn) || 300)
      setAttemptsLeft(5)
      toast.success('Verification code sent.', { duration: 2600 })
    } catch (requestError) {
      const retryAfter = requestError?.response?.data?.retryAfter
      if (retryAfter) setResendIn(Number(retryAfter) || 0)
      setError(messageFrom(requestError, 'Could not send the code. Please try again.'))
    } finally { setBusy(false) }
  }

  const handleVerify = async (code = otp) => {
    if (!/^\d{6}$/.test(code)) { setError('Enter the 6-digit code from your message.'); setOtpError(true); return }
    setBusy(true); setError('')
    try {
      await verifyOtp(composed, code, name.trim())
      setVerified(true)
      toast.success('You are signed in.')
      navigate(from, { replace: true })
    } catch (verifyError) {
      const message = messageFrom(verifyError, 'That code did not work. Please try again.')
      const match = message.match(/(\d+)\s+attempt/i)
      if (match) setAttemptsLeft(Number(match[1]))
      if (/expired/i.test(message)) setExpiresIn(0)
      if (/resend/i.test(message) && /expired|attempt/i.test(message)) setResendIn(0)
      setError(message)
      setOtpError(true)
      setOtp('')
      window.setTimeout(() => setOtpError(false), 500)
    } finally { setBusy(false) }
  }

  const resetIdentifier = () => {
    setStep('identifier')
    setOtp('')
    setError('')
    setMeta(null)
    setOtpError(false)
  }

  const useEmail = channel === 'email'
  const expiryProgress = meta ? Math.max(0, Math.min(100, (expiresIn / (Number(meta.expiresIn) || 300)) * 100)) : 0

  return (
    <div className="min-h-dvh">
      <AppHeader minimal />
      <main className="page-shell grid min-h-[calc(100dvh-6rem)] items-center gap-10 py-10 lg:grid-cols-[1.05fr_.95fr]">
        <AuthAside />
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto w-full max-w-md"
        >
          <div className="glass-strong relative overflow-hidden rounded-2xl p-4 xs:p-5 sm:rounded-3xl sm:p-8">
            <div className="pointer-events-none absolute -right-20 -top-24 h-52 w-52 rounded-full bg-violet-500/20 blur-3xl" />
            <AnimatePresence mode="wait">
              {step === 'identifier' ? (
                <motion.form
                  key="identifier"
                  onSubmit={handleRequest}
                  initial={reduce ? false : { opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: 14 }}
                  className="relative space-y-5"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(124,92,255,.4),rgba(34,211,238,.2))] text-white shadow-[0_0_30px_-6px_rgba(124,92,255,.8)]">
                    <KeyRound className="h-6 w-6" aria-hidden />
                  </div>
                  <div>
                    <h1 className="break-words-safe font-display text-xl xs:text-2xl font-bold tracking-tight">Welcome to MockAI</h1>
                    <p className="mt-1.5 text-sm text-ink-muted">We will send a 6-digit code. No password needed.</p>
                  </div>

                  <SegmentedControl
                    label="Verification method"
                    value={channel}
                    onChange={value => { setChannel(value); setIdentifier(''); setError('') }}
                    options={[
                      { id: 'email', label: 'Email', icon: Mail },
                      { id: 'mobile', label: 'Mobile', icon: Smartphone },
                    ]}
                  />

                  {useEmail ? (
                    <Input
                      label="Email address"
                      id="identifier"
                      type="email"
                      autoFocus
                      value={identifier}
                      onChange={event => handleIdentifierChange(event.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      inputMode="email"
                      enterKeyHint="send"
                      autoCapitalize="none"
                      spellCheck={false}
                      leftIcon={Mail}
                      required
                    />
                  ) : (
                    <div>
                      <label htmlFor="mobile" className="mb-1.5 block text-sm font-semibold text-ink">Mobile number</label>
                      <div className="flex min-w-0 flex-col gap-2 xs:flex-row">
                        <Select
                          aria-label="Country code"
                          value={country}
                          onChange={event => setCountry(event.target.value)}
                          className="w-full xs:w-[9.5rem] xs:shrink-0"
                          options={COUNTRY_CODES.map(item => ({ value: item.code, label: `${item.country} ${item.code}` }))}
                        />
                        <input
                          id="mobile"
                          autoFocus
                          value={identifier}
                          onChange={event => handleIdentifierChange(event.target.value)}
                          placeholder="98765 43210"
                          type="tel"
                          inputMode="tel"
                          enterKeyHint="send"
                          autoComplete="tel-national"
                          className="input min-w-0 flex-1"
                        />
                      </div>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-muted"><ShieldCheck className="h-3.5 w-3.5" /> Country code is included automatically.</p>
                    </div>
                  )}

                  <Input
                    label={<>Name <span className="font-normal text-ink-muted">(optional)</span></>}
                    id="name"
                    value={name}
                    onChange={event => { setName(event.target.value); setError('') }}
                    placeholder="What should we call you?"
                    autoComplete="name"
                    enterKeyHint="send"
                    maxLength={80}
                    leftIcon={User}
                  />

                  {error && (
                    <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-400/[0.08] px-3 py-2.5 text-xs text-rose-200">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{error}</span>
                    </div>
                  )}

                  <Button type="submit" loading={busy} size="lg" className="w-full" rightIcon={!busy ? <ArrowRight className="h-4 w-4" /> : null}>
                    {busy ? 'Sending code…' : 'Send me a code'}
                  </Button>

                  <p className="text-center text-[11px] leading-relaxed text-ink-muted">Sign-in is required to upload resumes, take tests and view saved results. You can read the feature guide without an account.</p>
                </motion.form>
              ) : (
                <motion.div
                  key="otp"
                  initial={reduce ? false : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0, x: -14 }}
                  className="relative space-y-5"
                >
                  <button
                    type="button"
                    onClick={resetIdentifier}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-1 text-xs font-semibold text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden /> Change {meta?.channel === 'sms' ? 'number' : 'email'}
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border transition-colors ${verified ? 'border-lime-400/40 bg-lime-400/15 text-lime-300' : 'border-cyan-400/30 bg-cyan-400/10 text-cyan-300'}`}>
                      <AnimatePresence mode="wait">
                        {verified
                          ? <motion.span key="check" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><Check className="h-6 w-6" /></motion.span>
                          : <motion.span key="key" initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}><KeyRound className="h-6 w-6" /></motion.span>}
                      </AnimatePresence>
                    </div>
                    {meta && (
                      <div className="flex items-center gap-2.5">
                        <ProgressRing value={expiryProgress} size={44} strokeWidth={4} label={<span className="font-mono text-[10px] font-semibold text-ink">{formatClock(expiresIn)}</span>} color={expiresIn < 60 ? '#fb7185' : '#22d3ee'} />
                        <div className="text-right">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Code expires</p>
                          <p className="text-[11px] text-ink-muted">{attemptsLeft} attempts left</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <h1 className="break-words-safe font-display text-xl xs:text-2xl font-bold tracking-tight">
                      Check your {meta?.channel === 'sms' ? 'messages' : 'inbox'}
                    </h1>
                    <p className="mt-1.5 break-words-safe text-sm text-ink-muted">
                      We sent a 6-digit code to <strong className="font-semibold text-ink">{meta?.masked || composed}</strong>.
                    </p>
                  </div>

                  <OTPInput
                    value={otp}
                    onChange={value => { setOtp(value); setError('') }}
                    onComplete={code => handleVerify(code)}
                    disabled={busy || verified}
                    error={otpError}
                    label="Verification code"
                  />

                  <DevOtpNotice visible={Boolean(meta?.dev)} />

                  {error && (
                    <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-400/[0.08] px-3 py-2.5 text-xs text-rose-200">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{error}</span>
                    </div>
                  )}

                  <Button onClick={() => handleVerify()} loading={busy} size="lg" className="w-full" success={verified} rightIcon={!busy && !verified ? <ArrowRight className="h-4 w-4" /> : null}>
                    {verified ? 'Verified' : busy ? 'Verifying…' : 'Verify & continue'}
                  </Button>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-ink-muted">Didn&apos;t get it?</span>
                    <button
                      type="button"
                      onClick={handleRequest}
                      disabled={busy || resendIn > 0}
                      className="inline-flex min-h-11 items-center rounded-xl px-2 font-semibold text-violet-300 transition hover:text-violet-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] disabled:cursor-not-allowed disabled:text-ink-muted"
                    >
                      {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <p className="mt-5 text-center text-[11px] leading-relaxed text-ink-muted">
            By continuing you agree to the demo terms. Codes expire after 5 minutes. <Link to="/" className="inline-flex min-h-11 items-center rounded-xl px-2 underline underline-offset-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]">Back to home</Link>
          </p>
        </motion.div>
      </main>
    </div>
  )
}
