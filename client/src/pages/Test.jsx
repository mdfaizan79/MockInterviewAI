import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle, ArrowLeft, Check, ChevronLeft, ChevronRight, Clock, Flag, Grid3X3, LogOut,
  Send, ShieldCheck, Sparkles, Timer, WifiOff, Zap,
} from 'lucide-react'
import Logo from '../components/layout/Logo'
import ThemeToggle from '../components/ThemeToggle'
import Button from '../components/ui/Button'
import IconButton from '../components/ui/IconButton'
import Badge from '../components/ui/Badge'
import { ProgressBar } from '../components/ui/Progress'
import Drawer from '../components/ui/Drawer'
import { useToast } from '../components/ui/Toast'
import { EvaluatingScreen, Navigator, QuestionView, SubmitDialog } from '../components/test'
import { testAPI, messageFrom } from '../services/api'
import { clearAutoSave, readAutoSave, useAutoSave } from '../hooks/useAutoSave'
import { useHotkeys } from '../hooks/useHotkeys'
import { formatClock } from '../lib/formatters'
import { STORAGE_KEYS } from '../lib/constants'
import { cx } from '../components/ui/cx'
import { useCanRender3D } from '../components/visuals/useCanRender3D'
import { useMediaQuery } from '../hooks/useMediaQuery'

const TestAmbientScene = lazy(() => import('../components/three/TestAmbientScene'))

const optionKey = (option, index) =>
  option?.match?.(/^([A-D])\)/)?.[1] || String.fromCharCode(65 + index)

function FocusLoading() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 pt-safe pb-safe text-center">
      <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-400/10">
        <span className="absolute inset-0 animate-ping rounded-2xl border border-violet-400/20 motion-reduce:animate-none" />
        <Zap className="h-7 w-7 text-violet-200" aria-hidden />
      </div>
      <div>
        <p className="break-words-safe font-display text-lg font-semibold text-ink">Preparing your focus room</p>
        <p className="mt-1 break-words-safe text-xs text-ink-muted">Loading questions and restoring your progress…</p>
      </div>
      <div className="w-48 space-y-2">
        <div className="skeleton h-2.5 w-full" />
        <div className="skeleton h-2.5 w-2/3" />
      </div>
    </div>
  )
}

export default function Test() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const reduce = useReducedMotion()
  const toast = useToast()
  const { allowed: canRender3D } = useCanRender3D()
  const finePointer = useMediaQuery('(hover: hover) and (pointer: fine)')

  const storageKey = useMemo(() => STORAGE_KEYS.test(sessionId), [sessionId])

  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState(null)
  const [questions, setQuestions] = useState([])
  const [currentIdx, setCurrentIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [flagged, setFlagged] = useState(() => new Set())
  const [questionTimes, setQuestionTimes] = useState({})
  const [timed, setTimed] = useState(false)
  const [deadline, setDeadline] = useState(0)
  const [timeLeft, setTimeLeft] = useState(0)
  const [startedAt, setStartedAt] = useState(() => Date.now())
  const [showSubmit, setShowSubmit] = useState(false)
  const [navigatorOpen, setNavigatorOpen] = useState(false)
  const [phase, setPhase] = useState('active')
  const [submitError, setSubmitError] = useState('')
  const [evalError, setEvalError] = useState('')
  const [expired, setExpired] = useState(false)
  const [pendingBody, setPendingBody] = useState(null)
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))

  const qStartRef = useRef(Date.now())
  const submittedRef = useRef(false)
  const autoSubmittedRef = useRef(false)
  const mountedRef = useRef(true)
  const pollTimerRef = useRef(null)
  const pollStatusRef = useRef(null)
  const pollStartRef = useRef(0)
  const pollAttemptRef = useRef(0)
  const submitRef = useRef(null)
  const swipeRef = useRef({ x: 0, y: 0, active: false })

  const timeLimit = Number(session?.timeLimit) || 0

  const mounted = useCallback(() => mountedRef.current, [])

  useEffect(() => {
    mountedRef.current = true
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      mountedRef.current = false
      window.clearTimeout(pollTimerRef.current)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    testAPI.getSession(sessionId)
      .then((response) => {
        if (!active) return
        const loaded = response.data?.session
        if (!loaded) throw new Error('This interview could not be loaded.')
        const list = Array.isArray(loaded.questions) ? loaded.questions : []
        setSession(loaded)
        setQuestions(list)

        if (loaded.status === 'evaluated' || loaded.status === 'failed') {
          navigate(`/results/${sessionId}`, { replace: true })
          return
        }
        if (loaded.status === 'submitted') {
          setTimed(Number(loaded.timeLimit) > 0)
          setPhase('evaluating')
          return
        }

        const saved = readAutoSave(storageKey)
        const isTimed = Number(loaded.timeLimit) > 0
        const serverDeadline = isTimed && loaded.createdAt
          ? new Date(loaded.createdAt).getTime() + Number(loaded.timeLimit) * 1000
          : 0
        setTimed(isTimed)

        if (saved && typeof saved === 'object') {
          const validIds = new Set(list.map(question => Number(question.id)))
          const restoredAnswers = {}
          Object.entries(saved.answers || {}).forEach(([id, value]) => {
            const numeric = Number(id)
            if (validIds.has(numeric)) restoredAnswers[numeric] = value
          })
          setAnswers(restoredAnswers)
          setFlagged(new Set((saved.flagged || [])
            .map(Number)
            .filter(id => validIds.has(id))))
          setQuestionTimes(saved.questionTimes && typeof saved.questionTimes === 'object' ? saved.questionTimes : {})
          setCurrentIdx(Math.min(Math.max(0, Number(saved.currentIdx) || 0), Math.max(0, list.length - 1)))
          setStartedAt(Number(saved.startedAt) || Date.now())

          if (isTimed) {
            const target = Number(saved.deadline) || serverDeadline || Date.now() + Number(loaded.timeLimit) * 1000
            setDeadline(target)
            setTimeLeft(Math.max(0, Math.ceil((target - Date.now()) / 1000)))
          }

          if (saved.pendingSubmit) {
            setPendingBody(saved.pendingSubmit)
            setPhase('submitting')
            window.setTimeout(() => submitRef.current?.(saved.pendingSubmit, { restoring: true }), 0)
          } else {
            toast.info('Progress restored from this device.', { title: 'Welcome back' })
          }
        } else {
          setStartedAt(Date.now())
          if (isTimed) {
            const target = serverDeadline || Date.now() + Number(loaded.timeLimit) * 1000
            setDeadline(target)
            setTimeLeft(Math.max(0, Math.ceil((target - Date.now()) / 1000)))
          }
        }
      })
      .catch((error) => {
        if (!active) return
        const status = error?.response?.status
        if (status === 401) return
        if (status === 403) { navigate('/history', { replace: true }); return }
        if (status === 404) { setQuestions([]); return }
        setQuestions([])
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [sessionId, navigate, storageKey, toast])

  // Persist the answer sheet continuously. It is keyed by session so multiple
  // interviews never share state on the same device.
  const snapshot = useMemo(() => ({
    answers,
    flagged: [...flagged],
    questionTimes,
    currentIdx,
    deadline,
    startedAt,
    pendingSubmit: pendingBody || undefined,
    savedAt: Date.now(),
  }), [answers, flagged, questionTimes, currentIdx, deadline, startedAt, pendingBody])

  useAutoSave(storageKey, snapshot, {
    delay: 500,
    enabled: !loading && questions.length > 0 && phase === 'active',
  })

  useEffect(() => {
    if (!timed || !deadline || phase !== 'active' || !questions.length) return undefined
    const tick = () => setTimeLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)))
    tick()
    const id = window.setInterval(tick, 500)
    return () => window.clearInterval(id)
  }, [timed, deadline, phase, questions.length])

  const goTo = useCallback((index) => {
    if (index < 0 || index >= questions.length) return
    const current = questions[currentIdx]
    if (current) {
      const elapsed = Math.max(0, Math.round((Date.now() - qStartRef.current) / 1000))
      if (elapsed > 0) {
        setQuestionTimes(previous => ({
          ...previous,
          [current.id]: Math.min(3600, (previous[current.id] || 0) + elapsed),
        }))
      }
    }
    qStartRef.current = Date.now()
    setCurrentIdx(index)
  }, [questions, currentIdx])

  const handleAnswer = (value) => {
    const question = questions[currentIdx]
    if (!question) return
    setAnswers(previous => ({ ...previous, [question.id]: value }))
  }

  const toggleFlag = () => {
    const question = questions[currentIdx]
    if (!question) return
    setFlagged(previous => {
      const next = new Set(previous)
      if (next.has(question.id)) next.delete(question.id)
      else next.add(question.id)
      return next
    })
  }

  const buildPayload = () => {
    const current = questions[currentIdx]
    const times = { ...questionTimes }
    if (current) {
      const elapsed = Math.min(3600, Math.round((Date.now() - qStartRef.current) / 1000))
      times[current.id] = (times[current.id] || 0) + Math.max(0, elapsed)
    }
    return {
      answers: questions.map(question => ({
        questionId: question.id,
        answer: answers[question.id] || '',
        timeTaken: times[question.id] || 0,
        flagged: flagged.has(question.id),
      })),
      totalTimeTaken: Math.max(0, Math.round((Date.now() - startedAt) / 1000)),
    }
  }

  const attemptSubmit = async (payloadOverride, { restoring = false } = {}) => {
    if (submittedRef.current && !restoring) return
    if (!restoring) {
      if (!questions.length) return
      setShowSubmit(false)
    }
    submittedRef.current = true
    setSubmitError('')
    setEvalError('')
    setPhase('submitting')
    const payload = payloadOverride || buildPayload()
    setPendingBody(payload)

    try {
      await testAPI.submit(sessionId, payload)
      if (!mounted()) return
      setPendingBody(null)
      clearAutoSave(storageKey)
      pollStartRef.current = Date.now()
      pollAttemptRef.current = 0
      setPhase('evaluating')
      setShowSubmit(false)
    } catch (error) {
      submittedRef.current = false
      if (!mounted()) return
      setPhase('active')
      const status = error?.response?.status
      const message = String(error?.response?.data?.message || '')
      if (status === 400 && /time is up/i.test(message)) {
        setExpired(true)
        setSubmitError('The server clock passed this session’s deadline. Start a fresh interview to continue practising.')
        setShowSubmit(true)
      } else if (!error?.response || !online) {
        setSubmitError('You appear to be offline. Your answers are saved on this device and will retry as soon as you reconnect.')
        setShowSubmit(true)
      } else {
        setSubmitError(messageFrom(error, 'Could not submit your interview. Please try again.'))
        setShowSubmit(true)
      }
    }
  }
  submitRef.current = attemptSubmit

  const schedulePoll = useCallback((delay) => {
    window.clearTimeout(pollTimerRef.current)
    pollTimerRef.current = window.setTimeout(() => pollStatusRef.current?.(), delay)
  }, [])

  const pollStatus = async () => {
    if (!mounted()) return
    try {
      const response = await testAPI.getStatus(sessionId)
      if (!mounted()) return
      const status = response.data?.status
      pollAttemptRef.current = 0
      if (status === 'evaluated' || status === 'failed') {
        clearAutoSave(storageKey)
        navigate(`/results/${sessionId}`, { replace: true })
        return
      }
      schedulePoll(1800)
    } catch (error) {
      if (!mounted()) return
      const status = error?.response?.status
      if (status === 401 || status === 403 || status === 404) {
        navigate(`/results/${sessionId}`, { replace: true })
        return
      }
      pollAttemptRef.current += 1
      const waited = Date.now() - pollStartRef.current
      if (waited > 6 * 60 * 1000) {
        setEvalError('Evaluation is taking longer than expected. Your answers are safe — refresh this page to check again.')
        return
      }
      const delay = Math.min(15000, 1800 * 2 ** Math.min(4, pollAttemptRef.current - 1))
      schedulePoll(delay)
    }
  }
  pollStatusRef.current = pollStatus

  useEffect(() => {
    if (phase !== 'evaluating' || evalError) return undefined
    pollStartRef.current = pollStartRef.current || Date.now()
    schedulePoll(1200)
    return () => window.clearTimeout(pollTimerRef.current)
  }, [phase, evalError, schedulePoll])

  useEffect(() => {
    const retry = () => {
      if (pendingBody && !submittedRef.current) {
        attemptSubmit(pendingBody, { restoring: true })
      } else if (phase === 'evaluating') {
        setEvalError('')
        pollAttemptRef.current = 0
        schedulePoll(400)
      }
    }
    window.addEventListener('online', retry)
    return () => window.removeEventListener('online', retry)
  }, [pendingBody, phase, schedulePoll]) // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-submit exactly once when the clock reaches zero.
  useEffect(() => {
    if (!timed || !deadline || !questions.length || loading || phase !== 'active') return
    if (timeLeft > 0 || autoSubmittedRef.current) return
    autoSubmittedRef.current = true
    setExpired(true)
    submitRef.current?.()
  }, [timed, deadline, questions.length, loading, phase, timeLeft])

  useEffect(() => {
    if (loading || phase !== 'active' || !questions.length) return undefined
    const handler = (event) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [loading, phase, questions.length])

  const shortcutsEnabled = phase === 'active' && !showSubmit && !navigatorOpen && questions.length > 0 && finePointer

  useHotkeys(['j', 'arrowright'], () => { goTo(currentIdx + 1); return true }, { enabled: shortcutsEnabled })
  useHotkeys(['k', 'arrowleft'], () => { goTo(currentIdx - 1); return true }, { enabled: shortcutsEnabled })
  useHotkeys('f', () => { toggleFlag(); return true }, { enabled: shortcutsEnabled })
  useHotkeys(['mod+enter'], () => {
    setSubmitError('')
    setShowSubmit(true)
    return true
  }, { enabled: shortcutsEnabled })
  useHotkeys(['1', '2', '3', '4'], (event) => {
    const question = questions[currentIdx]
    if (!question?.options?.length) return false
    const index = Number(event.key) - 1
    const option = question.options[index]
    if (!option) return false
    handleAnswer(question.type === 'true_false' ? option : optionKey(option, index))
    return true
  }, { enabled: shortcutsEnabled })

  if (loading) return <FocusLoading />

  if (!questions.length) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-4 pt-safe pb-safe text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-400/10 text-rose-300">
          <AlertCircle className="h-7 w-7" aria-hidden />
        </div>
        <div className="min-w-0">
          <h1 className="break-words-safe font-display text-xl font-semibold text-ink xs:text-2xl">This session is unavailable</h1>
          <p className="mx-auto mt-1 max-w-sm break-words-safe text-sm text-ink-muted">
            It may have expired, already been submitted, or belong to another account. Start a fresh round to keep practising.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <Button onClick={() => navigate('/upload')}>Create new interview</Button>
          <Button variant="ghost" onClick={() => navigate('/history')}>Back to history</Button>
        </div>
      </div>
    )
  }

  if (phase !== 'active') {
    return (
      <EvaluatingScreen
        phase={phase}
        error={evalError || (!online && phase === 'submitting' ? 'You are offline. Your answers are saved and will be sent when the connection returns.' : '')}
        offline={!online}
        onRetry={() => {
          if (evalError) {
            setEvalError('')
            pollAttemptRef.current = 0
            schedulePoll(400)
          } else if (pendingBody) {
            attemptSubmit(pendingBody, { restoring: true })
          }
        }}
        onExit={() => navigate('/history')}
      />
    )
  }

  const question = questions[currentIdx]
  const answeredCount = questions.filter(item => Boolean(answers[item.id])).length
  const positionPercent = ((currentIdx + 1) / questions.length) * 100
  const urgency = timed && timeLimit > 0 ? Math.max(0, Math.min(1, 1 - timeLeft / timeLimit)) : 0.15
  const timerTone = !timed
    ? 'text-ink-muted'
    : timeLeft <= 30
      ? 'border-rose-400/40 bg-rose-400/12 text-rose-200'
      : timeLeft <= 120
        ? 'border-amber-400/35 bg-amber-400/10 text-amber-200'
        : 'border-cyan-400/25 bg-cyan-400/[0.07] text-cyan-200'

  const onSwipeStart = (event) => {
    if (event.touches.length !== 1) { swipeRef.current.active = false; return }
    const target = event.target
    if (target?.closest?.('pre, code, input, textarea, select, [data-no-swipe], [role="tablist"]')) {
      swipeRef.current.active = false
      return
    }
    swipeRef.current = { x: event.touches[0].clientX, y: event.touches[0].clientY, active: true }
  }
  const onSwipeEnd = (event) => {
    if (!swipeRef.current.active) return
    swipeRef.current.active = false
    const touch = event.changedTouches?.[0]
    if (!touch) return
    const dx = touch.clientX - swipeRef.current.x
    const dy = touch.clientY - swipeRef.current.y
    if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.6) return
    if (dx < 0 && currentIdx < questions.length - 1) goTo(currentIdx + 1)
    else if (dx > 0 && currentIdx > 0) goTo(currentIdx - 1)
  }

  return (
    <div className="relative min-h-dvh">
      <div aria-hidden className="pointer-events-none fixed inset-0">
        {canRender3D && (
          <Suspense fallback={null}>
            <TestAmbientScene urgency={urgency} className="absolute inset-0 h-full w-full opacity-[0.22]" />
          </Suspense>
        )}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-10%,rgba(124,92,255,.12),transparent_60%)]" />
      </div>

      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.06] bg-canvas/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-2 pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:px-4">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-3">
            <IconButton label="Exit focus mode" tone="ghost" size="sm" onClick={() => navigate('/history')}>
              <ArrowLeft className="h-4 w-4" />
            </IconButton>
            <div className="hidden sm:block"><Logo size="sm" /></div>
            <div className="hidden min-w-0 items-center gap-1.5 sm:flex">
              {session?.selectedStacks?.slice(0, 2).map(stack => (
                <Badge key={stack} tone="neutral">{stack}</Badge>
              ))}
              {session?.selectedStacks?.length > 2 && <Badge tone="neutral">+{session.selectedStacks.length - 2}</Badge>}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="hidden items-center gap-1 text-[10px] font-medium text-ink-muted md:inline-flex">
              <Check className="h-3 w-3 text-lime-300" aria-hidden /> autosaved
            </span>
            <span
              role="timer"
              aria-label={timed ? `Time remaining ${formatClock(timeLeft)}` : 'Untimed practice'}
              className={cx(
                'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-2 font-mono text-xs font-bold transition-colors sm:px-3',
                timerTone,
              )}
              title={timed ? 'Time remaining' : 'Untimed practice'}
            >
              {timed ? <Timer className="h-3.5 w-3.5" aria-hidden /> : <Clock className="h-3.5 w-3.5" aria-hidden />}
              {timed ? formatClock(timeLeft) : 'Untimed'}
            </span>
            <span className="hidden text-[11px] font-medium text-ink-muted sm:inline">
              <span className="font-mono font-bold text-ink">{currentIdx + 1}</span>/{questions.length}
            </span>
            <div className="hidden sm:block"><ThemeToggle /></div>
            <Button size="sm" onClick={() => { setSubmitError(''); setShowSubmit(true) }}>
              <Send className="h-3.5 w-3.5" /> Finish
            </Button>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-px bg-white/[0.06]">
          <motion.div
            className="h-full bg-[linear-gradient(90deg,#7c5cff,#22d3ee)]"
            initial={false}
            animate={{ width: `${positionPercent}%` }}
            transition={{ duration: reduce ? 0 : 0.4, ease: 'easeOut' }}
          />
        </div>
      </header>

      <main className="relative mx-auto max-w-[1400px] pb-[calc(7.5rem_+_env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[calc(6rem_+_env(safe-area-inset-top))] lg:pb-12">
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="min-w-0" onTouchStart={onSwipeStart} onTouchEnd={onSwipeEnd}>
            <AnimatePresence mode="wait" initial={false}>
              <QuestionView
                key={question?.id}
                question={question}
                answer={answers[question?.id] || ''}
                onAnswer={handleAnswer}
                flagged={flagged.has(question?.id)}
                onToggleFlag={toggleFlag}
                index={currentIdx}
                total={questions.length}
                showKeyboardHints={finePointer}
              />
            </AnimatePresence>

            <div className="mt-4 hidden items-center justify-between gap-3 lg:flex">
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={() => goTo(currentIdx - 1)} disabled={currentIdx === 0}>
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <Button
                  variant="outline"
                  onClick={toggleFlag}
                  className={cx(flagged.has(question?.id) && 'border-amber-400/40 bg-amber-400/10 text-amber-200')}
                >
                  <Flag className={cx('h-4 w-4', flagged.has(question?.id) && 'fill-current')} />
                  {flagged.has(question?.id) ? 'Flagged' : 'Flag'}
                </Button>
              </div>
              <div className="flex items-center gap-3">
                <p className="text-[11px] font-medium text-ink-muted">
                  <span className="font-mono font-bold text-ink">{answeredCount}</span>/{questions.length} answered
                </p>
                {currentIdx < questions.length - 1 ? (
                  <Button onClick={() => goTo(currentIdx + 1)}>
                    Next <ChevronRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button onClick={() => { setSubmitError(''); setShowSubmit(true) }}>
                    Review & submit <Send className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>

          <aside className="hidden space-y-4 self-start lg:sticky lg:top-24 lg:block">
            <Navigator
              questions={questions}
              currentIdx={currentIdx}
              answers={answers}
              flagged={flagged}
              onSelect={goTo}
            />

            <div className="card p-4">
              <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-ink-muted">
                <Sparkles className="h-3.5 w-3.5 text-violet-300" aria-hidden /> Session
              </p>
              <div className="mt-3 space-y-2 text-[11px]">
                <p className="flex items-center justify-between gap-2"><span className="text-ink-muted">Level</span><span className="font-semibold capitalize text-ink">{session?.level || '—'}</span></p>
                <p className="flex items-center justify-between gap-2"><span className="text-ink-muted">Questions</span><span className="font-mono font-semibold text-ink">{questions.length}</span></p>
                <p className="flex items-center justify-between gap-2"><span className="text-ink-muted">Mode</span><span className="font-semibold text-ink">{timed ? 'Timed focus' : 'Untimed'}</span></p>
              </div>
              <div className="mt-3">
                <ProgressBar value={(answeredCount / questions.length) * 100} size="sm" tone="lime" label="Answered" />
              </div>
            </div>

            <p className="flex items-start gap-2 px-1 text-[10px] leading-relaxed text-ink-muted">
              <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-lime-300" aria-hidden />
              Answers autosave on this device. Correct answers never reach your browser until you submit.
            </p>
          </aside>
        </div>
      </main>

      <div className="mobile-action-bar fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-canvas/90 pt-3 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-2">
          <IconButton
            label="Previous question"
            onClick={() => goTo(currentIdx - 1)}
            disabled={currentIdx === 0}
            tone="ghost"
          >
            <ChevronLeft className="h-5 w-5" />
          </IconButton>
          <div className="flex items-center gap-2">
            <IconButton
              label={flagged.has(question?.id) ? 'Remove flag' : 'Flag for review'}
              onClick={toggleFlag}
              tone={flagged.has(question?.id) ? 'violet' : 'default'}
            >
              <Flag className={cx('h-4 w-4', flagged.has(question?.id) && 'fill-current')} />
            </IconButton>
            <button
              type="button"
              onClick={() => setNavigatorOpen(true)}
              aria-haspopup="dialog"
              aria-label={`Open question map, question ${currentIdx + 1} of ${questions.length}`}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-[var(--glass-border)] px-2.5 font-mono text-xs font-bold text-ink-muted transition hover:border-violet-400/35 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
            >
              <Grid3X3 className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span><span className="text-ink">{currentIdx + 1}</span>/{questions.length}</span>
            </button>
          </div>
          {currentIdx < questions.length - 1 ? (
            <Button onClick={() => goTo(currentIdx + 1)} size="sm">
              Next <ChevronRight className="h-4 w-4 shrink-0" />
            </Button>
          ) : (
            <Button onClick={() => { setSubmitError(''); setShowSubmit(true) }} size="sm">
              <Send className="h-3.5 w-3.5 shrink-0" aria-hidden /> Submit
            </Button>
          )}
        </div>
      </div>

      <Drawer
        open={navigatorOpen}
        onClose={() => setNavigatorOpen(false)}
        title={`Question map · ${answeredCount}/${questions.length} answered`}
      >
        <Navigator
          questions={questions}
          currentIdx={currentIdx}
          answers={answers}
          flagged={flagged}
          onSelect={(index) => { goTo(index); setNavigatorOpen(false) }}
        />
        <p className="mt-3 flex items-start gap-2 break-words-safe px-1 text-[11px] leading-relaxed text-ink-muted">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-300" aria-hidden />
          Answers autosave on this device. Swipe left or right on the question to move between questions.
        </p>
      </Drawer>

      <SubmitDialog
        open={showSubmit}
        onClose={() => { if (phase === 'active') setShowSubmit(false) }}
        onConfirm={() => attemptSubmit()}
        answered={answeredCount}
        flagged={flagged.size}
        total={questions.length}
        submitting={phase === 'submitting'}
        error={submitError}
        expired={expired}
      />
    </div>
  )
}
