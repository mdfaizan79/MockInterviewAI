import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle, Briefcase, CheckCircle2, Loader2, MessageSquare, RefreshCw,
  Sparkles, Star, UserCircle2,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Button from '../components/Button'
import { hrAPI, profileAPI, messageFrom } from '../services/api'

const QUESTIONS = [
  { id: 'intro', label: 'Self-introduction', prompt: 'Introduce yourself professionally.', tip: 'Keep it structured: present, key skills/projects, why this role.' },
  { id: 'strengths', label: 'Strengths', prompt: 'What are your key strengths?', tip: 'Pick 2-3 strengths relevant to the role and support with examples.' },
  { id: 'weaknesses', label: 'Weaknesses', prompt: 'What is a weakness you are working on?', tip: 'Be honest, show self-awareness, and explain what you are doing to improve.' },
  { id: 'conflict', label: 'Conflict', prompt: 'Tell me about a time you handled a conflict.', tip: 'Use STAR: Situation, Task, Action, Result. Focus on your actions.', star: true },
  { id: 'failure', label: 'Failure', prompt: 'Tell me about a failure and what you learned.', tip: 'Use STAR. Own the mistake and show the lesson/result.', star: true },
  { id: 'goals', label: 'Career goals', prompt: 'Where do you see yourself in the next few years?', tip: 'Be realistic and connect growth to the target role.' },
  { id: 'salary', label: 'Salary', prompt: 'What are your salary expectations?', tip: 'Give a thoughtful range or flexible, researched answer based on role/level.' },
]

const scoreTone = (n) => n >= 75 ? 'text-emerald-600 dark:text-emerald-400' : n >= 55 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'
const badgeTone = (v) => v === 'Present' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300' : v === 'Partially present' ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-900/20 dark:text-rose-300'

function Metric({ label, value }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-white/[0.03]">
      <p className="mb-1 break-words-safe text-xs text-slate-500">{label}</p>
      <p className={`break-words-safe text-lg font-bold ${scoreTone(value)}`}>{value}/100</p>
    </div>
  )
}

export default function HRRound() {
  const [level, setLevel] = useState('fresher')
  const [targetRole, setTargetRole] = useState('')
  const [activeId, setActiveId] = useState(QUESTIONS[0].id)
  const [answers, setAnswers] = useState(() => Object.fromEntries(QUESTIONS.map(q => [q.id, ''])))
  const [attemptsByQuestion, setAttemptsByQuestion] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    (async () => {
      try {
        const { data } = await profileAPI.get()
        const role = data?.user?.targetRole || data?.user?.savedResume?.experience || ''
        if (data?.user?.targetRole) setTargetRole(data.user.targetRole)
      } catch {}
    })()
  }, [])

  const active = QUESTIONS.find(q => q.id === activeId)
  const attempts = attemptsByQuestion[activeId] || []
  const latest = attempts[attempts.length - 1]
  const previous = attempts[attempts.length - 2]

  const submit = async () => {
    const answer = String(answers[activeId] || '').trim()
    if (answer.length < 20) { setError('Please write a fuller answer before getting feedback.'); return }
    setLoading(true); setError(''); setNotice('')
    try {
      const { data } = await hrAPI.evaluate({
        questionId: activeId,
        answer,
        level,
        targetRole: targetRole.trim() || 'Software Developer',
      })
      const feedback = data?.data
      setAttemptsByQuestion(prev => ({
        ...prev,
        [activeId]: [...(prev[activeId] || []), { answer, feedback, at: new Date().toISOString() }],
      }))
      setNotice('Feedback ready. You can retry and compare attempts.')
    } catch (e) {
      setError(messageFrom(e, 'Could not evaluate your answer.'))
    } finally { setLoading(false) }
  }

  const retry = () => {
    setNotice('Edit your answer and submit again to compare attempts.')
    setError('')
  }

  const useImprovedAsDraft = () => {
    if (!latest?.feedback?.improvedVersion) return
    setAnswers(prev => ({ ...prev, [activeId]: latest.feedback.improvedVersion }))
    setNotice('Improved version loaded into the editor. Review it and make sure every fact is yours.')
  }

  return (
    <div className="min-h-dvh bg-[#f7f7fb] dark:bg-[#0a0d1a] text-slate-900 dark:text-slate-100">
      <AppHeader title="HR Round" />
      <main className="mx-auto max-w-6xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:pt-8 lg:pb-10">
        <div className="mb-8">
          <div className="mb-3 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-indigo-200/60 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300">
            <UserCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden /> HR interview practice
          </div>
          <h1 className="break-words-safe font-display text-2xl font-bold tracking-tight xs:text-3xl sm:text-4xl">HR Round</h1>
          <p className="mt-2 max-w-2xl break-words-safe text-sm text-slate-600 dark:text-slate-400 sm:text-base">Practice common HR answers, get structured feedback, and improve without inventing fake experience.</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card min-w-0 space-y-5 p-4 xs:p-5 sm:p-6">
            <div>
              <label className="block text-sm font-semibold mb-2">Experience level</label>
              <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
                {['fresher', 'experienced'].map(v => (
                  <button key={v} type="button" onClick={() => setLevel(v)} aria-pressed={level === v} className={`min-h-11 min-w-0 rounded-xl border px-4 py-3 text-sm font-semibold capitalize ${level===v ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white/70 text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'}`}>{v}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Target role</label>
              <input className="input-field" autoComplete="organization-title" enterKeyHint="done" value={targetRole} onChange={e => setTargetRole(e.target.value)} placeholder="e.g. Frontend Developer" />
            </div>
            <div>
              <p className="text-sm font-semibold mb-3">Questions</p>
              <div className="space-y-2">
                {QUESTIONS.map(q => {
                  const count = (attemptsByQuestion[q.id] || []).length
                  const active = q.id === activeId
                  return (
                    <button key={q.id} type="button" onClick={() => { setActiveId(q.id); setError(''); setNotice('') }}
                      className={`min-h-11 w-full min-w-0 rounded-xl border px-4 py-3 text-left transition-all ${active ? 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-500/30 dark:bg-indigo-500/10' : 'border-slate-200 bg-slate-50/60 dark:border-white/10 dark:bg-white/[0.02]'}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 break-words-safe font-medium text-slate-900 dark:text-white">{q.label}</span>
                        <div className="flex shrink-0 items-center gap-2">
                          {q.star && <span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">STAR</span>}
                          {count > 0 && <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">{count} try</span>}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card min-w-0 p-4 xs:p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Question</p>
                <h2 className="break-words-safe font-display text-xl font-bold xs:text-2xl">{active.label}</h2>
                <p className="mt-2 break-words-safe text-sm text-slate-600 dark:text-slate-400 sm:text-base">{active.prompt}</p>
              </div>
              {active.star && <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 dark:border-amber-800/30 dark:bg-amber-900/20 dark:text-amber-300">STAR checked</span>}
            </div>
            <div className="mb-4 break-words-safe rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-400">
              <span className="font-semibold text-slate-800 dark:text-slate-100">Tip: </span>{active.tip}
            </div>
            <label htmlFor="hr-answer" className="mb-2 block text-sm font-semibold">Your answer</label>
            <textarea id="hr-answer" rows={8} autoComplete="off" enterKeyHint="done" className="input-field min-h-[180px] resize-y break-words-safe" value={answers[activeId]} onChange={e => setAnswers(prev => ({ ...prev, [activeId]: e.target.value }))} placeholder="Write your answer here..." />
            <div className="mt-4 flex flex-col flex-wrap gap-2 xs:flex-row xs:gap-3">
              <Button onClick={submit} loading={loading} disabled={loading} className="w-full xs:w-auto"><Sparkles className="h-4 w-4 shrink-0" aria-hidden /> {attempts.length ? 'Submit retry' : 'Get feedback'}</Button>
              {attempts.length > 0 && <Button variant="secondary" onClick={retry} className="w-full xs:w-auto"><RefreshCw className="h-4 w-4 shrink-0" aria-hidden /> Retry this question</Button>}
              {latest?.feedback?.improvedVersion && <Button variant="secondary" onClick={useImprovedAsDraft} className="w-full xs:w-auto"><MessageSquare className="h-4 w-4 shrink-0" aria-hidden /> Use improved draft</Button>}
            </div>
            {error && <div role="alert" className="mt-4 flex min-w-0 gap-2 break-words-safe rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span className="min-w-0 break-words-safe">{error}</span></div>}
            {notice && <div role="status" className="mt-4 flex min-w-0 gap-2 break-words-safe rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-300"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span className="min-w-0 break-words-safe">{notice}</span></div>}
          </motion.div>
        </div>

        {latest && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-8 min-w-0 space-y-6">
            <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
              <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h2 className="break-words-safe font-display text-xl font-bold xs:text-2xl">Feedback</h2>
                  <p className="mt-1 break-words-safe text-sm text-slate-500 dark:text-slate-400">{active.label} • Attempt {attempts.length} • {level} • {targetRole || 'Software Developer'}</p>
                </div>
                <div className="shrink-0 rounded-2xl border border-indigo-200 bg-indigo-50 px-5 py-4 text-center dark:border-indigo-500/20 dark:bg-indigo-500/10">
                  <p className={`text-3xl font-bold ${scoreTone(latest.feedback.overallScore)}`}>{latest.feedback.overallScore}</p>
                  <p className="mt-1 text-xs text-slate-500">Overall / 100</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 md:grid-cols-4">
                <Metric label="Structure" value={latest.feedback.scores?.structure || 0} />
                <Metric label="Relevance" value={latest.feedback.scores?.relevance || 0} />
                <Metric label="Clarity" value={latest.feedback.scores?.clarity || 0} />
                <Metric label="Length" value={latest.feedback.scores?.length || 0} />
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="mb-2 font-semibold">Length</p>
                  <p className="break-words-safe text-sm text-slate-700 dark:text-slate-300"><span className="font-medium">{latest.feedback.length?.verdict}</span> ({latest.feedback.length?.words} words). {latest.feedback.length?.comment}</p>
                </div>
                <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="mb-2 font-semibold">Most important fixes</p>
                  <ul className="space-y-1 break-words-safe text-sm text-slate-700 dark:text-slate-300">
                    {(latest.feedback.improvements || []).slice(0,3).map((item, i) => <li key={i}>• {item}</li>)}
                  </ul>
                </div>
              </div>

              {latest.feedback.star && (
                <div className="mt-5 min-w-0 rounded-2xl border border-amber-200 bg-amber-50/60 p-4 dark:border-amber-800/30 dark:bg-amber-900/10">
                  <p className="mb-3 break-words-safe font-semibold text-amber-900 dark:text-amber-200">STAR check</p>
                  <div className="mb-3 flex flex-wrap gap-2">
                    {Object.entries({ Situation: latest.feedback.star.situation, Task: latest.feedback.star.task, Action: latest.feedback.star.action, Result: latest.feedback.star.result }).map(([k,v]) => (
                      <span key={k} className={`inline-flex min-h-11 max-w-full items-center break-words-safe rounded-full px-3 py-1.5 text-xs font-semibold ${badgeTone(v)}`}>{k}: {v}</span>
                    ))}
                  </div>
                  <p className="break-words-safe text-sm text-amber-800 dark:text-amber-200">{latest.feedback.star.feedback}</p>
                </div>
              )}
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                <h3 className="mb-3 break-words-safe font-display text-base font-bold xs:text-lg">Strengths</h3>
                <ul className="space-y-2 break-words-safe text-sm text-slate-700 dark:text-slate-300">
                  {(latest.feedback.strengths || []).map((s,i)=><li key={i} className="flex min-w-0 gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden /><span className="min-w-0 break-words-safe">{s}</span></li>)}
                </ul>
              </div>
              <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                <h3 className="mb-3 break-words-safe font-display text-base font-bold xs:text-lg">Improved version (uses only your facts)</h3>
                <p className="break-words-safe whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">{latest.feedback.improvedVersion}</p>
                <p className="mt-3 break-words-safe text-xs text-slate-400">Review before using. Placeholders like [add result] mean you should fill in your real detail.</p>
              </div>
            </div>

            {previous && (
              <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                <h3 className="mb-4 break-words-safe font-display text-base font-bold xs:text-lg">Compare attempts</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  {[previous, latest].map((attempt, idx) => {
                    const label = idx === 0 ? `Previous (Attempt ${attempts.length - 1})` : `Latest (Attempt ${attempts.length})`
                    return (
                      <div key={label} className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <p className="min-w-0 break-words-safe font-semibold text-slate-900 dark:text-white">{label}</p>
                          <span className={`shrink-0 text-sm font-bold ${scoreTone(attempt.feedback.overallScore)}`}>{attempt.feedback.overallScore}/100</span>
                        </div>
                        <p className="text-xs text-slate-500 mb-2">Your answer</p>
                        <p className="break-words-safe whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{attempt.answer}</p>
                        <div className="mt-3 grid grid-cols-1 gap-2 text-xs xs:grid-cols-2">
                          <div className="rounded-lg bg-white dark:bg-white/[0.03] p-2">Structure: <strong>{attempt.feedback.scores?.structure}</strong></div>
                          <div className="rounded-lg bg-white dark:bg-white/[0.03] p-2">Relevance: <strong>{attempt.feedback.scores?.relevance}</strong></div>
                          <div className="rounded-lg bg-white dark:bg-white/[0.03] p-2">Clarity: <strong>{attempt.feedback.scores?.clarity}</strong></div>
                          <div className="rounded-lg bg-white dark:bg-white/[0.03] p-2">Length: <strong>{attempt.feedback.scores?.length}</strong></div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </main>
    </div>
  )
}
