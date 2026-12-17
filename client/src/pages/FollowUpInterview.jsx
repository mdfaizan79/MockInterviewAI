import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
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
  const bottomRef = useRef(null)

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

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [session?.turns?.length, session?.current?.question])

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
      navigate(`/followup-interview/${created.id}`, { replace: true })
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
      <div className="min-h-screen bg-[#f7f7fb] dark:bg-[#0a0d1a] text-slate-900 dark:text-slate-100">
        <AppHeader title="AI Follow-up Interview" />
        <main className="max-w-5xl mx-auto px-4 py-8 sm:py-10">
          <div className="mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-400/20 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-3">
              <Brain className="w-3.5 h-3.5" /> Live AI interview
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">AI Follow-up Interview</h1>
            <p className="text-slate-600 dark:text-slate-400 mt-2 max-w-2xl">A chat-style interview that asks follow-ups based on your answers, like a real interviewer.</p>
          </div>

          <div className="grid lg:grid-cols-[1fr_0.9fr] gap-6">
            <div className="card p-5 sm:p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold mb-2">Technologies / topics</label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {technologies.map(t => (
                    <span key={t} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm bg-indigo-50 border border-indigo-200 text-indigo-800 dark:bg-indigo-900/20 dark:border-indigo-800/40 dark:text-indigo-200">
                      {t}
                      <button type="button" onClick={() => setTechnologies(prev => prev.filter(x => x !== t))} className="hover:opacity-70">×</button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input className="input-field" value={techInput} onChange={e => setTechInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTech(techInput) } }} placeholder="Add a technology..." />
                  <Button type="button" variant="secondary" onClick={() => addTech(techInput)}>Add</Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {SUGGESTED.filter(s => !technologies.includes(s)).slice(0, 7).map(s => (
                    <button key={s} type="button" onClick={() => addTech(s)} className="px-2.5 py-1 rounded-full text-xs bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/10">{s}</button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold mb-2">Level</label>
                  <select className="input-field" value={level} onChange={e => setLevel(e.target.value)}>
                    {LEVELS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold mb-2">Main questions</label>
                  <select className="input-field" value={questionCount} onChange={e => setQuestionCount(Number(e.target.value))}>
                    {[5,6,7,8].map(n => <option key={n} value={n}>{n} questions</option>)}
                  </select>
                </div>
              </div>

              {error && <div className="rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-300 flex gap-2"><AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /><span>{error}</span></div>}

              <Button onClick={start} loading={starting} disabled={starting || technologies.length === 0} className="w-full" size="lg">
                {starting ? 'Starting interview…' : <><Play className="w-4 h-4" /> Start AI follow-up interview</>}
              </Button>
            </div>

            <div className="card p-5 sm:p-6">
              <h2 className="font-display text-xl font-bold mb-4">How it works</h2>
              <div className="space-y-4 text-sm text-slate-600 dark:text-slate-400">
                {[
                  ['One question at a time', 'You answer in chat. The AI may ask up to 2 follow-ups based on what you said.'],
                  ['Stuck? Get a hint', 'If stuck, get a hint without revealing the answer. Use it and move on when you are ready.'],
                  ['Resume anytime', 'Every turn is saved. Refreshing the page resumes where you left off.'],
                  ['Final report', 'Get accuracy, depth, clarity (out of 10), per-question feedback, better sample answers, and topics to study.'],
                ].map(([t,d]) => (
                  <div key={t}><p className="font-semibold text-slate-800 dark:text-slate-100">{t}</p><p className="mt-0.5">{d}</p></div>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f7f7fb] dark:bg-[#0a0d1a] text-slate-900 dark:text-slate-100">
      <AppHeader title="AI Follow-up Interview" />
      <main className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
        {loading ? (
          <div className="card p-8 text-center text-slate-500"><Loader2 className="w-6 h-6 animate-spin mx-auto mb-3" />Loading interview...</div>
        ) : !session ? (
          <div className="card p-8 text-center">
            <p className="text-red-600 dark:text-red-400 mb-4">{error || 'Interview not found.'}</p>
            <Button onClick={() => navigate('/followup-interview')}>Start a new interview</Button>
          </div>
        ) : (
          <>
            <div className="card p-4 sm:p-5 mb-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{session.technologies?.join(', ')} <span className="text-slate-400 font-normal">• {session.level}</span></p>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Main question {Math.min(session.progress?.currentMain || 1, session.totalMain || 0)} of {session.totalMain} • {session.progress?.answeredTurns || 0} turns saved</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-32 sm:w-48 h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${progressPct}%` }} />
                  </div>
                  {session.status !== 'completed' && (
                    <Button variant="secondary" onClick={endInterview} loading={ending} disabled={ending || sending}>
                      <Square className="w-4 h-4" /> End
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-[1fr_0.95fr] gap-6">
              <div className="space-y-4">
                <div className="card p-5 sm:p-6">
                  <h2 className="font-display text-lg font-bold mb-4 flex items-center gap-2"><MessageSquare className="w-5 h-5 text-indigo-500" /> Interview chat</h2>
                  <div className="space-y-4 max-h-[52vh] overflow-y-auto pr-1">
                    {transcript.map((t, i) => (
                      <div key={i} className="space-y-2">
                        <div className="flex justify-start">
                          <div className="max-w-[92%] rounded-2xl rounded-tl-md bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 px-4 py-3">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400 mb-1">{t.kind === 'followup' ? 'Follow-up' : 'Main question'}</p>
                            <p className="text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap">{t.question}</p>
                          </div>
                        </div>
                        <div className="flex justify-end">
                          <div className="max-w-[92%] rounded-2xl rounded-tr-md bg-indigo-600 text-white px-4 py-3">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-200 mb-1">You{t.hintUsed ? ' (hint used)' : ''}{t.skipped ? ' (moved on)' : ''}</p>
                            <p className="text-sm whitespace-pre-wrap">{t.answer || (t.skipped ? 'I got stuck and moved on.' : '')}</p>
                          </div>
                        </div>
                      </div>
                    ))}

                    {session.status !== 'completed' && current?.question && (
                      <div className="flex justify-start">
                        <div className="max-w-[92%] rounded-2xl rounded-tl-md bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 px-4 py-3">
                          <p className="text-[11px] font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-400 mb-1">{current.kind === 'followup' ? 'Follow-up' : 'Main question'}</p>
                          <p className="text-sm text-slate-900 dark:text-slate-100 whitespace-pre-wrap">{current.question}</p>
                        </div>
                      </div>
                    )}
                    <div ref={bottomRef} />
                  </div>
                </div>

                {session.status !== 'completed' ? (
                  <div className="card p-5 sm:p-6">
                    <label className="block text-sm font-semibold mb-2">Your answer</label>
                    <textarea className="input-field min-h-[140px] resize-y" value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Answer clearly. If you don't know, explain your thinking..." />
                    {hint && (
                      <div className="mt-3 rounded-xl border border-amber-200 dark:border-amber-800/30 bg-amber-50 dark:bg-amber-900/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
                        <span className="font-semibold">Hint:</span> {hint}
                      </div>
                    )}
                    {error && <div className="mt-3 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</div>}
                    {notice && <div className="mt-3 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50 dark:bg-emerald-900/20 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">{notice}</div>}
                    <div className="mt-4 flex flex-wrap gap-3">
                      <Button onClick={() => submitAnswer()} loading={sending} disabled={sending || ending}><Send className="w-4 h-4" /> Submit answer</Button>
                      <Button variant="secondary" onClick={requestHint} loading={hintLoading} disabled={hintLoading || sending || ending}><Lightbulb className="w-4 h-4" /> Get hint</Button>
                      {hint && <Button variant="secondary" onClick={() => submitAnswer({ skip: true, hintUsed: true })} disabled={sending || ending}>Use hint & move on</Button>}
                    </div>
                    <p className="text-xs text-slate-400 mt-3">The interview won't reveal full answers until the final report.</p>
                  </div>
                ) : (
                  <div className="card p-5 sm:p-6">
                    <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300 font-semibold"><CheckCircle2 className="w-5 h-5" /> Interview completed</div>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">Your report is ready below. You can start a new interview anytime.</p>
                    <div className="mt-4"><Button variant="secondary" onClick={() => navigate('/followup-interview')}><RotateCcw className="w-4 h-4" /> Start new interview</Button></div>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {report ? (
                  <>
                    <div className="card p-5 sm:p-6">
                      <h2 className="font-display text-xl font-bold mb-4">Final report</h2>
                      <div className="grid grid-cols-3 gap-3 mb-4">
                        {[['Accuracy', report.accuracy], ['Depth', report.depth], ['Clarity', report.clarity]].map(([label, val]) => (
                          <div key={label} className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 p-4 text-center">
                            <p className={`text-2xl font-bold ${scoreTone(val)}`}>{val}<span className="text-sm text-slate-400">/10</span></p>
                            <p className="text-xs text-slate-500 mt-1">{label}</p>
                          </div>
                        ))}
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{report.overallFeedback}</p>
                    </div>

                    <div className="card p-5 sm:p-6">
                      <h3 className="font-display text-lg font-bold mb-3">Topics to study</h3>
                      <div className="flex flex-wrap gap-2">
                        {(report.topicsToStudy || []).length ? report.topicsToStudy.map((t, i) => (
                          <span key={i} className="px-3 py-1.5 rounded-full text-sm bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20">{t}</span>
                        )) : <p className="text-sm text-slate-500">No topics suggested.</p>}
                      </div>
                    </div>

                    <div className="space-y-4">
                      {(report.perQuestion || []).map((pq, i) => (
                        <div key={i} className="card p-5">
                          <p className="font-semibold text-slate-900 dark:text-white mb-2">Q{i + 1}. {pq.question}</p>
                          <div className="flex flex-wrap gap-2 text-xs mb-3">
                            <span className="px-2 py-1 rounded-full bg-slate-100 dark:bg-white/[0.06]">Accuracy: <strong>{pq.score?.accuracy}/10</strong></span>
                            <span className="px-2 py-1 rounded-full bg-slate-100 dark:bg-white/[0.06]">Depth: <strong>{pq.score?.depth}/10</strong></span>
                            <span className="px-2 py-1 rounded-full bg-slate-100 dark:bg-white/[0.06]">Clarity: <strong>{pq.score?.clarity}/10</strong></span>
                          </div>
                          <p className="text-sm text-slate-700 dark:text-slate-300"><span className="font-semibold">Feedback:</span> {pq.feedback}</p>
                          <div className="mt-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-900/10 border border-emerald-200/70 dark:border-emerald-800/30 p-3">
                            <p className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400 mb-1">Better sample answer</p>
                            <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{pq.betterAnswer}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="card p-5 sm:p-6">
                    <h3 className="font-display text-lg font-bold mb-2">Interview tips</h3>
                    <ul className="text-sm text-slate-600 dark:text-slate-400 space-y-2">
                      <li>• Answer the “why”, not just the “what”.</li>
                      <li>• Give a concrete example when possible.</li>
                      <li>• Mention trade-offs, edge cases, or scaling when relevant.</li>
                      <li>• If stuck, use a hint and move on — don’t bluff.</li>
                    </ul>
                    <div className="mt-4 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 p-4 text-sm text-slate-500 dark:text-slate-400">
                      <p className="font-semibold text-slate-800 dark:text-slate-100 mb-1">Saved automatically</p>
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
