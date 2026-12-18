import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertCircle, ArrowLeft, Brain, CheckCircle2, Headphones, Info,
  Lightbulb, Loader2, Mic, MicOff, Play, RotateCcw, Send, Settings2,
  ShieldCheck, Sparkles, Square, Volume2, VolumeX, Waves,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Footer from '../components/layout/Footer'
import Logo from '../components/layout/Logo'
import ThemeToggle from '../components/ThemeToggle'
import Badge from '../components/ui/Badge'
import Button from '../components/ui/Button'
import Select from '../components/ui/Select'
import Slider from '../components/ui/Slider'
import { Textarea } from '../components/ui/Input'
import { ProgressBar } from '../components/ui/Progress'
import { cx } from '../components/ui/cx'
import { useToast } from '../components/ui/Toast'
import MicTester from '../components/voice/MicTester'
import { VoicePrivacyCard, VoicePrivacyModal } from '../components/voice/PrivacyNotice'
import SpeakingInsights from '../components/voice/SpeakingInsights'
import {
  MAX_RECORDING_MS,
  isSpeechRecognitionSupported,
  recognitionFallbackMessage,
  useSpeechRecognition,
  useSpeechSynthesis,
} from '../hooks/useSpeech'
import {
  COMFORTABLE_WPM_MAX,
  COMFORTABLE_WPM_MIN,
  analyzeTranscript,
} from '../lib/speaking'
import { formatClock, formatDate } from '../lib/formatters'
import { followUpAPI, messageFrom } from '../services/api'

const LEVELS = [
  { value: 'fresher', label: 'Fresher' },
  { value: 'junior', label: 'Junior' },
  { value: 'mid', label: 'Mid-level' },
  { value: 'senior', label: 'Senior' },
]

const SUGGESTED = ['JavaScript', 'React', 'Node.js', 'Python', 'SQL', 'MongoDB', 'DSA', 'System Design', 'Java', 'TypeScript']
const PRIVACY_KEY = 'mockai_voice_privacy_ack'

const readPrivacy = () => {
  try { return window.localStorage.getItem(PRIVACY_KEY) === '1' } catch { return false }
}
const writePrivacy = (value) => {
  try {
    if (value) window.localStorage.setItem(PRIVACY_KEY, '1')
    else window.localStorage.removeItem(PRIVACY_KEY)
  } catch { /* storage disabled */ }
}

const scoreTone10 = (value) => {
  const score = Number(value) || 0
  if (score >= 8) return 'text-lime-300'
  if (score >= 5) return 'text-amber-300'
  return 'text-rose-300'
}

function MetricMini({ label, value, tone = 'text-ink' }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.07] bg-white/[0.02] px-2 py-2 text-center">
      <p className={cx('break-words-safe font-mono text-xs font-bold xs:text-sm', tone)}>{value}</p>
      <p className="mt-0.5 break-words-safe text-[9px] font-bold uppercase tracking-[0.12em] text-ink-muted">{label}</p>
    </div>
  )
}

function ReportView({ session, onNew, onHistory }) {
  const report = session.report || {}
  const turns = session.turns || []

  return (
    <div className="min-w-0 space-y-4">
      <div className="card relative min-w-0 overflow-hidden p-4 xs:p-5 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-lime-500/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 xs:flex-row xs:flex-wrap xs:items-start xs:justify-between">
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-lime-300">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden /> Interview complete
            </p>
            <h1 className="mt-1 break-words-safe font-display text-xl font-semibold tracking-tight text-ink xs:text-2xl sm:text-3xl">Your voice interview report</h1>
            <p className="mt-1.5 break-words-safe text-sm text-ink-muted">
              {session.technologies?.join(', ')} · <span className="capitalize">{session.level}</span> level · {formatDate(session.completedAt || session.updatedAt)}
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 xs:w-auto xs:flex-row xs:flex-wrap">
            <Button variant="secondary" onClick={onHistory} className="w-full xs:w-auto"><ArrowLeft className="h-4 w-4 shrink-0" aria-hidden /> History</Button>
            <Button onClick={onNew} className="w-full xs:w-auto"><Mic className="h-4 w-4 shrink-0" aria-hidden /> New voice interview</Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 xs:grid-cols-3 sm:gap-3">
        {[['Accuracy', report.accuracy], ['Depth', report.depth], ['Clarity', report.clarity]].map(([label, value]) => (
          <div key={label} className="card min-w-0 p-4 text-center">
            <p className={cx('break-words-safe font-display text-3xl font-semibold leading-none sm:text-4xl', scoreTone10(value))}>
              {value ?? 0}<span className="text-sm text-ink-muted">/10</span>
            </p>
            <p className="mt-2 break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">{label}</p>
          </div>
        ))}
      </div>

      {report.overallFeedback && (
        <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
          <h2 className="flex flex-wrap items-center gap-2 break-words-safe font-display text-base font-semibold text-ink"><Brain className="h-4 w-4 shrink-0 text-violet-300" aria-hidden /> Overall feedback</h2>
          <p className="mt-2 break-words-safe text-sm leading-relaxed text-ink-muted">{report.overallFeedback}</p>
        </div>
      )}

      <SpeakingInsights speaking={session.speaking} turns={turns} />

      <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
        <h2 className="break-words-safe font-display text-base font-semibold text-ink">Topics to study</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {(report.topicsToStudy || []).length ? report.topicsToStudy.map((topic, index) => (
            <span key={`${topic}-${index}`} className="inline-flex min-h-11 max-w-full items-center break-words-safe rounded-full border border-violet-400/20 bg-violet-400/[0.08] px-3 py-1.5 text-xs font-semibold text-violet-200">
              {topic}
            </span>
          )) : <p className="break-words-safe text-sm text-ink-muted">No topics suggested.</p>}
        </div>
      </div>

      <div className="space-y-3">
        {(report.perQuestion || []).map((question, index) => {
          const questionTurns = turns.filter(turn => Number(turn.questionId) === Number(question.questionId))
          return (
            <div key={`${question.questionId}-${index}`} className="card min-w-0 p-4 xs:p-5">
              <p className="break-words-safe font-display text-sm font-semibold text-ink">Q{index + 1}. {question.question}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px]">
                <span className="inline-flex min-h-9 max-w-full items-center gap-1 break-words-safe rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-ink-muted">Accuracy <strong className="text-ink">{question.score?.accuracy}/10</strong></span>
                <span className="inline-flex min-h-9 max-w-full items-center gap-1 break-words-safe rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-ink-muted">Depth <strong className="text-ink">{question.score?.depth}/10</strong></span>
                <span className="inline-flex min-h-9 max-w-full items-center gap-1 break-words-safe rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-ink-muted">Clarity <strong className="text-ink">{question.score?.clarity}/10</strong></span>
              </div>
              <p className="mt-3 break-words-safe text-sm leading-relaxed text-ink-muted"><span className="font-semibold text-ink">Feedback:</span> {question.feedback}</p>

              {questionTurns.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-muted">What you said</p>
                  {questionTurns.map((turn, turnIndex) => (
                    <div key={`${turn.questionId}-${turnIndex}`} className="min-w-0 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                      <div className="flex flex-wrap items-center gap-1.5 break-words-safe text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                        <span>{turn.kind === 'followup' ? 'Follow-up' : 'Main'}</span>
                        {turn.mode === 'voice' && Number(turn.wpm) > 0 ? (
                          <>
                            <span className="text-cyan-300">{turn.wpm} WPM</span>
                            <span className="text-amber-300">{turn.fillerCount || 0} filler{turn.fillerCount === 1 ? '' : 's'}</span>
                            <span>{formatClock(turn.durationSec)}</span>
                            {turn.edited && <span className="text-violet-300">edited</span>}
                          </>
                        ) : (
                          <span>typed answer — no pace stats</span>
                        )}
                      </div>
                      <p className="mt-1.5 break-words-safe whitespace-pre-wrap text-sm text-ink-muted">
                        {turn.answer || (turn.skipped ? 'Moved on after a hint.' : 'No answer.')}
                      </p>
                      {turn.mode === 'voice' && turn.fillerWords?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {turn.fillerWords.map((item, fillerIndex) => (
                            <span key={`${item.word}-${fillerIndex}`} className="inline-flex max-w-full items-center break-words-safe rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-2 py-0.5 font-mono text-[10px] text-amber-200">
                              {item.word} ×{item.count}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 min-w-0 rounded-xl border border-lime-400/15 bg-lime-400/[0.05] p-3">
                <p className="break-words-safe text-[10px] font-bold uppercase tracking-[0.14em] text-lime-300">Better sample answer</p>
                <p className="mt-1 break-words-safe whitespace-pre-wrap text-sm leading-relaxed text-ink-muted">{question.betterAnswer}</p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function VoiceInterview() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const speech = useSpeechSynthesis()
  const recorderSupported = isSpeechRecognitionSupported()

  // setup
  const [techInput, setTechInput] = useState('')
  const [technologies, setTechnologies] = useState(['JavaScript'])
  const [level, setLevel] = useState('junior')
  const [questionCount, setQuestionCount] = useState(5)
  const [starting, setStarting] = useState(false)

  // session
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(Boolean(id))
  const [loadError, setLoadError] = useState('')
  const [answer, setAnswer] = useState('')
  const [edited, setEdited] = useState(false)
  const [mode, setMode] = useState('typed')
  const [voiceMetrics, setVoiceMetrics] = useState(null)
  const [fallbackMessage, setFallbackMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [ending, setEnding] = useState(false)
  const [hintLoading, setHintLoading] = useState(false)
  const [hint, setHint] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // privacy
  const [privacyAck, setPrivacyAck] = useState(readPrivacy)
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))

  const editedRef = useRef(false)
  const lastSpokenRef = useRef('')
  const bottomRef = useRef(null)
  const draftBeforeRef = useRef(null)
  const micBusyRef = useRef(false)

  const handleRecognitionFinish = useCallback(({ transcript, durationSec }) => {
    draftBeforeRef.current = null
    setVoiceMetrics(analyzeTranscript(transcript, durationSec))
    setMode('voice')
    setFallbackMessage('')
    setError('')
    setAnswer(previous => (editedRef.current && previous.trim() ? previous : transcript))
  }, [])

  const handleRecognitionFallback = useCallback((reason) => {
    // If a take fails but a previous voice answer exists, keep its metrics so
    // the candidate can still submit the earlier answer as a voice answer.
    const previous = draftBeforeRef.current
    if (previous?.metrics) {
      setVoiceMetrics(previous.metrics)
      setMode('voice')
      setEdited(Boolean(previous.edited))
    } else {
      setMode('typed')
      setVoiceMetrics(null)
    }
    draftBeforeRef.current = null
    setFallbackMessage(recognitionFallbackMessage(reason))
  }, [])

  const recorder = useSpeechRecognition({
    onFinish: handleRecognitionFinish,
    onFallback: handleRecognitionFallback,
  })

  // Load an existing (or freshly-created) session.
  useEffect(() => {
    if (!id) {
      setLoading(false)
      return undefined
    }
    let active = true
    setLoading(true)
    setLoadError('')
    followUpAPI.get(id)
      .then(({ data }) => {
        if (active) setSession(data?.data || null)
      })
      .catch((loadFailure) => {
        if (active) setLoadError(messageFrom(loadFailure, 'Could not load this voice interview.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [id])

  // Reset the draft whenever the question advances.
  const questionKey = session?.current
    ? `${session.current.questionId}:${session.current.kind}:${session.current.question}`
    : ''

  useEffect(() => {
    if (!questionKey) return
    setAnswer('')
    setEdited(false)
    editedRef.current = false
    setMode('typed')
    setVoiceMetrics(null)
    setFallbackMessage('')
    setHint('')
    setNotice('')
    recorder.reset()
  }, [questionKey, recorder.reset])

  // Keep the textarea live while the candidate speaks, unless they have edited it.
  const liveText = useMemo(
    () => `${recorder.finalText} ${recorder.interimText}`.replace(/\s+/g, ' ').trim(),
    [recorder.finalText, recorder.interimText],
  )

  useEffect(() => {
    if (!liveText || editedRef.current) return
    setAnswer(liveText)
  }, [liveText])

  // Auto-read each question, and cancel speech when the question changes.
  const questionText = session?.current?.question || ''
  useEffect(() => {
    lastSpokenRef.current = ''
  }, [questionText])

  useEffect(() => {
    if (!questionText) return undefined
    if (speech.muted) {
      speech.cancel()
      return undefined
    }
    if (lastSpokenRef.current === questionText) return undefined
    lastSpokenRef.current = questionText
    const timer = window.setTimeout(() => speech.speak(questionText), 220)
    return () => {
      window.clearTimeout(timer)
      speech.cancel()
    }
  }, [questionText, speech.muted, speech.speak, speech.cancel])

  // Stop recording and speech whenever the tab is hidden or the page is left.
  useEffect(() => {
    if (!id) return undefined
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        recorder.stop('hidden')
        speech.cancel()
      }
    }
    const onPageHide = () => {
      recorder.stop('hidden')
      speech.cancel()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [id, recorder.stop, speech.cancel])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [session?.turns?.length, session?.current?.question])

  useEffect(() => {
    if (!id || recorder.supported) return
    setFallbackMessage(recognitionFallbackMessage('unsupported'))
  }, [id, recorder.supported])

  useEffect(() => {
    const onOnline = () => setOnline(true)
    const onOffline = () => setOnline(false)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [])

  const acknowledgePrivacy = (value) => {
    setPrivacyAck(value)
    writePrivacy(value)
  }

  const acceptPrivacy = () => {
    acknowledgePrivacy(true)
    setPrivacyOpen(false)
  }

  const voiceOptions = useMemo(() => {
    const english = speech.voices.filter(voice => String(voice.lang || '').toLowerCase().startsWith('en'))
    const source = english.length ? english : speech.voices
    return [
      { value: '', label: 'Default system voice' },
      ...source.map(voice => ({
        value: voice.voiceURI,
        label: `${voice.name}${voice.lang ? ` (${voice.lang})` : ''}`,
      })),
    ]
  }, [speech.voices])

  const addTech = (value) => {
    const next = String(value || '').trim()
    if (!next) return
    setTechnologies(previous => (
      previous.some(item => item.toLowerCase() === next.toLowerCase())
        ? previous
        : [...previous, next].slice(0, 8)
    ))
    setTechInput('')
  }

  const startInterview = async () => {
    if (!technologies.length) {
      setError('Pick at least one technology or topic.')
      return
    }
    setStarting(true)
    setError('')
    try {
      const { data } = await followUpAPI.start({ technologies, level, questionCount })
      const created = data?.data
      if (!created?.id) throw new Error('The interview was not created.')
      navigate(`/voice-interview/${created.id}`)
    } catch (startError) {
      setError(messageFrom(startError, 'Could not start the voice interview.'))
    } finally {
      setStarting(false)
    }
  }

  const replayQuestion = () => {
    if (!questionText) return
    speech.speak(questionText, { force: true })
  }

  const handleMic = async () => {
    if (recorder.transcribing) return
    if (recorder.recording) {
      speech.cancel()
      recorder.stop('manual')
      return
    }
    if (!privacyAck) {
      setPrivacyOpen(true)
      return
    }
    if (recorder.starting) return
    if (micBusyRef.current) return
    micBusyRef.current = true

    speech.cancel()
    setError('')
    setNotice('')
    setHint('')
    setFallbackMessage('')
    draftBeforeRef.current = { mode, voiceMetrics, edited }
    setVoiceMetrics(null)
    setMode('voice')
    // Keep any existing typed draft in place. If permission/recognition fails,
    // the candidate's text is still there; a successful take replaces it.
    setEdited(false)
    editedRef.current = false
    recorder.reset()

    const started = await recorder.start()
    micBusyRef.current = false
    if (!started) setMode('typed')
  }

  const handleAnswerChange = (event) => {
    setAnswer(event.target.value)
    editedRef.current = true
    setEdited(true)
  }

  const submitAnswer = async ({ skip = false, hintUsed = false } = {}) => {
    if (!session?.id || !session.current) return
    if (recorder.recording) {
      setError('Stop recording before submitting so you can review the transcript.')
      return
    }
    const text = answer.trim()
    if (!skip && !text) {
      setError('Speak or type an answer first.')
      return
    }

    const effectiveMode = !skip && voiceMetrics ? 'voice' : 'typed'
    // Recompute from the final edited text so pace/fillers match what is sent,
    // not the raw speech-recognition transcript.
    const finalMetrics = effectiveMode === 'voice'
      ? analyzeTranscript(text, voiceMetrics.durationSec)
      : null
    const payload = {
      answer: text,
      skip,
      hintUsed,
      mode: effectiveMode,
      edited: effectiveMode === 'voice' ? edited : false,
    }
    if (finalMetrics) {
      payload.metrics = {
        durationSec: finalMetrics.durationSec,
        wpm: finalMetrics.wpm,
        fillerCount: finalMetrics.fillerCount,
        fillerWords: finalMetrics.fillerWords,
      }
    }

    setSending(true)
    setError('')
    setNotice('')
    try {
      const { data } = await followUpAPI.answer(session.id, payload)
      setSession(data?.data || null)
      setAnswer('')
      setVoiceMetrics(null)
      setMode('typed')
      setEdited(false)
      editedRef.current = false
      setHint('')
      setNotice('Answer saved.')
      speech.cancel()
    } catch (submitError) {
      setError(messageFrom(submitError, 'Could not submit your answer.'))
    } finally {
      setSending(false)
    }
  }

  const requestHint = async () => {
    if (!session?.id) return
    setHintLoading(true)
    setError('')
    try {
      const { data } = await followUpAPI.hint(session.id)
      setHint(data?.data?.hint || 'Think about the core trade-off and explain your reasoning step by step.')
      setNotice('Hint ready. You can use it and move on if you are stuck.')
    } catch (hintError) {
      setError(messageFrom(hintError, 'Could not get a hint.'))
    } finally {
      setHintLoading(false)
    }
  }

  const endInterview = async () => {
    if (!session?.id) return
    if (!window.confirm('End this interview and generate your report?')) return
    speech.cancel()
    recorder.stop('manual')
    setEnding(true)
    setError('')
    try {
      const { data } = await followUpAPI.end(session.id)
      setSession(data?.data || null)
      setAnswer('')
      setHint('')
      setNotice('')
      toast.success('Your voice interview report is ready.', { title: 'Report generated' })
    } catch (endError) {
      setError(messageFrom(endError, 'Could not end the interview.'))
    } finally {
      setEnding(false)
    }
  }

  const report = session?.report
  const current = session?.current
  const completed = session?.status === 'completed'
  const answerMetrics = mode === 'voice' && voiceMetrics
    ? analyzeTranscript(answer, voiceMetrics.durationSec)
    : null
  const progressPct = session
    ? Math.round(((session.progress?.answeredMain || 0) / Math.max(1, session.totalMain || 1)) * 100)
    : 0

  if (!id && !session) {
    return (
      <div className="min-h-dvh">
        <AppHeader title="Voice Interview" />
        <main className="mx-auto max-w-6xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:pt-8 lg:pb-20">
          <div className="mb-6 sm:mb-7">
            <div className="mb-3 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-cyan-400/20 bg-cyan-400/[0.08] px-3 py-1.5 text-xs font-semibold text-cyan-200">
              <Waves className="h-3.5 w-3.5 shrink-0" aria-hidden /> Voice practice
            </div>
            <h1 className="break-words-safe font-display text-2xl font-bold tracking-tight text-ink xs:text-3xl sm:text-4xl">Voice Interview</h1>
            <p className="mt-2 max-w-2xl break-words-safe text-sm leading-relaxed text-ink-muted">
              Questions are read aloud. Answer out loud, review the live transcript, and submit when you are ready.
              The interview uses the same AI follow-up engine as the chat interview.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
            <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
              <div className="space-y-5">
                <div className="min-w-0">
                  <label htmlFor="voice-tech-input" className="mb-2 block break-words-safe text-sm font-semibold text-ink">Technologies / topics</label>
                  <div className="mb-3 flex flex-wrap gap-2">
                    {technologies.map(technology => (
                      <span key={technology} className="inline-flex min-h-11 max-w-full items-center gap-1 rounded-full border border-violet-400/25 bg-violet-400/[0.08] pl-3 text-sm text-violet-200">
                        <span className="min-w-0 break-words-safe">{technology}</span>
                        <button
                          type="button"
                          onClick={() => setTechnologies(previous => previous.filter(item => item !== technology))}
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base text-violet-300 transition hover:bg-violet-400/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                          aria-label={`Remove ${technology}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex min-w-0 gap-2">
                    <input
                      id="voice-tech-input"
                      className="input-field min-w-0 flex-1"
                      autoComplete="off"
                      enterKeyHint="done"
                      value={techInput}
                      onChange={event => setTechInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          addTech(techInput)
                        }
                      }}
                      placeholder="Add a technology..."
                    />
                    <Button variant="secondary" onClick={() => addTech(techInput)} className="shrink-0">Add</Button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {SUGGESTED.filter(item => !technologies.includes(item)).slice(0, 7).map(item => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => addTech(item)}
                        className="inline-flex min-h-11 max-w-full items-center break-words-safe rounded-full bg-white/[0.04] px-3 py-1 text-xs text-ink-muted transition hover:bg-violet-400/10 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 xs:grid-cols-2">
                  <Select label="Level" value={level} onChange={event => setLevel(event.target.value)} options={LEVELS} />
                  <Select
                    label="Main questions"
                    value={questionCount}
                    onChange={event => setQuestionCount(Number(event.target.value))}
                    options={[5, 6, 7, 8].map(count => ({ value: count, label: `${count} questions` }))}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 xs:grid-cols-2">
                  <Select
                    label="Read-aloud voice"
                    value={speech.voiceURI}
                    onChange={event => speech.setVoiceURI(event.target.value)}
                    options={voiceOptions}
                    disabled={!speech.supported}
                    hint={speech.supported ? 'Uses your device voices.' : 'Read aloud is not available in this browser.'}
                  />
                  <Slider
                    label="Speaking speed"
                    value={speech.rate}
                    min={0.6}
                    max={1.5}
                    step={0.05}
                    onChange={speech.setRate}
                    formatValue={value => `${value.toFixed(2)}×`}
                    hint="1× is the normal browser speed."
                  />
                </div>

                <VoicePrivacyCard acknowledged={privacyAck} onChange={acknowledgePrivacy} />

                {error && (
                  <div className="flex min-w-0 gap-2 break-words-safe rounded-xl border border-rose-400/25 bg-rose-400/[0.07] px-3 py-2.5 text-sm text-rose-200" role="alert">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{error}</span>
                  </div>
                )}

                <Button onClick={startInterview} loading={starting} disabled={starting || !technologies.length} className="w-full" size="lg">
                  {starting ? 'Starting interview…' : <><Mic className="h-4 w-4 shrink-0" aria-hidden /> Start voice interview</>}
                </Button>
                {!privacyAck && (
                  <p className="break-words-safe text-center text-xs text-ink-muted">You can start now. The privacy notice appears before your first recording.</p>
                )}
              </div>
            </div>

            <div className="min-w-0 space-y-4">
              <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="flex flex-wrap items-center gap-2 break-words-safe font-display text-base font-semibold text-ink"><Headphones className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden /> Check your setup</h2>
                    <p className="mt-1 break-words-safe text-xs text-ink-muted">Do this once. Nothing is recorded or uploaded.</p>
                  </div>
                  <Badge tone="cyan">2 min</Badge>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone={speech.supported ? 'lime' : 'neutral'} icon={speech.supported ? Volume2 : VolumeX}>
                      {speech.supported ? 'Read aloud supported' : 'No read aloud'}
                    </Badge>
                    <Badge tone={recorderSupported ? 'lime' : 'amber'} icon={recorderSupported ? Mic : MicOff}>
                      {recorderSupported ? 'Speech-to-text supported' : 'Typed fallback'}
                    </Badge>
                  </div>

                  <MicTester />

                  <div className="min-w-0 rounded-2xl border border-[var(--glass-border)] bg-white/[0.02] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-words-safe text-sm font-semibold text-ink">Test your speakers</p>
                        <p className="mt-0.5 break-words-safe text-xs text-ink-muted">Hear the chosen voice and speed.</p>
                      </div>
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-ink-muted">
                        <Volume2 className="h-4 w-4" aria-hidden />
                      </span>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!speech.supported}
                        className="min-h-11"
                        onClick={() => {
                          speech.setMuted(false)
                          speech.speak('This is how your interviewer will sound. You can change the voice and speed before you start.', { force: true })
                        }}
                      >
                        <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden /> Play sample
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={!speech.supported}
                        className="min-h-11"
                        onClick={() => speech.cancel()}
                      >
                        Stop
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                <h2 className="flex flex-wrap items-center gap-2 break-words-safe font-display text-base font-semibold text-ink"><Sparkles className="h-4 w-4 shrink-0 text-violet-300" aria-hidden /> How voice mode works</h2>
                <ul className="mt-3 space-y-2.5 break-words-safe text-xs leading-relaxed text-ink-muted">
                  <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-violet-300" aria-hidden /> The mic opens only after you press the button, and only while recording.</li>
                  <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-cyan-300" aria-hidden /> Speak naturally. Recording stops after 4 seconds of silence, or after 2 minutes.</li>
                  <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-lime-300" aria-hidden /> Edit the transcript before submitting. Nothing is scored until you confirm.</li>
                  <li className="flex gap-2"><span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-300" aria-hidden /> If the mic is blocked or unsupported, type instead. The interview keeps going.</li>
                </ul>
                <details className="mt-4 border-t border-white/[0.06] pt-3">
                  <summary className="cursor-pointer text-xs font-semibold text-ink-muted">Browser support and fallbacks</summary>
                  <ul className="mt-2.5 space-y-2 text-[11px] leading-relaxed text-ink-muted">
                    <li><strong className="font-semibold text-ink">Chrome / Edge (desktop):</strong> read aloud and speech-to-text both work. Recognition audio may be processed by Google.</li>
                    <li><strong className="font-semibold text-ink">Safari / iOS:</strong> read aloud and speech-to-text work on recent versions, but recognition can be less reliable and audio may be processed by Apple. Keep answers shorter if the transcript drops words.</li>
                    <li><strong className="font-semibold text-ink">Android Chrome:</strong> both features work on most devices; recognition may stop if you switch apps or lock the screen.</li>
                    <li><strong className="font-semibold text-ink">Firefox:</strong> read aloud works, but there is no built-in speech-to-text. You can still type answers and everything else works.</li>
                    <li><strong className="font-semibold text-ink">Any unsupported browser:</strong> the transcript box becomes a normal typing box. The interview is never blocked.</li>
                  </ul>
                </details>

                <div className="mt-3 break-words-safe text-[11px] text-ink-muted">
                  Comfortable pace: {COMFORTABLE_WPM_MIN}–{COMFORTABLE_WPM_MAX} WPM. Filler words are counted locally.
                </div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
        <VoicePrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} onAccept={acceptPrivacy} />
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 py-10 text-center">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/30 bg-violet-400/10">
          <span className="absolute inset-0 animate-ping rounded-2xl border border-violet-400/20 motion-reduce:animate-none" aria-hidden />
          <Mic className="h-7 w-7 text-violet-200" aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="break-words-safe font-display text-lg font-semibold text-ink">Opening your voice room</p>
          <p className="mt-1 break-words-safe text-xs text-ink-muted">Loading the next question and your saved progress…</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-dvh">
        <AppHeader title="Voice Interview" />
        <main className="mx-auto max-w-xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-10 sm:pt-16 lg:pb-16">
          <div className="card min-w-0 p-5 text-center xs:p-8">
            <AlertCircle className="mx-auto mb-3 h-10 w-10 text-rose-300" aria-hidden />
            <h1 className="break-words-safe font-display text-lg font-semibold text-ink xs:text-xl">Could not open this interview</h1>
            <p className="mt-2 break-words-safe text-sm text-ink-muted">{loadError || 'This interview was not found.'}</p>
            <div className="mt-5 flex flex-col justify-center gap-2 xs:flex-row xs:flex-wrap">
              <Button variant="secondary" onClick={() => navigate('/history')} className="w-full xs:w-auto"><ArrowLeft className="h-4 w-4 shrink-0" aria-hidden /> History</Button>
              <Button onClick={() => navigate('/voice-interview')} className="w-full xs:w-auto"><Mic className="h-4 w-4 shrink-0" aria-hidden /> New voice interview</Button>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-[var(--glass-border)] bg-canvas/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center gap-2 px-4 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <Logo size="sm" />
          <div className="hidden min-w-0 xs:block">
            <p className="truncate text-xs font-semibold text-ink">Voice interview</p>
            <p className="truncate text-[11px] text-ink-muted">{session.technologies?.join(', ')}</p>
          </div>
          <div className="ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2">
            {!completed && <Badge tone="violet" className="max-w-[9.5rem] truncate xs:max-w-none">Question {Math.min(session.progress?.currentMain || 1, session.totalMain || 1)} / {session.totalMain || 1}</Badge>}
            <ThemeToggle size="sm" />
            {!completed && (
              <Button size="sm" variant="secondary" onClick={endInterview} loading={ending} disabled={ending || sending || recorder.transcribing} className="min-h-11 shrink-0">
                {!ending && <Square className="h-3.5 w-3.5 shrink-0" aria-hidden />} End
              </Button>
            )}
          </div>
        </div>
        {!completed && (
          <div className="mx-auto max-w-4xl px-4 pb-2.5 sm:px-6">
            <ProgressBar value={progressPct} size="sm" tone="violet" label="Interview progress" />
          </div>
        )}
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-[calc(8.5rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:pt-7 lg:pb-24">
        {completed ? (
          <ReportView
            session={session}
            onNew={() => navigate('/voice-interview')}
            onHistory={() => navigate('/history')}
          />
        ) : (
          <div className="min-w-0 space-y-4">
            {!online && (
              <div className="flex min-w-0 gap-2 break-words-safe rounded-xl border border-amber-400/25 bg-amber-400/[0.07] px-3 py-2.5 text-xs leading-relaxed text-amber-100" role="status">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="min-w-0 break-words-safe">You are offline. Your draft stays on this device, but answers need a connection to be saved and scored.</span>
              </div>
            )}

            <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge tone="violet">{current?.kind === 'followup' ? 'Follow-up' : 'Main question'}</Badge>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button size="sm" variant="secondary" onClick={replayQuestion} disabled={!speech.supported || recorder.recording} className="min-h-11">
                    <Play className="h-3.5 w-3.5 shrink-0" aria-hidden /> Replay
                  </Button>
                  <Button
                    size="sm"
                    variant={speech.muted ? 'outline' : 'secondary'}
                    onClick={() => speech.setMuted(!speech.muted)}
                    disabled={!speech.supported}
                    className="min-h-11"
                  >
                    {speech.muted ? <VolumeX className="h-3.5 w-3.5 shrink-0" aria-hidden /> : <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden />}
                    {speech.muted ? 'Unmute' : 'Mute'}
                  </Button>
                </div>
              </div>
              <p className="mt-3 break-words-safe whitespace-pre-wrap font-display text-lg font-semibold leading-snug text-ink xs:text-xl sm:text-2xl">{current?.question}</p>
              <p className="mt-2 break-words-safe text-xs leading-relaxed text-ink-muted">
                Speak your answer out loud. The transcript is editable and nothing is scored until you submit.
              </p>

              <details className="mt-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <summary className="flex min-h-11 cursor-pointer items-center gap-1.5 text-xs font-semibold text-ink-muted">
                  <Settings2 className="h-3.5 w-3.5 shrink-0" aria-hidden /> Voice & speed
                </summary>
                <div className="mt-3 grid grid-cols-1 gap-3 xs:grid-cols-2">
                  <Select
                    label="Voice"
                    value={speech.voiceURI}
                    onChange={event => speech.setVoiceURI(event.target.value)}
                    options={voiceOptions}
                    disabled={!speech.supported}
                  />
                  <Slider
                    label="Speed"
                    value={speech.rate}
                    min={0.6}
                    max={1.5}
                    step={0.05}
                    onChange={speech.setRate}
                    formatValue={value => `${value.toFixed(2)}×`}
                  />
                </div>
              </details>
            </div>

            {!privacyAck && (
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 break-words-safe rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] px-3 py-2.5 text-xs text-amber-100">
                <span className="flex min-w-0 items-start gap-1.5"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">Review the microphone privacy notice before your first recording.</span></span>
                <Button size="sm" variant="secondary" onClick={() => setPrivacyOpen(true)} className="min-h-11">Review</Button>
              </div>
            )}

            {recorder.fallbackStatus && (
              <div className="flex min-w-0 gap-2 break-words-safe rounded-xl border border-cyan-400/25 bg-cyan-400/[0.06] px-3 py-2.5 text-xs leading-relaxed text-cyan-100" role="status">
                {recorder.transcribing
                  ? <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden />
                  : <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />}
                <span className="min-w-0 break-words-safe">{recorder.fallbackStatus}</span>
              </div>
            )}

            {fallbackMessage && !recorder.serverFallback && !recorder.transcribing && (
              <div className="flex min-w-0 gap-2 break-words-safe rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-3 py-2.5 text-xs leading-relaxed text-amber-100" role="status">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{fallbackMessage}</span>
              </div>
            )}

            {hint && (
              <div className="min-w-0 break-words-safe rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3 text-sm text-amber-100">
                <span className="font-semibold">Hint:</span> {hint}
              </div>
            )}

            <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="relative">
                  {recorder.recording && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-rose-500/20 motion-reduce:animate-none" />}
                  <motion.button
                    type="button"
                    onClick={handleMic}
                    disabled={recorder.starting || recorder.transcribing || sending || ending}
                    whileTap={{ scale: 0.96 }}
                    aria-label={recorder.transcribing ? 'Transcribing recording' : recorder.recording ? 'Stop recording' : 'Start recording'}
                    className={cx(
                      'relative flex h-24 w-24 items-center justify-center rounded-full border text-white shadow-2xl transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60 sm:h-28 sm:w-28',
                      recorder.recording
                        ? 'border-rose-300/40 bg-[radial-gradient(circle_at_35%_30%,#fb7185,#e11d48_70%)] shadow-rose-500/30'
                        : 'border-violet-300/30 bg-[radial-gradient(circle_at_35%_30%,#a78bfa,#6d4dff_58%,#4f46e5)] shadow-violet-500/30',
                    )}
                  >
                    {recorder.starting || recorder.transcribing
                      ? <Loader2 className="h-9 w-9 animate-spin motion-reduce:animate-none" aria-hidden />
                      : recorder.recording
                        ? <Square className="h-9 w-9 fill-current" aria-hidden />
                        : <Mic className="h-10 w-10" aria-hidden />}
                  </motion.button>
                </div>

                {recorder.transcribing ? (
                  <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1.5 text-xs font-semibold text-cyan-200" role="status" aria-live="polite">
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden />
                    <span className="break-words-safe">Transcribing your recording…</span>
                  </div>
                ) : recorder.recording ? (
                  <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200" role="status" aria-live="polite">
                    <span className="relative flex h-2.5 w-2.5 shrink-0">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-70 motion-reduce:animate-none" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
                    </span>
                    <span className="break-words-safe">{recorder.serverFallback ? 'Recording for server transcription…' : 'Recording…'}</span>
                    <span className="font-mono">{formatClock(recorder.elapsed)}</span>
                  </div>
                ) : recorder.starting ? (
                  <p className="break-words-safe text-xs font-medium text-ink-muted">Starting microphone…</p>
                ) : (
                  <div className="min-w-0">
                    <p className="break-words-safe text-sm font-semibold text-ink">{answer.trim() ? 'Answer captured' : 'Press the mic to answer out loud'}</p>
                    <p className="mt-0.5 break-words-safe text-[11px] text-ink-muted">Mic opens only while recording. Auto-stops after 4s of silence or {Math.round(MAX_RECORDING_MS / 1000)}s.</p>
                  </div>
                )}

                {recorder.recording && (
                  <div className="w-full max-w-xs">
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
                      <span className="inline-flex shrink-0 items-center gap-1.5">
                        <Mic className="h-3 w-3" aria-hidden />
                        Mic input
                      </span>
                      <span className={cx('min-w-0 break-words-safe', recorder.level >= 8 ? 'text-lime-300' : 'text-amber-300')}>
                        {recorder.level >= 8 ? 'Hearing you' : 'Waiting for voice… speak now'}
                      </span>
                    </div>
                    <div
                      className="h-1.5 w-full overflow-hidden rounded-full bg-white/10"
                      role="meter"
                      aria-label="Microphone input level"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={recorder.level}
                    >
                      <div
                        className={cx(
                          'h-full rounded-full transition-[width] duration-100',
                          recorder.level >= 8 ? 'bg-lime-400' : 'bg-amber-400/70',
                        )}
                        style={{ width: `${Math.max(3, recorder.level)}%` }}
                      />
                    </div>
                  </div>
                )}

                {recorder.recording && (
                  <Button size="sm" variant="secondary" onClick={() => { speech.cancel(); recorder.stop('manual') }} className="min-h-11">
                    <Square className="h-3.5 w-3.5 shrink-0" aria-hidden /> Stop recording
                  </Button>
                )}
              </div>

              <div className="mt-5">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="voice-transcript" className="break-words-safe text-sm font-semibold text-ink">Transcript</label>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone={mode === 'voice' ? 'lime' : 'neutral'} icon={mode === 'voice' ? Mic : MicOff}>
                      {mode === 'voice' ? 'Voice answer' : 'Typed answer'}
                    </Badge>
                    {edited && <Badge tone="amber">Edited</Badge>}
                  </div>
                </div>
                <Textarea
                  id="voice-transcript"
                  value={answer}
                  onChange={handleAnswerChange}
                  placeholder={recorderSupported ? 'Your live transcript appears here. You can edit it before submitting.' : 'Type your answer here.'}
                  className="min-h-[150px] break-words-safe"
                  autoComplete="off"
                  enterKeyHint="done"
                  aria-live={recorder.recording ? 'polite' : undefined}
                />
                <p className="mt-1.5 break-words-safe text-xs text-ink-muted">
                  Live text. Edit before submitting — nothing is scored until you press Submit answer.
                  {recorder.recording && !edited && ' Live updates pause when you start editing.'}
                </p>
              </div>

              {mode === 'voice' && answerMetrics && (
                <div className="mt-3 rounded-2xl border border-cyan-400/15 bg-cyan-400/[0.04] p-3">
                  <div className="grid grid-cols-3 gap-2">
                    <MetricMini label="Pace" value={`${answerMetrics.wpm} WPM`} tone={answerMetrics.wpm >= COMFORTABLE_WPM_MIN && answerMetrics.wpm <= COMFORTABLE_WPM_MAX ? 'text-lime-300' : 'text-cyan-300'} />
                    <MetricMini label="Fillers" value={answerMetrics.fillerCount} tone="text-amber-300" />
                    <MetricMini label="Duration" value={formatClock(answerMetrics.durationSec)} />
                  </div>
                  <p className="mt-2 break-words-safe text-[11px] text-ink-muted">
                    Comfortable pace is about {COMFORTABLE_WPM_MIN}–{COMFORTABLE_WPM_MAX} WPM. Speech recognition can drop filler words, so counts may be low.
                  </p>
                  {answerMetrics.fillerWords?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {answerMetrics.fillerWords.map(item => (
                        <span key={item.word} className="rounded-full border border-amber-400/20 bg-amber-400/[0.07] px-2 py-0.5 font-mono text-[10px] text-amber-200">
                          {item.word} ×{item.count}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="mt-3 flex min-w-0 gap-2 break-words-safe rounded-xl border border-rose-400/25 bg-rose-400/[0.07] px-3 py-2.5 text-sm text-rose-200" role="alert">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{error}</span>
                </div>
              )}
              {notice && (
                <div className="mt-3 break-words-safe rounded-xl border border-lime-400/20 bg-lime-400/[0.05] px-3 py-2.5 text-sm text-lime-200" role="status">
                  {notice}
                </div>
              )}

              <div className="mt-4 flex flex-col gap-2 xs:flex-row xs:flex-wrap">
                <Button
                  onClick={() => submitAnswer()}
                  loading={sending}
                  disabled={sending || ending || recorder.recording || recorder.transcribing || !answer.trim()}
                  className="w-full xs:w-auto"
                >
                  {!sending && <Send className="h-4 w-4 shrink-0" aria-hidden />} Submit answer
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleMic}
                  disabled={sending || ending || recorder.starting || recorder.transcribing}
                  className="w-full xs:w-auto"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" aria-hidden /> {answer.trim() ? 'Re-record' : 'Record'}
                </Button>
                <Button
                  variant="secondary"
                  onClick={requestHint}
                  loading={hintLoading}
                  disabled={hintLoading || sending || ending || recorder.recording}
                  className="w-full xs:w-auto"
                >
                  {!hintLoading && <Lightbulb className="h-4 w-4 shrink-0" aria-hidden />} Get hint
                </Button>
                {hint && (
                  <Button
                    variant="ghost"
                    onClick={() => submitAnswer({ skip: true, hintUsed: true })}
                    disabled={sending || ending || recorder.recording}
                    className="w-full xs:w-auto"
                  >
                    Use hint & move on
                  </Button>
                )}
                {sending && (
                  <p className="w-full break-words-safe text-xs text-ink-muted" role="status" aria-live="polite">
                    Saving your answer and preparing the next question. This can take a few seconds on a busy AI model.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2 px-1 break-words-safe text-[11px] leading-relaxed text-ink-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-300" aria-hidden />
              <span className="min-w-0 break-words-safe">Audio is never stored by MockAI. Only the edited transcript is sent for scoring. Leaving this page or hiding the tab stops the microphone.</span>
            </div>
            <div ref={bottomRef} />
          </div>
        )}
      </main>

      <VoicePrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} onAccept={acceptPrivacy} />
    </div>
  )
}
