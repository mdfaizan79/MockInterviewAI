import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertCircle, Briefcase, CheckCircle2, ChevronRight, FileText, Loader2,
  Plus, Sparkles, Target, Upload, X, Wand2, BookOpen, ShieldCheck,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Button from '../components/Button'
import { jdAPI, profileAPI, atsAPI, messageFrom } from '../services/api'

const JD_STORAGE_KEY = 'mockai_jd_input'

const levelOptions = [
  { value: 'fresher', label: 'Fresher' },
  { value: 'junior', label: 'Junior' },
  { value: 'mid', label: 'Mid-level' },
  { value: 'senior', label: 'Senior' },
]

const statusStyles = {
  matched: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800/40',
  partial: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800/40',
  missing: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-300 dark:border-rose-800/40',
}
const statusLabel = { matched: 'Matched', partial: 'Partial', missing: 'Missing' }

function ChipEditor({ label, items, onChange, placeholder, tone = 'indigo' }) {
  const [value, setValue] = useState('')
  const add = () => {
    const v = value.trim()
    if (!v) return
    const next = [...items]
    if (!next.map(x => x.toLowerCase()).includes(v.toLowerCase())) next.push(v)
    onChange(next)
    setValue('')
  }
  return (
    <div>
      <label className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">{label}</label>
      <div className="mb-3 flex flex-wrap gap-2">
        {items.map((item, idx) => (
          <span key={`${item}-${idx}`} className={`inline-flex min-h-11 max-w-full items-center gap-1 rounded-full border pl-3 text-sm ${tone === 'amber' ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/40 dark:bg-amber-900/20 dark:text-amber-200' : 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-800/40 dark:bg-indigo-900/20 dark:text-indigo-200'}`}>
            <span className="min-w-0 break-words-safe">{item}</span>
            <button type="button" onClick={() => onChange(items.filter((_, i) => i !== idx))} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition hover:bg-black/5 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-white/10" aria-label={`Remove ${item}`}>
              <X className="h-4 w-4" aria-hidden />
            </button>
          </span>
        ))}
        {items.length === 0 && <span className="flex min-h-11 items-center text-sm text-slate-400">No skills added yet.</span>}
      </div>
      <div className="flex gap-2">
        <input value={value} autoComplete="off" enterKeyHint="done" onChange={e => setValue(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
          className="input-field min-w-0 flex-1" placeholder={placeholder} />
        <button type="button" onClick={add} className="btn-secondary inline-flex h-11 w-11 shrink-0 items-center justify-center px-0" aria-label={`Add ${label.toLowerCase()}`}><Plus className="h-4 w-4" aria-hidden /></button>
      </div>
    </div>
  )
}

export default function JobInterview() {
  const navigate = useNavigate()
  const fileRef = useRef(null)
  const [jobDescription, setJobDescription] = useState('')
  const [targetRole, setTargetRole] = useState('')
  const [resumeMode, setResumeMode] = useState('saved') // saved | upload
  const [file, setFile] = useState(null)
  const [savedResume, setSavedResume] = useState(null)
  const [profileLoading, setProfileLoading] = useState(true)

  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // editable extracted fields
  const [role, setRole] = useState('')
  const [level, setLevel] = useState('junior')
  const [requiredSkills, setRequiredSkills] = useState([])
  const [niceToHaveSkills, setNiceToHaveSkills] = useState([])

  // test config
  const [questionCount, setQuestionCount] = useState(10)
  const [generating, setGenerating] = useState(false)

  useEffect(() => {
    let hadLocal = false
    try {
      const raw = localStorage.getItem(JD_STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed?.jobDescription) { setJobDescription(parsed.jobDescription); hadLocal = true }
        if (parsed?.targetRole) setTargetRole(parsed.targetRole)
      }
    } catch {}
    // Fallback: reuse latest ATS checker JD input/report if local input doesn't exist.
    if (!hadLocal) {
      atsAPI.list().then(({ data }) => {
        const first = (data?.data || []).find(r => (r?.jobDescription || '').trim())
        if (first?.jobDescription) setJobDescription(prev => prev || first.jobDescription)
        if (first?.targetRole) setTargetRole(prev => prev || first.targetRole)
      }).catch(() => {})
    }
  }, [])

  useEffect(() => {
    try { localStorage.setItem(JD_STORAGE_KEY, JSON.stringify({ jobDescription, targetRole })) } catch {}
  }, [jobDescription, targetRole])

  useEffect(() => {
    (async () => {
      try {
        const { data } = await profileAPI.get()
        const sr = data?.user?.savedResume || null
        setSavedResume(sr)
        if (!sr) setResumeMode('upload')
      } catch {
        setResumeMode('upload')
      } finally { setProfileLoading(false) }
    })()
  }, [])

  const canAnalyze = jobDescription.trim().length > 0 && (resumeMode === 'saved' ? !!savedResume : !!file)

  const onAnalyze = async (e) => {
    e.preventDefault()
    setError(''); setNotice('')
    if (!jobDescription.trim()) { setError('Please paste a job description.'); return }
    if (resumeMode === 'upload' && !file) { setError('Please upload a resume, or switch to your saved resume.'); return }
    if (resumeMode === 'saved' && !savedResume) { setError('No saved resume found. Upload a resume instead.'); return }
    setAnalyzing(true)
    try {
      const form = new FormData()
      form.append('jobDescription', jobDescription.trim())
      if (targetRole.trim()) form.append('targetRole', targetRole.trim())
      if (resumeMode === 'upload' && file) form.append('resume', file)
      if (resumeMode === 'saved') form.append('useSavedResume', 'true')
      const { data } = await jdAPI.analyze(form)
      const a = data?.data
      setAnalysis(a)
      setRole(a?.extracted?.role || '')
      setLevel(['fresher','junior','mid','senior'].includes(a?.extracted?.level) ? a.extracted.level : 'junior')
      setRequiredSkills(a?.extracted?.requiredSkills || [])
      setNiceToHaveSkills(a?.extracted?.niceToHaveSkills || [])
      setNotice('Job description analyzed. Review the extracted skills before generating your test.')
    } catch (err) {
      setError(messageFrom(err, 'Could not analyze the job description.'))
    } finally { setAnalyzing(false) }
  }

  const readiness = useMemo(() => {
    // recompute locally when user edits skills
    if (!analysis) return null
    const resumeText = `${analysis.resume?.summary || ''} ${(analysis.resume?.skills || []).join(' ')}`
    const resumeSkills = analysis.resume?.skills || []
    const norm = (s) => String(s || '').toLowerCase().trim()
    const has = (skill) => {
      const s = norm(skill)
      if (resumeSkills.some(r => norm(r) === s || norm(r).includes(s) || s.includes(norm(r)))) return 'matched'
      if (resumeText.toLowerCase().includes(s)) return 'partial'
      return 'missing'
    }
    const map = (arr, weight) => arr.map(skill => ({ skill, weight, status: has(skill) }))
    const req = map(requiredSkills, 'required')
    const nice = map(niceToHaveSkills, 'nice')
    const all = [...req, ...nice]
    const scoreFor = (s) => s.status === 'matched' ? 1 : s.status === 'partial' ? 0.5 : 0
    const requiredScore = req.length ? Math.round((req.reduce((a,s)=>a+scoreFor(s),0)/req.length)*100) : 0
    const overallScore = all.length ? Math.round((all.reduce((a,s)=>a+scoreFor(s)*(s.weight==='required'?1.2:0.8),0) / all.reduce((a,s)=>a+(s.weight==='required'?1.2:0.8),0)) * 100) : 0
    const missing = all.filter(s => s.status === 'missing')
    const partial = all.filter(s => s.status === 'partial')
    const matched = all.filter(s => s.status === 'matched')
    const studyPlan = []
    req.filter(s=>s.status==='missing').slice(0,4).forEach(s => studyPlan.push({ skill:s.skill, priority:'High', reason:'Required by the JD but not clearly found in your resume (estimate).', action:`Learn ${s.skill} fundamentals and build one concrete example you can explain.` }))
    req.filter(s=>s.status==='partial').slice(0,3).forEach(s => studyPlan.push({ skill:s.skill, priority:'Medium', reason:'Partially evidenced in your resume (estimate).', action:`Prepare a stronger ${s.skill} example and practice interview questions on it.` }))
    nice.filter(s=>s.status==='missing').slice(0,2).forEach(s => studyPlan.push({ skill:s.skill, priority:'Low', reason:'Nice-to-have skill for this role.', action:`Cover ${s.skill} basics after the required skills.` }))
    if (!studyPlan.length) studyPlan.push({ skill:'Mock interview practice', priority:'Medium', reason:'No major gaps detected by this estimate.', action:'Run a timed interview and practice explaining your project decisions.' })
    return { required: req, nice, all, matched, partial, missing, requiredScore, overallScore, studyPlan: studyPlan.slice(0,6) }
  }, [analysis, requiredSkills, niceToHaveSkills])

  const startTest = async () => {
    if (!analysis) return
    setError(''); setNotice('')
    if (!requiredSkills.length) { setError('Add at least one required skill before generating the test.'); return }
    setGenerating(true)
    try {
      const payload = {
        jobDescription: jobDescription.trim(),
        targetRole: targetRole.trim(),
        extracted: { role: role.trim() || analysis.extracted?.role || 'Software Role', level, requiredSkills, niceToHaveSkills },
        resume: analysis.resume,
        readiness: readiness ? { missing: readiness.missing, partial: readiness.partial } : analysis.readiness,
        questionCount,
        timeLimit: Math.max(15, questionCount * 2),
        tone: 'technical',
        questionTypes: ['mcq', 'short_answer', 'code_output', 'true_false'],
      }
      const { data } = await jdAPI.generateTest(payload)
      const sessionId = data?.data?.sessionId
      if (!sessionId) throw new Error('Test session was not created.')
      navigate(`/test/${sessionId}`)
    } catch (err) {
      setError(messageFrom(err, 'Could not generate the job-targeted test.'))
    } finally { setGenerating(false) }
  }

  return (
    <div className="min-h-dvh bg-[#f7f7fb] dark:bg-[#0a0d1a] text-slate-900 dark:text-slate-100">
      <AppHeader title="JD Interview" />
      <main className="mx-auto max-w-6xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:pt-8 lg:pb-10">
        <div className="mb-8">
          <div className="mb-3 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-indigo-200/60 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-400/20 dark:bg-indigo-500/10 dark:text-indigo-300">
            <Briefcase className="h-3.5 w-3.5 shrink-0" aria-hidden /> Job-targeted practice
          </div>
          <h1 className="break-words-safe font-display text-2xl font-bold tracking-tight xs:text-3xl sm:text-4xl">Job Description Interview</h1>
          <p className="mt-2 max-w-2xl break-words-safe text-sm text-slate-600 dark:text-slate-400 sm:text-base">
            Paste a real job post, match it against your resume, and generate a mock interview weighted toward the skills the role actually asks for.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <motion.form onSubmit={onAnalyze} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card min-w-0 space-y-5 p-4 xs:p-5 sm:p-6">
            <div>
              <label className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">Job description <span className="text-rose-500">*</span></label>
              <textarea value={jobDescription} onChange={e => setJobDescription(e.target.value)} rows={8} autoComplete="off" enterKeyHint="done"
                className="input-field min-h-[180px] resize-y break-words-safe" placeholder="Paste the full job post here (role, responsibilities, required skills, preferred skills)..." />
              <p className="mt-2 break-words-safe text-xs text-slate-400">Tip: include the requirements/skills section. Empty, very short, or unrelated text will be rejected.</p>
            </div>

            <div className="grid grid-cols-1 gap-4 xs:grid-cols-2">
              <div className="min-w-0">
                <label className="mb-2 block break-words-safe text-sm font-semibold text-slate-800 dark:text-slate-100">Target role (optional)</label>
                <input value={targetRole} autoComplete="organization-title" enterKeyHint="done" onChange={e => setTargetRole(e.target.value)} className="input-field" placeholder="e.g. Frontend Developer" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">Resume source</label>
                <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
                  <button type="button" onClick={() => setResumeMode('saved')} disabled={!savedResume && !profileLoading} aria-pressed={resumeMode === 'saved'}
                    className={`min-h-11 min-w-0 rounded-xl border px-3 py-3 text-sm font-semibold transition-all ${resumeMode === 'saved' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white/70 text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 disabled:opacity-50'}`}>
                    Use saved
                  </button>
                  <button type="button" onClick={() => setResumeMode('upload')} aria-pressed={resumeMode === 'upload'}
                    className={`min-h-11 min-w-0 rounded-xl border px-3 py-3 text-sm font-semibold transition-all ${resumeMode === 'upload' ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white/70 text-slate-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300'}`}>
                    Upload
                  </button>
                </div>
              </div>
            </div>

            {resumeMode === 'saved' ? (
              <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.03]">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20"><FileText className="h-5 w-5" aria-hidden /></div>
                  <div className="min-w-0 flex-1">
                    <p className="break-all font-semibold text-slate-900 dark:text-white">{profileLoading ? 'Loading saved resume…' : (savedResume?.fileName || 'Saved resume')}</p>
                    <p className="mt-1 break-words-safe text-sm text-slate-500 dark:text-slate-400">
                      {savedResume ? `${(savedResume.skills || []).slice(0, 6).join(', ') || 'Saved resume details available.'}` : 'No saved resume found. Upload one or save it from your profile/upload flow.'}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="min-w-0">
                <label htmlFor="jd-resume-upload" className="mb-2 block break-words-safe text-sm font-semibold text-slate-800 dark:text-slate-100">Upload resume (PDF/DOCX)</label>
                <label htmlFor="jd-resume-upload" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault(); const f=e.dataTransfer.files?.[0]; if(f) setFile(f)}}
                  className="block min-h-11 cursor-pointer rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-4 text-center transition-colors hover:border-indigo-400/60 focus-within:ring-2 focus-within:ring-indigo-500 dark:border-white/10 dark:bg-white/[0.03] xs:p-6">
                  <input id="jd-resume-upload" ref={fileRef} type="file" accept=".pdf,.docx" className="sr-only" onChange={e=>setFile(e.target.files?.[0] || null)} />
                  <Upload className="mx-auto mb-3 h-8 w-8 text-indigo-500" aria-hidden />
                  <p className="break-words-safe font-semibold">{file ? file.name : 'Choose file or drag & drop'}</p>
                  <span className="mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-indigo-300 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 dark:border-indigo-700/50 dark:bg-indigo-900/20 dark:text-indigo-200">
                    <FileText className="h-4 w-4 shrink-0" aria-hidden /> Choose file
                  </span>
                  <p className="mt-2 break-words-safe text-sm text-slate-500 dark:text-slate-400">PDF or DOCX, max 5MB</p>
                </label>
              </div>
            )}

            {error && <div role="alert" className="flex min-w-0 gap-2 break-words-safe rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span className="min-w-0 break-words-safe">{error}</span></div>}
            {notice && <div role="status" className="flex min-w-0 gap-2 break-words-safe rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-300"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span className="min-w-0 break-words-safe">{notice}</span></div>}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button type="submit" loading={analyzing} disabled={!canAnalyze || analyzing} className="w-full sm:w-auto sm:min-w-[220px]">
                {analyzing ? 'Analyzing…' : <><Wand2 className="h-4 w-4 shrink-0" aria-hidden /> Analyze job match</>}
              </Button>
              <p className="self-center break-words-safe text-xs text-slate-400">Uses AI to extract skills (with validation) and deterministic resume matching.</p>
            </div>
          </motion.form>

          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card min-w-0 p-4 xs:p-5 sm:p-6">
            <h2 className="mb-2 break-words-safe font-display text-lg font-bold xs:text-xl">How it works</h2>
            <div className="space-y-4 text-sm text-slate-600 dark:text-slate-400">
              {[
                ['1. Paste the job post', 'We extract the role, level, required skills, and nice-to-have skills.'],
                ['2. Match against your resume', 'You get matched, partial, and missing skills — clearly labeled as an estimate.'],
                ['3. Generate a targeted test', 'Questions are weighted toward required skills and include some missing-skill checks.'],
              ].map(([t,d]) => (
                <div key={t} className="flex min-w-0 gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">{t.slice(0,2)}</div>
                  <div className="min-w-0"><p className="break-words-safe font-semibold text-slate-800 dark:text-slate-100">{t.slice(3)}</p><p className="mt-0.5 break-words-safe">{d}</p></div>
                </div>
              ))}
            </div>
            <div className="mt-6 break-words-safe rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-800/30 dark:bg-amber-900/10 dark:text-amber-200">
              <p className="mb-1 font-semibold">Estimate, not a guarantee</p>
              <p>Skill matching is based on your resume text and the job description wording. It can miss implied experience or different phrasing.</p>
            </div>
          </motion.div>
        </div>

        {analysis && readiness && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-8 min-w-0 space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card min-w-0 space-y-5 p-4 xs:p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="break-words-safe font-display text-lg font-bold xs:text-xl">Extracted role & skills</h2>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500 dark:bg-white/[0.06] dark:text-slate-400">Editable</span>
                </div>
                <div className="grid grid-cols-1 gap-4 xs:grid-cols-2">
                  <div className="min-w-0">
                    <label className="mb-2 block text-sm font-semibold">Role</label>
                    <input value={role} autoComplete="organization-title" enterKeyHint="done" onChange={e=>setRole(e.target.value)} className="input-field" />
                  </div>
                  <div className="min-w-0">
                    <label className="mb-2 block text-sm font-semibold">Level</label>
                    <select value={level} autoComplete="off" onChange={e=>setLevel(e.target.value)} className="input-field">
                      {levelOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                </div>
                <ChipEditor label="Required skills" items={requiredSkills} onChange={setRequiredSkills} placeholder="Add a required skill" />
                <ChipEditor label="Nice-to-have skills" items={niceToHaveSkills} onChange={setNiceToHaveSkills} placeholder="Add a nice-to-have skill" tone="amber" />
              </div>

              <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                <h2 className="mb-1 break-words-safe font-display text-lg font-bold xs:text-xl">Readiness (estimate)</h2>
                <p className="mb-5 break-words-safe text-sm text-slate-500 dark:text-slate-400">Based on resume text vs. JD skills. Not a guarantee.</p>
                <div className="mb-5 grid grid-cols-1 gap-3 xs:grid-cols-3">
                  <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-white/10 dark:bg-white/[0.03]">
                    <p className="break-words-safe text-2xl font-bold text-slate-900 dark:text-white">{readiness.overallScore}%</p>
                    <p className="mt-1 text-xs text-slate-500">Overall match</p>
                  </div>
                  <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-white/10 dark:bg-white/[0.03]">
                    <p className="break-words-safe text-2xl font-bold text-indigo-600 dark:text-indigo-300">{readiness.requiredScore}%</p>
                    <p className="mt-1 text-xs text-slate-500">Required skills</p>
                  </div>
                  <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center dark:border-white/10 dark:bg-white/[0.03]">
                    <p className="break-words-safe text-2xl font-bold text-slate-900 dark:text-white">{readiness.missing.length}</p>
                    <p className="mt-1 text-xs text-slate-500">Missing/unclear</p>
                  </div>
                </div>
                <div className="space-y-3">
                  {readiness.all.map((s) => (
                    <div key={`${s.weight}-${s.skill}`} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 bg-slate-50/80 p-3 dark:border-white/10 dark:bg-white/[0.03]">
                      <div className="min-w-0 flex-1">
                        <p className="break-words-safe font-medium text-slate-900 dark:text-white">{s.skill}</p>
                        <p className="text-xs capitalize text-slate-400">{s.weight}</p>
                      </div>
                      <span className={`inline-flex min-h-11 max-w-full shrink-0 items-center break-words-safe rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyles[s.status]}`}>{statusLabel[s.status]} (estimate)</span>
                    </div>
                  ))}
                  {readiness.all.length === 0 && <p className="text-sm text-slate-500">Add skills to see readiness.</p>}
                </div>
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                <h2 className="mb-4 flex flex-wrap items-center gap-2 break-words-safe font-display text-lg font-bold xs:text-xl"><BookOpen className="h-5 w-5 shrink-0 text-indigo-500" aria-hidden /> What to study first</h2>
                <div className="space-y-3">
                  {readiness.studyPlan.map((item, i) => (
                    <div key={i} className="min-w-0 rounded-2xl border border-slate-200 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.02]">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <span className={`inline-flex min-h-8 shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-bold ${item.priority === 'High' ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300' : item.priority === 'Medium' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}>{item.priority}</span>
                        <p className="min-w-0 break-words-safe font-semibold text-slate-900 dark:text-white">{item.skill}</p>
                      </div>
                      <p className="break-words-safe text-sm text-slate-500 dark:text-slate-400">{item.reason}</p>
                      <p className="mt-2 break-words-safe text-sm text-slate-700 dark:text-slate-200">{item.action}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                <h2 className="mb-2 flex flex-wrap items-center gap-2 break-words-safe font-display text-lg font-bold xs:text-xl"><Target className="h-5 w-5 shrink-0 text-indigo-500" aria-hidden /> Generate targeted test</h2>
                <p className="mb-5 break-words-safe text-sm text-slate-500 dark:text-slate-400">Questions will be weighted toward required skills and include some missing ones.</p>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold mb-2">Number of questions</label>
                    <select value={questionCount} autoComplete="off" onChange={e=>setQuestionCount(Number(e.target.value))} className="input-field">
                      {[5,8,10,12,15].map(n => <option key={n} value={n}>{n} questions</option>)}
                    </select>
                  </div>
                  <div className="break-words-safe rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-white/10 dark:bg-white/[0.03]">
                    <p className="mb-2 font-semibold text-slate-800 dark:text-slate-100">Test will focus on</p>
                    <p className="break-words-safe text-slate-600 dark:text-slate-400">{requiredSkills.slice(0,6).join(', ') || 'No required skills selected'}</p>
                    {readiness.missing.filter(s=>s.weight==='required').length > 0 && (
                      <p className="mt-2 break-words-safe text-amber-700 dark:text-amber-300">Includes gap-check questions for: {readiness.missing.filter(s=>s.weight==='required').slice(0,3).map(s=>s.skill).join(', ')}</p>
                    )}
                  </div>
                  {error && <div role="alert" className="break-words-safe rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300">{error}</div>}
                  <Button onClick={startTest} loading={generating} disabled={generating || !requiredSkills.length} className="w-full" size="lg">
                    {generating ? 'Generating interview…' : <>Generate job-targeted interview <ChevronRight className="h-4 w-4 shrink-0" aria-hidden /></>}
                  </Button>
                  <p className="break-words-safe text-xs text-slate-400">You’ll be taken to the normal test screen. Results and Practice My Mistakes will work as usual.</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  )
}
