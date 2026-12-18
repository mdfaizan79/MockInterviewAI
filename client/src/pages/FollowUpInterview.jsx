import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle, ArrowRight, Brain, CheckCircle2, Clock, Lightbulb,
  Loader2, MessageSquare, Play, Send, Square, RotateCcw,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Button from '../components/Button'
import { followUpAPI, messageFrom } from '../services/api'

const LEVELS = [
  { value: 'fresher', label: 'Fresher' },
  { value: 'junior', label: 'Junior' },
  { value: 'mid', label: 'Mid-level' },
  { value: 'senior', label: 'Senior' },
]

const SUGGESTED = ['JavaScript', 'React', 'Node.js', 'Python', 'SQL', 'MongoDB', 'DSA', 'System Design', 'Java', 'TypeScript']

function scoreTone(n) {
  if (n >= 8) return 'text-emerald-600 dark:text-emerald-400'
  if (n >= 5) return 'text-amber-600 dark:text-amber-400'
  return 'text-rose-600 dark:text-rose-400'
}

export default function FollowUpInterview() {
  const { id } = useParams()
  const navigate = useNavigate()
  const chatRef = useRef(null)
  const composerRef = useRef(null)
  const reduce = useReducedMotion()

  // setup
  const [techInput, setTechInput] = useState('')
  const [technologies, setTechnologies] = useState(['JavaScript'])
  const [level, setLevel] = useState('junior')
  const [questionCount, setQuestionCount] = useState(5)
  const [starting, setStarting] = useState(false)

  // session
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(Boolean(id))
  const [answer, setAnswer] = useState('')
  const [sending, setSending] = useState(false)
  const [ending, setEnding] = useState(false)
  const [hintLoading, setHintLoading] = useState(false)
  const [hint, setHint] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = async (sessionId) => {
    setLoading(true); setError('')
    try {
      const { data } = await followUpAPI.get(sessionId)
      setSession(data?.data || null)
    } catch (e) {
      setError(messageFrom(e, 'Could not load this interview.'))
    } finally { setLoading(false) }
  }

  useEffect(() => { if (id) load(id) }, [id])

  useEffect(() => {
    const el = chatRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' })
  }, [session?.turns?.length, session?.current?.question, reduce])

  // Keep the focused composer (and its Send button) above an on-screen keyboard.
  // Android resizes the viewport/dvh, iOS shrinks visualViewport; in both cases
  // the sticky composer can be clamped by its column when the viewport is short.
  useEffect(() => {
    let timer
    const ensureVisible = () => {
      const composer = composerRef.current
      const active = document.activeElement
      if (!composer || !active || !composer.contains(active)) return
      const vv = window.visualViewport
      const viewHeight = vv ? vv.height : window.innerHeight
      const viewTop = vv ? vv.offsetTop : 0
      const rect = composer.getBoundingClientRect()
      if (rect.bottom > viewTop + viewHeight - 4) {
        composer.parentElement?.scrollIntoView({ block: 'end', behavior: 'auto' })
      }
    }
    const schedule = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(ensureVisible, 80)
    }
    const onFocusIn = (event) => { if (event.target?.id === 'followup-answer') ensureVisible() }
    document.addEventListener('focusin', onFocusIn)
    window.addEventListener('resize', schedule)
    window.visualViewport?.addEventListener('resize', schedule)
    window.visualViewport?.addEventListener('scroll', schedule)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('focusin', onFocusIn)
      window.removeEventListener('resize', schedule)
      window.visualViewport?.removeEventListener('resize', schedule)
      window.visualViewport?.removeEventListener('scroll', schedule)
    }
  }, [])

  const addTech = (value) => {
    const v = String(value || '').trim()
    if (!v) return
    setTechnologies(prev => prev.some(t => t.toLowerCase() === v.toLowerCase()) ? prev : [...prev, v].slice(0, 8))
    setTechInput('')
  }

  const start = async () => {
    if (!technologies.length) { setError('Pick at least one technology.'); return }
    setStarting(true); setError('')
    try {
      const { data } = await followUpAPI.start({ technologies, level, questionCount })
      const created = data?.data
      if (!created?.id) throw new Error('Interview was not created.')
      navigate(`/followup/${created.id}`, { replace: true })
      setSession(created)
    } catch (e) {
      setError(messageFrom(e, 'Could not start the AI follow-up interview.'))
    } finally { setStarting(false) }
  }

  const submitAnswer = async ({ skip = false, hintUsed = false } = {}) => {
    if (!session?.id || !session.current) return
    const text = answer.trim()
    if (!skip && !text) { setError('Type an answer, or use a hint and move on.'); return }
    setSending(true); setError(''); setNotice('')
    try {
      const { data } = await followUpAPI.answer(session.id, { answer: text, skip, hintUsed })
      setSession(data?.data || null)
      setAnswer('')
      setHint('')
    } catch (e) {
      setError(messageFrom(e, 'Could not submit your answer.'))
    } finally { setSending(false) }
  }

  const requestHint = async () => {
    if (!session?.id) return
    setHintLoading(true); setError('')
    try {
      const { data } = await followUpAPI.hint(session.id)
      setHint(data?.data?.hint || 'Think about the key concept and explain your reasoning.')
      setNotice('Hint ready. You can use it and move on if you are stuck.')
    } catch (e) {
      setError(messageFrom(e, 'Could not get a hint.'))
    } finally { setHintLoading(false) }
  }

  const endInterview = async () => {
    if (!session?.id) return
    if (!window.confirm('End this interview and generate your report?')) return
    setEnding(true); setError('')
    try {
      const { data } = await followUpAPI.end(session.id)
      setSession(data?.data || null)
      setHint(''); setAnswer('')
    } catch (e) {
      setError(messageFrom(e, 'Could not end the interview.'))
    } finally { setEnding(false) }
  }

  const report = session?.report
  const current = session?.current
  const progressPct = session ? Math.round(((session.progress?.answeredMain || 0) / Math.max(1, session.totalMain || 1)) * 100) : 0

  const transcript = useMemo(() => session?.turns || [], [session])

  if (!id && !session) {
    return (
      <div className="min-h-dvh bg-[#f7f7fb] dark:bg-[#0a0d1a] text-slate-900 dark:text-slate-100">
        <AppHeader title="AI Follow-up Interview" />
        <main className="mx-auto max-w-5xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:pt-8 lg:pb-10">
          <div className="mb-8">
            <div className="mb-3 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-indigo-200/60 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Brain className="h-3.5 w-3.5 shrink-0" aria-hidden /> Live AI interview
            </div>
            <h1 className="break-words-safe font-display text-2xl font-bold tracking-tight xs:text-3xl sm:text-4xl">AI Follow-up Interview</h1>
            <p className="mt-2 max-w-2xl break-words-safe text-sm text-slate-600 dark:text-slate-400 sm:text-base">A chat-style interview that asks follow-ups based on your answers, like a real interviewer.</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
            <div className="card min-w-0 space-y-5 p-4 xs:p-5 sm:p-6">
              <div>
                <label className="block text-sm font-semibold mb-2">Technologies / topics</label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {technologies.map(t => (
                    <span key={t} className="inline-flex min-h-11 max-w-full items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 pl-3 text-sm text-indigo-800 dark:border-indigo-800/40 dark:bg-indigo-900/20 dark:text-indigo-200">
                      <span className="min-w-0 break-words-safe">{t}</span>
                      <button type="button" aria-label={`Remove ${t}`} onClick={() => setTechnologies(prev => prev.filter(x => x !== t))} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base transition hover:bg-indigo-100 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-indigo-800/40">×</button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input className="input-field min-w-0 flex-1" autoComplete="off" enterKeyHint="done" value={techInput} onChange={e => setTechInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTech(techInput) } }} placeholder="Add a technology..." />
                  <Button type="button" variant="secondary" className="shrink-0" onClick={() => addTech(techInput)} aria-label="Add technology">Add</Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {SUGGESTED.filter(s => !technologies.includes(s)).slice(0, 7).map(s => (
                    <button key={s} type="button" onClick={() => addTech(s)} className="inline-flex min-h-11 max-w-full items-center rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:bg-indigo-500/10">{s}</button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 xs:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold mb-2">Level</label>
                  <select className="input-field" autoComplete="off" value={level} onChange={e => setLevel(e.target.value)}>
                    {LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Main questions</label>
                  <select className="input-field" autoComplete="off" value={questionCount} onChange={e => setQuestionCount(Number(e.target.value))}>
                    {[5,6,7,8].map(n => <option key={n} value={n}>{n} questions</option>)}
                  </select>
                </div>
              </div>

              {error && <div className="flex min-w-0 gap-2 break-words-safe rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span className="min-w-0 break-words-safe">{error}</span></div>}

              <Button onClick={start} loading={starting} disabled={starting || technologies.length === 0} className="w-full" size="lg">
                {starting ? 'Starting interview…' : <><Play className="w-4 h-4" /> Start AI follow-up interview</>}
              </Button>
            </div>

            <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
              <h2 className="mb-4 break-words-safe font-display text-lg font-bold xs:text-xl">How it works</h2>
              <div className="space-y-4 text-sm text-slate-600 dark:text-slate-400">
                {[
                  ['One question at a time', 'You answer in chat. The AI may ask up to 2 follow-ups based on what you said.'],
                  ['Stuck? Get a hint', 'If stuck, get a hint without revealing the answer. Use it and move on when you are ready.'],
                  ['Resume anytime', 'Every turn is saved. Refreshing the page resumes where you left off.'],
                  ['Final report', 'Get accuracy, depth, clarity (out of 10), per-question feedback, better sample answers, and topics to study.'],
                ].map(([t,d]) => (
                  <div key={t} className="min-w-0"><p className="break-words-safe font-semibold text-slate-800 dark:text-slate-100">{t}</p><p className="mt-0.5 break-words-safe">{d}</p></div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-[#f7f7fb] dark:bg-[#0a0d1a] text-slate-900 dark:text-slate-100">
      <AppHeader title="AI Follow-up Interview" />
      <main className="mx-auto max-w-5xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:pt-8 lg:pb-10">
        {loading ? (
          <div className="card p-6 text-center text-slate-500 xs:p-8"><Loader2 className="mx-auto mb-3 h-6 w-6 animate-spin motion-reduce:animate-none" aria-hidden />Loading interview...</div>
        ) : !session ? (
          <div className="card p-6 text-center xs:p-8">
            <p className="mb-4 break-words-safe text-red-600 dark:text-red-400">{error || 'Interview not found.'}</p>
            <Button onClick={() => navigate('/followup')} className="w-full xs:w-auto">Start a new interview</Button>
          </div>
        ) : (
          <>
            <div className="card mb-5 min-w-0 p-4 sm:p-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <p className="break-words-safe font-semibold text-slate-900 dark:text-white">{session.technologies?.join(', ')} <span className="font-normal text-slate-400">• {session.level}</span></p>
                  <p className="mt-1 break-words-safe text-sm text-slate-500 dark:text-slate-400">Main question {Math.min(session.progress?.currentMain || 1, session.totalMain || 0)} of {session.totalMain} • {session.progress?.answeredTurns || 0} turns saved</p>
                </div>
                <div className="flex min-w-0 items-center gap-3">
                  <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 sm:w-48 sm:flex-none">
                    <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${progressPct}%` }} />
                  </div>
                  {session.status !== 'completed' && (
                    <Button variant="secondary" onClick={endInterview} loading={ending} disabled={ending || sending}>
                      <Square className="w-4 h-4" /> End
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
              <div className="min-w-0 space-y-4">
                <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                  <h2 className="mb-4 flex flex-wrap items-center gap-2 break-words-safe font-display text-base font-bold xs:text-lg"><MessageSquare className="h-5 w-5 shrink-0 text-indigo-500" aria-hidden /> Interview chat</h2>
                  <div ref={chatRef} className="max-h-[48dvh] space-y-4 overflow-y-auto overscroll-contain pr-1 lg:max-h-[52vh]">
                    {transcript.map((t, i) => (
                      <div key={i} className="space-y-2">
                        <div className="flex justify-start">
                          <div className="min-w-0 max-w-[92%] rounded-2xl rounded-tl-md border border-slate-200 bg-slate-100 px-4 py-3 dark:border-white/10 dark:bg-white/[0.06]">
                            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">{t.kind === 'followup' ? 'Follow-up' : 'Main question'}</p>
                            <p className="break-words-safe whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-100">{t.question}</p>
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <div className="min-w-0 max-w-[92%] rounded-2xl rounded-tr-md bg-indigo-600 px-4 py-3 text-white">
                            <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-indigo-200">You{t.hintUsed ? ' (hint used)' : ''}{t.skipped ? ' (moved on)' : ''}</p>
                            <p className="break-words-safe whitespace-pre-wrap text-sm">{t.answer || (t.skipped ? 'I got stuck and moved on.' : '')}</p>
                          </div>
                        </div>
                      </div>
                    ))}

                    {session.status !== 'completed' && current?.question && (
                      <div className="flex justify-start">
                        <div className="min-w-0 max-w-[92%] rounded-2xl rounded-tl-md border border-indigo-200 bg-indigo-50 px-4 py-3 dark:border-indigo-500/20 dark:bg-indigo-500/10">
                          <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">{current.kind === 'followup' ? 'Follow-up' : 'Main question'}</p>
                          <p className="break-words-safe whitespace-pre-wrap text-sm text-slate-900 dark:text-slate-100">{current.question}</p>
                        </div>
                      </div>
                    )}
                                      </div>
                </div>

                {session.status !== 'completed' ? (
                  <div ref={composerRef} className="card sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 min-w-0 p-4 xs:p-5 sm:p-6 lg:static lg:bottom-auto">
                    <label htmlFor="followup-answer" className="mb-2 block text-sm font-semibold">Your answer</label>
                    <textarea id="followup-answer" rows={5} autoComplete="off" enterKeyHint="done" className="input-field min-h-[140px] resize-y break-words-safe" value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Answer clearly. If you don't know, explain your thinking..." />
                    {hint && (
                      <div className="mt-3 break-words-safe rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/10 dark:text-amber-200">
                        <span className="font-semibold">Hint:</span> {hint}
                      </div>
                    )}
                    {error && <div role="alert" className="mt-3 break-words-safe rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300">{error}</div>}
                    {notice && <div className="mt-3 break-words-safe rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-300">{notice}</div>}
                    <div className="mt-4 flex flex-col flex-wrap gap-2 xs:flex-row xs:gap-3">
                      <Button onClick={() => submitAnswer()} loading={sending} disabled={sending || ending} className="w-full xs:w-auto"><Send className="h-4 w-4 shrink-0" aria-hidden /> Submit answer</Button>
                      <Button variant="secondary" onClick={requestHint} loading={hintLoading} disabled={hintLoading || sending || ending} className="w-full xs:w-auto"><Lightbulb className="h-4 w-4 shrink-0" aria-hidden /> Get hint</Button>
                      {hint && <Button variant="secondary" onClick={() => submitAnswer({ skip: true, hintUsed: true })} disabled={sending || ending} className="w-full xs:w-auto">Use hint & move on</Button>}
                    </div>
                    <p className="mt-3 break-words-safe text-xs text-slate-400">The interview won't reveal full answers until the final report.</p>
                  </div>
                ) : (
                  <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                    <div className="flex flex-wrap items-center gap-2 font-semibold text-emerald-700 dark:text-emerald-300"><CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> Interview completed</div>
                    <p className="mt-2 break-words-safe text-sm text-slate-500 dark:text-slate-400">Your report is ready below. You can start a new interview anytime.</p>
                    <div className="mt-4"><Button variant="secondary" onClick={() => navigate('/followup')} className="w-full xs:w-auto"><RotateCcw className="h-4 w-4 shrink-0" aria-hidden /> Start new interview</Button></div>
                  </div>
                )}
              </div>

              <div className="min-w-0 space-y-4">
                {report ? (
                  <>
                    <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                      <h2 className="mb-4 break-words-safe font-display text-lg font-bold xs:text-xl">Final report</h2>
                      <div className="mb-4 grid grid-cols-1 gap-3 xs:grid-cols-3">
                        {[['Accuracy', report.accuracy], ['Depth', report.depth], ['Clarity', report.clarity]].map(([label, val]) => (
                          <div key={label} className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-white/10 dark:bg-white/[0.03]">
                            <p className={`break-words-safe text-2xl font-bold ${scoreTone(val)}`}>{val}<span className="text-sm text-slate-400">/10</span></p>
                            <p className="mt-1 text-xs text-slate-500">{label}</p>
                          </div>
                        ))}
                      </div>
                      <p className="break-words-safe whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-300">{report.overallFeedback}</p>
                    </div>

                    <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                      <h3 className="mb-3 break-words-safe font-display text-base font-bold xs:text-lg">Topics to study</h3>
                      <div className="flex flex-wrap gap-2">
                        {(report.topicsToStudy || []).length ? report.topicsToStudy.map((t, i) => (
                          <span key={i} className="inline-flex min-h-11 max-w-full items-center break-words-safe rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">{t}</span>
                        )) : <p className="text-sm text-slate-500">No topics suggested.</p>}
                      </div>
                    </div>

                    <div className="min-w-0 space-y-4">
                      {(report.perQuestion || []).map((pq, i) => (
                        <div key={i} className="card min-w-0 p-4 xs:p-5">
                          <p className="mb-2 break-words-safe font-semibold text-slate-900 dark:text-white">Q{i + 1}. {pq.question}</p>
                          <div className="flex flex-wrap gap-2 text-xs mb-3">
                            <span className="inline-flex min-h-11 items-center rounded-full bg-slate-100 px-3 py-1 dark:bg-white/[0.06]">Accuracy: <strong>{pq.score?.accuracy}/10</strong></span>
                            <span className="inline-flex min-h-11 items-center rounded-full bg-slate-100 px-3 py-1 dark:bg-white/[0.06]">Depth: <strong>{pq.score?.depth}/10</strong></span>
                            <span className="inline-flex min-h-11 items-center rounded-full bg-slate-100 px-3 py-1 dark:bg-white/[0.06]">Clarity: <strong>{pq.score?.clarity}/10</strong></span>
                          </div>
                          <p className="break-words-safe text-sm text-slate-700 dark:text-slate-300"><span className="font-semibold">Feedback:</span> {pq.feedback}</p>
                          <div className="mt-3 rounded-xl border border-emerald-200/70 bg-emerald-50/70 p-3 dark:border-emerald-800/30 dark:bg-emerald-900/10">
                            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">Better sample answer</p>
                            <p className="break-words-safe whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{pq.betterAnswer}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                    <h3 className="mb-2 break-words-safe font-display text-base font-bold xs:text-lg">Interview tips</h3>
                    <ul className="space-y-2 break-words-safe text-sm text-slate-600 dark:text-slate-400">
                      <li>• Answer the “why”, not just the “what”.</li>
                      <li>• Give a concrete example when possible.</li>
                      <li>• Mention trade-offs, edge cases, or scaling when relevant.</li>
                      <li>• If stuck, use a hint and move on — don’t bluff.</li>
                    </ul>
                    <div className="mt-4 break-words-safe rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
                      <p className="mb-1 font-semibold text-slate-800 dark:text-slate-100">Saved automatically</p>
                      <p>Each turn is saved on the server. Refresh this page to resume.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  )
}
