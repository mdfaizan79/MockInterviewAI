import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle, ArrowLeft, ArrowRight, Check, KeyRound, Mail, ShieldCheck,
  Smartphone, User,
} from 'lucide-react'
import Modal from '../ui/Modal'
import Button from '../ui/Button'
import { Input } from '../ui/Input'
import Select from '../ui/Select'
import OTPInput from '../ui/OTPInput'
import SegmentedControl from '../ui/SegmentedControl'
import { ProgressRing } from '../ui/Progress'
import DevOtpNotice from './DevOtpNotice'
import { useToast } from '../ui/Toast'
import { useAuth } from '../../context/AuthContext'
import { messageFrom } from '../../services/api'
import { COUNTRY_CODES } from '../../lib/constants'
import { formatClock } from '../../lib/formatters'
import { sanitizeReturnTo } from '../../lib/features'

const isEmailValue = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

/**
 * Reusable OTP login modal used by every guest-guide Start button, header Log
 * in action and "Get started free". The destination is sanitised again here so
 * a crafted `returnTo` can never become an open redirect.
 */
export default function LoginModal({
  open,
  onClose,
  returnTo = '/dashboard',
  featureName = '',
  onLoggedIn,
}) {
  const { requestOtp, verifyOtp } = useAuth()
  const toast = useToast()
  const reduce = useReducedMotion()
  const safeReturnTo = sanitizeReturnTo(returnTo)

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
    if (!open) return
    setStep('identifier')
    setChannel('email')
    setCountry('+91')
    setIdentifier('')
    setName('')
    setOtp('')
    setMeta(null)
    setBusy(false)
    setError('')
    setOtpError(false)
    setResendIn(0)
    setExpiresIn(0)
    setAttemptsLeft(5)
    setVerified(false)
  }, [open])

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
    if (!identifier.trim()) {
      setError(channel === 'email' ? 'Enter your email address.' : 'Enter your mobile number.')
      return
    }
    if (channel === 'email' && !isEmailValue(identifier.trim())) {
      setError('Enter a valid email address.')
      return
    }
    if (channel === 'mobile' && composed.replace(/\D/g, '').length < 8) {
      setError('Enter a valid mobile number with country code.')
      return
    }
    setBusy(true)
    setError('')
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
    } finally {
      setBusy(false)
    }
  }

  const handleVerify = async (code = otp) => {
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code from your message.')
      setOtpError(true)
      return
    }
    setBusy(true)
    setError('')
    try {
      await verifyOtp(composed, code, name.trim())
      setVerified(true)
      toast.success('You are signed in.')
      // Navigate immediately so an auth-state route switch cannot unmount this
      // modal before the clicked feature's returnTo destination is applied.
      onLoggedIn?.(safeReturnTo)
      onClose?.()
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
    } finally {
      setBusy(false)
    }
  }

  const resetIdentifier = () => {
    setStep('identifier')
    setOtp('')
    setError('')
    setMeta(null)
    setOtpError(false)
  }

  const expiryProgress = meta
    ? Math.max(0, Math.min(100, (expiresIn / (Number(meta.expiresIn) || 300)) * 100))
    : 0
  const title = featureName ? `Log in to start ${featureName}` : 'Log in to MockAI'

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description="We will send a 6-digit code. No password needed."
      size="md"
      closeOnBackdrop={!busy}
    >
      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-16 -top-20 h-44 w-44 rounded-full bg-violet-500/15 blur-3xl" aria-hidden />
        <div className="relative">
          <AnimatePresence mode="wait">
            {step === 'identifier' ? (
              <motion.form
                key="identifier"
                onSubmit={handleRequest}
                initial={reduce ? false : { opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, x: 12 }}
                className="space-y-4"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-400/30 bg-[linear-gradient(135deg,rgba(124,92,255,.4),rgba(34,211,238,.2))] text-white shadow-[0_0_30px_-6px_rgba(124,92,255,.8)]">
                  <KeyRound className="h-5 w-5" aria-hidden />
                </div>

                <SegmentedControl
                  label="Verification method"
                  value={channel}
                  onChange={value => { setChannel(value); setIdentifier(''); setError('') }}
                  size="sm"
                  options={[
                    { id: 'email', label: 'Email', icon: Mail },
                    { id: 'mobile', label: 'Mobile', icon: Smartphone },
                  ]}
                />

                {channel === 'email' ? (
                  <Input
                    label="Email address"
                    id="login-modal-identifier"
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
                    <label htmlFor="login-modal-mobile" className="mb-1.5 block text-sm font-semibold text-ink">Mobile number</label>
                    <div className="flex min-w-0 flex-col gap-2 xs:flex-row">
                      <Select
                        aria-label="Country code"
                        value={country}
                        onChange={event => setCountry(event.target.value)}
                        className="w-full xs:w-[9.5rem] xs:shrink-0"
                        options={COUNTRY_CODES.map(item => ({ value: item.code, label: `${item.country} ${item.code}` }))}
                      />
                      <input
                        id="login-modal-mobile"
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
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-muted">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Country code is included automatically.
                    </p>
                  </div>
                )}

                <Input
                  label={<>Name <span className="font-normal text-ink-muted">(optional)</span></>}
                  id="login-modal-name"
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
                <p className="text-center text-[11px] leading-relaxed text-ink-muted">
                  Sign-in is required to upload resumes, take interviews and view saved results. Reading the guide does not require an account.
                </p>
              </motion.form>
            ) : (
              <motion.div
                key="otp"
                initial={reduce ? false : { opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduce ? undefined : { opacity: 0, x: -12 }}
                className="space-y-4"
              >
                <button
                  type="button"
                  onClick={resetIdentifier}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-1 text-xs font-semibold text-ink-muted transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden /> Change {meta?.channel === 'sms' ? 'number' : 'email'}
                </button>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition-colors ${verified ? 'border-lime-400/40 bg-lime-400/15 text-lime-300' : 'border-cyan-400/30 bg-cyan-400/10 text-cyan-300'}`}>
                    {verified ? <Check className="h-5 w-5" aria-hidden /> : <KeyRound className="h-5 w-5" aria-hidden />}
                  </div>
                  {meta && (
                    <div className="flex items-center gap-2.5">
                      <ProgressRing
                        value={expiryProgress}
                        size={42}
                        strokeWidth={4}
                        label={<span className="font-mono text-[10px] font-semibold text-ink">{formatClock(expiresIn)}</span>}
                        color={expiresIn < 60 ? '#fb7185' : '#22d3ee'}
                      />
                      <div className="text-right">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">Code expires</p>
                        <p className="text-[11px] text-ink-muted">{attemptsLeft} attempts left</p>
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="font-display text-xl font-bold tracking-tight text-ink">
                    Check your {meta?.channel === 'sms' ? 'messages' : 'inbox'}
                  </h3>
                  <p className="mt-1.5 text-sm text-ink-muted">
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

                <Button
                  onClick={() => handleVerify()}
                  loading={busy}
                  size="lg"
                  success={verified}
                  className="w-full"
                  rightIcon={!busy && !verified ? <ArrowRight className="h-4 w-4" /> : null}
                >
                  {verified ? 'Verified' : busy ? 'Verifying…' : 'Verify & continue'}
                </Button>

                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-ink-muted">Didn&apos;t get it?</span>
                  <button
                    type="button"
                    onClick={handleRequest}
                    disabled={busy || resendIn > 0 || verified}
                    className="inline-flex min-h-11 items-center rounded-xl px-2 font-semibold text-violet-300 transition hover:text-violet-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] disabled:cursor-not-allowed disabled:text-ink-muted"
                  >
                    {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Modal>
  )
}
