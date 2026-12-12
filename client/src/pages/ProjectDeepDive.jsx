import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle, BookOpen, CheckCircle2, ChevronRight, Edit3, FolderKanban,
  Lightbulb, Loader2, Plus, Sparkles, Trash2, Wand2,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Button from '../components/Button'
import { profileAPI, projectDeepDiveAPI, messageFrom } from '../services/api'

const AREAS = [
  { id: 'purpose', label: 'Purpose', hint: 'What was the project for? What problem did it solve?' },
  { id: 'role', label: 'Personal role', hint: 'What did you personally own/build? Be specific about your contribution.' },
  { id: 'design', label: 'Design choices', hint: 'What key tech/design choices did you make and why?' },
  { id: 'hard_problem', label: 'Hard problem', hint: 'A real challenge you hit and how you solved it.' },
  { id: 'scaling', label: 'Scaling', hint: 'How would it handle more users/data/load? What would bottleneck first?' },
  { id: 'improvements', label: 'Improvements', hint: 'What would you improve next, and why?' },
]

const emptyProject = () => ({ name: '', description: '', techText: '' })

const normalizeProject = (p = {}) => ({
  name: String(p.name || '').trim(),
  description: String(p.description || '').trim(),
  tech: Array.isArray(p.tech) ? p.tech : String(p.techText || '').split(',').map(s => s.trim()).filter(Boolean),
})

function ScorePill({ score }) {
  const tone = score >= 75 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300' : score >= 55 ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-900/20 dark:text-rose-300'
  return <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${tone}`}>{score}/100</span>
}

export default function ProjectDeepDive() {
  const [loading, setLoading] = useState(true)
  const [projects, setProjects] = useState([])
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [draft, setDraft] = useState(emptyProject())
  const [editing, setEditing] = useState(false)
  const [answers, setAnswers] = useState(() => Object.fromEntries(AREAS.map(a => [a.id, ''])))
  const [followUps, setFollowUps] = useState([])
  const [followUpAnswers, setFollowUpAnswers] = useState({})
  const [followUpsLoading, setFollowUpsLoading] = useState(false)
  const [reportLoading, setReportLoading] = useState(false)
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    (async () => {
      try {
        const { data } = await profileAPI.get()
        const items = (data?.user?.savedResume?.projectItems || []).map(p => ({
          name: p.name || '',
          description: p.description || '',
          techText: (p.tech || []).join(', '),
        }))
        setProjects(items)
        if (items.length > 0) { setSelectedIndex(0); setDraft(items[0]) }
        else { setEditing(true) }
      } catch (e) {
        // no saved resume is fine
      } finally { setLoading(false) }
    })()
  }, [])

  const selectedProject = normalizeProject(draft)

  const pickProject = (idx) => {
    setSelectedIndex(idx)
    setDraft(projects[idx] || emptyProject())
    setEditing(false)
    setFollowUps([])
    setFollowUpAnswers({})
    setReport(null)
    setError(''); setNotice('')
  }

  const saveProject = () => {
    const p = { name: draft.name.trim(), description: draft.description.trim(), techText: draft.techText }
    if (!p.name) { setError('Project name is required.'); return }
    setError('')
    const next = [...projects]
    if (selectedIndex >= 0 && selectedIndex < next.length) next[selectedIndex] = p
    else { next.push(p); setSelectedIndex(next.length - 1) }
    setProjects(next)
    setDraft(p)
    setEditing(false)
    setNotice('Project saved for this deep-dive.')
  }

  const addManual = () => {
    setSelectedIndex(-1)
    setDraft(emptyProject())
    setEditing(true)
    setFollowUps([]); setFollowUpAnswers({}); setReport(null); setError(''); setNotice('')
  }

  const removeProject = (idx) => {
    const next = projects.filter((_, i) => i !== idx)
    setProjects(next)
    if (selectedIndex === idx) {
      if (next.length) { setSelectedIndex(0); setDraft(next[0]); setEditing(false) }
      else { setSelectedIndex(-1); setDraft(emptyProject()); setEditing(true) }
    } else if (selectedIndex > idx) {
      setSelectedIndex(selectedIndex - 1)
    }
  }

  const updateAnswer = (id, value) => setAnswers(prev => ({ ...prev, [id]: value }))

  const getFollowUps = async () => {
    setError(''); setNotice('')
    if (!selectedProject.name) { setError('Pick or add a project first.'); return }
    const answered = Object.values(answers).filter(v => String(v).trim().length >= 10).length
    if (answered < 4) { setError('Answer at least 4 areas with enough detail before generating follow-ups.'); return }
    setFollowUpsLoading(true)
    try {
      const { data } = await projectDeepDiveAPI.followUps({ project: selectedProject, answers })
      const items = data?.data?.followUps || []
      setFollowUps(items)
      const map = {}
      items.forEach(f => { map[f.id] = '' })
      setFollowUpAnswers(map)
      setNotice('Follow-up questions generated based on your answers.')
    } catch (e) {
      setError(messageFrom(e, 'Could not generate follow-up questions.'))
    } finally { setFollowUpsLoading(false) }
  }

  const getReport = async () => {
    setError(''); setNotice('')
    if (!selectedProject.name) { setError('Pick or add a project first.'); return }
    const answered = Object.values(answers).filter(v => String(v).trim().length >= 10).length
    if (answered < 4) { setError('Answer at least 4 areas with enough detail to get a useful report.'); return }
    setReportLoading(true)
    try {
      const followUpPayload = followUps.map(f => ({ question: f.question, area: f.area, answer: followUpAnswers[f.id] || '' })).filter(f => f.answer.trim())
      const { data } = await projectDeepDiveAPI.report({ project: selectedProject, answers, followUpAnswers: followUpPayload })
      setReport(data?.data?.report || null)
      setNotice('Deep-dive report ready.')
    } catch (e) {
      setError(messageFrom(e, 'Could not generate the report.'))
    } finally { setReportLoading(false) }
  }

  return (
    <div className="min-h-screen bg-[#f7f7fb] dark:bg-[#0a0d1a] text-slate-900 dark:text-slate-100">
      <AppHeader title="Project Deep-dive" />
      <main className="max-w-6xl mx-auto px-4 py-8 sm:py-10">
        <div className="mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-400/20 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-3">
            <FolderKanban className="w-3.5 h-3.5" /> Extends Resume Proof
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">Project Deep-dive</h1>
          <p className="text-slate-600 dark:text-slate-400 mt-2 max-w-2xl">
            Pick a resume project and explain it like a real interviewer would ask. You’ll get follow-ups based on your answers and a report on how well you explained it.
          </p>
        </div>

        <div className="grid lg:grid-cols-[0.95fr_1.05fr] gap-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-xl font-bold">Projects from your resume</h2>
              <button type="button" onClick={addManual} className="btn-secondary px-3 py-2 text-sm inline-flex items-center gap-1.5"><Plus className="w-4 h-4" /> Add</button>
            </div>

            {loading ? (
              <div className="text-sm text-slate-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading saved resume projects...</div>
            ) : projects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/10 p-5 text-sm text-slate-600 dark:text-slate-400">
                <p className="font-semibold text-slate-800 dark:text-slate-100 mb-1">No project found on your saved resume.</p>
                <p>Add one manually below. You can also re-upload your resume on the Upload page to extract projects automatically.</p>
              </div>
            ) : (
              <div className="space-y-2 mb-4">
                {projects.map((p, idx) => (
                  <div key={idx} className={`rounded-2xl border p-3 flex items-start gap-3 ${selectedIndex === idx ? 'border-indigo-300 bg-indigo-50/60 dark:bg-indigo-500/10 dark:border-indigo-500/30' : 'border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02]'}`}>
                    <button type="button" onClick={() => pickProject(idx)} className="text-left flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 dark:text-white truncate">{p.name || 'Untitled project'}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{p.description || p.techText || 'No description'}</p>
                    </button>
                    <button type="button" onClick={() => removeProject(idx)} className="p-2 text-slate-400 hover:text-red-500" aria-label="Remove project"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-5 border-t border-slate-200 dark:border-white/10 pt-5">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h3 className="font-semibold">{selectedIndex >= 0 && !editing ? 'Selected project' : 'Project details'}</h3>
                {selectedIndex >= 0 && !editing && (
                  <button type="button" onClick={() => setEditing(true)} className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1"><Edit3 className="w-4 h-4" /> Edit</button>
                )}
              </div>

              {editing ? (
                <div className="space-y-3">
                  <input className="input-field" placeholder="Project name *" value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} />
                  <textarea className="input-field min-h-[110px] resize-y" placeholder="Short description (what it does). Use only real details." value={draft.description} onChange={e => setDraft(d => ({ ...d, description: e.target.value }))} />
                  <input className="input-field" placeholder="Tech stack (comma separated)" value={draft.techText} onChange={e => setDraft(d => ({ ...d, techText: e.target.value }))} />
                  <div className="flex gap-2">
                    <Button type="button" onClick={saveProject}><CheckCircle2 className="w-4 h-4" /> Save project</Button>
                    {projects.length > 0 && <Button type="button" variant="secondary" onClick={() => { if (selectedIndex >= 0) { setDraft(projects[selectedIndex]); setEditing(false) } else { setDraft(projects[0]); setSelectedIndex(0); setEditing(false) } }}>Cancel</Button>}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 p-4">
                  <p className="font-semibold text-slate-900 dark:text-white">{selectedProject.name || 'No project selected'}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{selectedProject.description || 'Add a short description so follow-ups stay grounded in your real project.'}</p>
                  {selectedProject.tech.length > 0 && <p className="text-xs text-slate-500 mt-2">Tech: {selectedProject.tech.join(', ')}</p>}
                </div>
              )}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5 sm:p-6">
            <h2 className="font-display text-xl font-bold mb-2">How this is scored</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">The report checks clarity, your personal ownership, technical reasoning, evidence, and realism. It won’t invent project facts.</p>
            <div className="space-y-3">
              {AREAS.map((a, i) => (
                <div key={a.id} className="flex gap-3 text-sm">
                  <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 flex items-center justify-center font-bold text-xs flex-shrink-0">{i+1}</div>
                  <div><p className="font-semibold text-slate-800 dark:text-slate-100">{a.label}</p><p className="text-slate-500 dark:text-slate-400">{a.hint}</p></div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        <div className="mt-8 card p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold mb-1">Deep-dive questions</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Answer in your own words. Specifics beat buzzwords.</p>
          <div className="grid md:grid-cols-2 gap-5">
            {AREAS.map((area) => (
              <div key={area.id}>
                <label className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1.5">{area.label}</label>
                <p className="text-xs text-slate-400 mb-2">{area.hint}</p>
                <textarea className="input-field min-h-[120px] resize-y" value={answers[area.id]} onChange={e => updateAnswer(area.id, e.target.value)} placeholder="Your answer..." />
              </div>
            ))}
          </div>

          {error && <div className="mt-5 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 px-4 py-3 text-sm text-red-700 dark:text-red-300 flex gap-2"><AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /><span>{error}</span></div>}
          {notice && <div className="mt-5 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50 dark:bg-emerald-900/20 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300 flex gap-2"><CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" /><span>{notice}</span></div>}

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <Button type="button" variant="secondary" onClick={getFollowUps} loading={followUpsLoading} disabled={followUpsLoading}>
              {followUpsLoading ? 'Generating follow-ups…' : <><Wand2 className="w-4 h-4" /> Generate follow-ups</>}
            </Button>
            <Button type="button" onClick={getReport} loading={reportLoading} disabled={reportLoading}>
              {reportLoading ? 'Building report…' : <><Sparkles className="w-4 h-4" /> Get deep-dive report</>}
            </Button>
          </div>
        </div>

        {followUps.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6 card p-5 sm:p-6">
            <h2 className="font-display text-xl font-bold mb-1">Follow-up questions</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">Based on your answers (no invented project details). Answer them, then generate the report again for a fuller evaluation.</p>
            <div className="space-y-4">
              {followUps.map((f, i) => (
                <div key={f.id || i} className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 bg-slate-50/60 dark:bg-white/[0.02]">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mb-2"><span className="text-indigo-600 dark:text-indigo-400 mr-2">Follow-up {i + 1}</span>{f.question}</p>
                  <textarea className="input-field min-h-[90px] resize-y" value={followUpAnswers[f.id] || ''} onChange={e => setFollowUpAnswers(prev => ({ ...prev, [f.id]: e.target.value }))} placeholder="Your answer..." />
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {report && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-6">
            <div className="card p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
                <div>
                  <h2 className="font-display text-2xl font-bold">Deep-dive report</h2>
                  <p className="text-slate-600 dark:text-slate-400 mt-2 max-w-3xl">{report.summary}</p>
                </div>
                <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 px-5 py-4 text-center">
                  <p className="text-3xl font-bold text-indigo-700 dark:text-indigo-300">{report.overallScore}</p>
                  <p className="text-xs text-slate-500 mt-1">Overall / 100</p>
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {(report.areaReports || []).map((area) => (
                <div key={area.area} className="card p-5">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <h3 className="font-semibold text-slate-900 dark:text-white">{area.label}</h3>
                    <ScorePill score={area.score} />
                  </div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">{area.verdict}</p>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{area.feedback}</p>
                  {area.missing?.length > 0 && <p className="text-sm text-amber-700 dark:text-amber-300 mt-3"><span className="font-semibold">Missing:</span> {area.missing.join(' ')}</p>}
                  {area.improve && <p className="text-sm text-emerald-700 dark:text-emerald-300 mt-2"><span className="font-semibold">Improve:</span> {area.improve}</p>}
                </div>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="card p-5 sm:p-6">
                <h3 className="font-display text-lg font-bold mb-3 flex items-center gap-2"><AlertCircle className="w-5 h-5 text-amber-500" /> Weak points</h3>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {(report.weakPoints || []).map((w, i) => <li key={i} className="flex gap-2"><span className="text-amber-500 mt-0.5">•</span><span>{w}</span></li>)}
                  {(!report.weakPoints || report.weakPoints.length === 0) && <li className="text-slate-500">No major weak points detected.</li>}
                </ul>
              </div>
              <div className="card p-5 sm:p-6">
                <h3 className="font-display text-lg font-bold mb-3 flex items-center gap-2"><Lightbulb className="w-5 h-5 text-indigo-500" /> How to improve</h3>
                <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  {(report.improvements || []).map((w, i) => <li key={i} className="flex gap-2"><span className="text-indigo-500 mt-0.5">•</span><span>{w}</span></li>)}
                </ul>
              </div>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  )
}
