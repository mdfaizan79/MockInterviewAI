import { useState, useRef, useCallback, useMemo, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  UploadCloud, FileText, CheckCircle, Loader2, X, Plus, ChevronRight,
  Brain, User, Briefcase, GraduationCap, Wrench, Clock, AlertCircle, ArrowLeft,
  ShieldCheck, Lock,
} from 'lucide-react'
import { resumeAPI, testAPI, profileAPI, messageFrom } from '../services/api'
import Button from '../components/Button'
import { matchProofSkills, proofCapacity, proofDepthCount, canonicalSkill } from '../utils/skills'
import ThemeToggle from '../components/ThemeToggle'
import UserMenu from '../components/UserMenu'


const STACKS = {
  '🔵 Frontend':  ['React', 'Vue', 'Angular', 'Next.js', 'HTML/CSS', 'TypeScript'],
  '🟢 Backend':   ['Node.js', 'Express', 'Django', 'FastAPI', 'Spring Boot', 'Go'],
  '🗄️ Database': ['MongoDB', 'MySQL', 'PostgreSQL', 'Redis', 'Elasticsearch'],
  '☁️ DevOps':   ['Docker', 'Kubernetes', 'AWS', 'CI/CD', 'Linux', 'Terraform'],
  '🐍 Language':  ['Python', 'Java', 'JavaScript', 'C++', 'Rust'],
  '🤖 AI/ML':     ['TensorFlow', 'PyTorch', 'Scikit-learn', 'NLP', 'LangChain'],
}

const LEVELS = [
  { id: 'fresher', label: 'Fresher',   sub: '0–1 year',  desc: 'Basic concepts & fundamentals' },
  { id: 'junior',  label: 'Junior',    sub: '1–3 years', desc: 'Core concepts + problem solving' },
  { id: 'mid',     label: 'Mid-Level', sub: '3–5 years', desc: 'In-depth + architectural thinking' },
  { id: 'senior',  label: 'Senior',    sub: '5+ years',  desc: 'Advanced + system design' },
]

const Q_TYPES = [
  { id: 'mcq',          label: 'Multiple Choice',    sub: '4 options, 1 correct' },
  { id: 'true_false',   label: 'True / False',       sub: 'Quick concept checks' },
  { id: 'fill_blank',   label: 'Fill in the Blank',  sub: 'Code completions' },
  { id: 'short_answer', label: 'Short Answer',       sub: 'Explain in 2-3 lines' },
  { id: 'code_output',  label: 'Code Output',        sub: 'What does this print?' },
]

const TONES = [
  { id: 'campus',     label: 'Campus / Entry Level' },
  { id: 'technical',  label: 'Technical Job Interview' },
  { id: 'senior',     label: 'Senior / Architect Level' },
  { id: 'faang',      label: 'FAANG Style' },
]

const COUNTS = [10, 15, 20]
const TIME_PER_Q_OPTIONS = [60, 90, 120]

const DIFFICULTY_PRESETS = [
  { id: 'balanced', label: 'Balanced',  sub: '30 / 50 / 20', value: { easy: 30, medium: 50, hard: 20 } },
  { id: 'easy',     label: 'Easy Focus', sub: '50 / 40 / 10', value: { easy: 50, medium: 40, hard: 10 } },
  { id: 'hard',     label: 'Hard Focus', sub: '15 / 35 / 50', value: { easy: 15, medium: 35, hard: 50 } },
]

const normalizeParsedResume = (data) => ({
  ...data,
  skills: Array.isArray(data?.skills)
    ? data.skills.map(s => String(s).trim()).filter(Boolean)
    : [],
})

const UploadSection = ({ onParsed }) => {
  const [dragOver, setDragOver]   = useState(false)
  const [uploading, setUploading] = useState(false)
  const [steps, setSteps]         = useState([])
  const [parsed, setParsed]       = useState(null)
  const [error, setError]         = useState('')
  const [editSkills, setEditSkills] = useState(false)
  const [newSkill, setNewSkill]   = useState('')
  const [savingResume, setSavingResume] = useState(false)
  const [savedMsg, setSavedMsg] = useState('')
  const [uploadedName, setUploadedName] = useState('')
  const inputRef = useRef()

  const UPLOAD_STEPS = [
    'Resume uploaded successfully',
    'Reading your resume…',
    'Extracting skills and experience…',
    'Identifying tech stack…',
  ]

  const processFile = async (file) => {
    if (!file) return
    const ext = file.name.split('.').pop().toLowerCase()
    if (!['pdf', 'docx'].includes(ext)) {
      setError('Only PDF and DOCX files are supported. Please export legacy .doc files as .docx first.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('File must be under 5MB')
      return
    }

    setError('')
    setUploading(true)
    setSteps([0])

    // Fake step animation while parsing
    const stepTimer = setInterval(() => {
      setSteps(prev => prev.length < UPLOAD_STEPS.length - 1 ? [...prev, prev.length] : prev)
    }, 700)

    try {
      const form = new FormData()
      form.append('resume', file)
      const r = await resumeAPI.parse(form)
      clearInterval(stepTimer)
      setSteps([0, 1, 2, 3])
      const normalized = normalizeParsedResume(r.data.data)
      setUploadedName(file.name)
      setParsed(normalized)
      onParsed(normalized)
    } catch (e) {
      clearInterval(stepTimer)
      setError(messageFrom(e, 'Failed to parse resume. Please try again.'))
      setSteps([])
    } finally {
      setUploading(false)
    }
  }

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) processFile(file)
  }, [])

  const removeSkill = (skill) => {
    if (!parsed) return
    const updated = { ...parsed, skills: (parsed.skills || []).filter(s => s !== skill) }
    setParsed(updated)
    onParsed(updated)
  }

  const addSkill = () => {
    const value = newSkill.trim()
    if (!parsed || !value) { setNewSkill(''); return }
    if (!(parsed.skills || []).includes(value)) {
      const updated = { ...parsed, skills: [...(parsed.skills || []), value] }
      setParsed(updated)
      onParsed(updated)
    }
    setNewSkill('')
  }

  return (
    <div className="space-y-4">
      {!parsed ? (
        <>
          {/* Drop Zone */}
          <motion.div
            whileHover={{ scale: 1.01 }}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => !uploading && inputRef.current?.click()}
            className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-200 ${
              dragOver 
                ? 'border-primary-400 bg-primary-50 dark:bg-primary-900/20' 
                : 'border-slate-200 dark:border-slate-800 hover:border-primary-300 dark:hover:border-primary-700 hover:bg-slate-50 dark:hover:bg-slate-900/50'
            }`}
          >
            <input ref={inputRef} type="file" accept=".pdf,.docx" className="hidden"
              onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; processFile(file) }} />

            {uploading ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
                <div className="space-y-2 w-full max-w-sm mx-auto text-left">
                  {UPLOAD_STEPS.map((step, i) => (
                    <div key={i} className={`flex items-center gap-2 text-sm transition-all ${
                      steps.includes(i) ? 'text-primary-700 dark:text-primary-300' : 'text-slate-300 dark:text-slate-700'
                    }`}>
                      {steps.includes(i)
                        ? <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                        : <div className="w-4 h-4 rounded-full border-2 border-slate-200 dark:border-slate-800 flex-shrink-0" />
                      }
                      {step}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="w-16 h-16 rounded-full bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center mx-auto mb-4">
                   <UploadCloud className="w-8 h-8 text-primary-500" />
                </div>
                <p className="text-lg font-bold text-slate-700 dark:text-slate-200 mb-1">Drag & Drop Your Resume Here</p>
                <p className="text-sm text-slate-400 dark:text-slate-500 mb-6">Supports: PDF, DOCX (Max: 5MB)</p>
                <div className="flex items-center gap-3 justify-center max-w-xs mx-auto">
                  <div className="h-px bg-slate-200 dark:bg-slate-800 flex-1" />
                  <span className="text-xs text-slate-400 uppercase tracking-widest font-bold">or</span>
                  <div className="h-px bg-slate-200 dark:bg-slate-800 flex-1" />
                </div>
                <button type="button" onClick={(e) => { e.stopPropagation(); inputRef.current?.click() }} className="mt-6 inline-flex items-center gap-2 px-6 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-sm font-bold hover:shadow-lg transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
                   Browse Files
                </button>
              </>
            )}
          </motion.div>

          {error && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/50 rounded-xl p-4">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
            </motion.div>
          )}
        </>
      ) : (
        /* Parsed Resume Card */
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/10 dark:to-teal-900/10 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl p-6 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
             <CheckCircle className="w-24 h-24 text-emerald-600" />
          </div>
          
          <div className="relative">
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold mb-5">
              <CheckCircle className="w-5 h-5" /> Resume Analyzed Successfully
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {parsed.name && (
                <div className="flex items-center gap-3 text-sm">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                    <User className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <span className="text-slate-700 dark:text-slate-300 font-bold">{parsed.name}</span>
                </div>
              )}
              {parsed.experience && (
                <div className="flex items-center gap-3 text-sm">
                   <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                    <Briefcase className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <span className="text-slate-700 dark:text-slate-300">{parsed.experience}</span>
                </div>
              )}
              {parsed.education && (
                <div className="sm:col-span-2 flex items-start gap-3 text-sm">
                   <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                    <GraduationCap className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <span className="text-slate-700 dark:text-slate-300 leading-relaxed">{parsed.education}</span>
                </div>
              )}
            </div>

            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Wrench className="w-3.5 h-3.5" /> Skills Detected ({parsed.skills?.length || 0})
                </p>
                <button
                  onClick={() => setEditSkills(e => !e)}
                  className="text-xs font-bold text-primary-600 dark:text-primary-400 hover:underline"
                >
                  {editSkills ? 'Save Changes' : '✏️ Edit Skills'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {parsed.skills?.map(skill => (
                  <span key={skill} className="inline-flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-xs font-bold rounded-xl shadow-sm">
                    {skill}
                    {editSkills && (
                      <button onClick={() => removeSkill(skill)} className="hover:text-red-500 transition-colors">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </span>
                ))}
                {editSkills && (
                  <div className="inline-flex items-center gap-2 px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
                    <input
                      autoFocus
                      value={newSkill}
                      onChange={e => setNewSkill(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && addSkill()}
                      placeholder="Add skill…"
                      className="w-24 text-xs bg-transparent focus:outline-none"
                    />
                    <button onClick={addSkill} className="text-primary-600 hover:text-primary-700">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={async () => {
                  try {
                    setSavingResume(true)
                    await profileAPI.saveResume({ ...parsed, fileName: uploadedName || 'resume' })
                    setSavedMsg('Saved to profile')
                    setTimeout(() => setSavedMsg(''), 2500)
                  } catch (e) {
                    setError(messageFrom(e, 'Could not save resume to profile.'))
                  } finally {
                    setSavingResume(false)
                  }
                }}
                disabled={savingResume}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white text-xs font-bold hover:bg-primary-700 transition-colors disabled:opacity-60"
              >
                {savingResume ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                {savingResume ? 'Saving…' : 'Save to profile'}
              </button>
              <button
                onClick={() => { setParsed(null); setSteps([]); setError(''); setSavedMsg(''); onParsed(null); if (inputRef.current) inputRef.current.value = '' }}
                className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-red-500 transition-colors uppercase tracking-widest"
              >
                <X className="w-3.5 h-3.5" /> Change Resume
              </button>
              {savedMsg && <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">{savedMsg}</span>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

//Main Page
export default function Upload() {
  const navigate = useNavigate()

  
  const [resumeData, setResumeData] = useState(null)
  const [selectedStacks, setSelectedStacks] = useState([])
  const [level, setLevel]   = useState('junior')
  const [qCount, setQCount] = useState(10)
  const [qTypes, setQTypes] = useState(['mcq', 'true_false'])
  const [difficulty, setDifficulty] = useState({ easy: 30, medium: 50, hard: 20 })
  const [timed, setTimed]   = useState(true)
  const [timePerQ, setTimePerQ] = useState(90)
  const [tone, setTone]     = useState('technical')

  const [generating, setGenerating] = useState(false)
  const [genError, setGenError]     = useState('')
  const [proofSkills, setProofSkills] = useState([])
  const [proofTouched, setProofTouched] = useState(false)

  // Skills that are both on the resume and selected for this test.
  const matchedProofSkills = useMemo(
    () => matchProofSkills(resumeData?.skills || [], selectedStacks),
    [resumeData, selectedStacks],
  )
  const proofSlots = proofCapacity(qCount)
  const autoProofSkills = matchedProofSkills.slice(0, proofSlots)
  const selectedProofSkills = (proofTouched
    ? proofSkills.filter(skill => matchedProofSkills.some(match => canonicalSkill(match) === canonicalSkill(skill)))
    : matchedProofSkills
  ).slice(0, proofSlots)
  const plannedDepth = proofDepthCount(qCount, (selectedProofSkills.length || autoProofSkills.length) || 1)
  const generalCount = Math.max(0, qCount - selectedProofSkills.length * proofDepthCount(qCount, selectedProofSkills.length))

  // A new resume starts the proof selection fresh. Changing stacks keeps the
  // user's explicit choices but drops skills that no longer match.
  useEffect(() => {
    setProofTouched(false)
    setProofSkills([])
  }, [resumeData])

  const toggleStack = (stack) => {
    setSelectedStacks(prev =>
      prev.includes(stack) ? prev.filter(s => s !== stack) : [...prev, stack]
    )
  }

  const toggleProofSkill = (skill) => {
    if (!proofTouched) {
      const base = selectedProofSkills
      setProofSkills(base.some(item => canonicalSkill(item) === canonicalSkill(skill))
        ? base.filter(item => canonicalSkill(item) !== canonicalSkill(skill))
        : base.length >= proofSlots ? base : [...base, skill])
      setProofTouched(true)
      return
    }

    setProofSkills(prev => {
      const exists = prev.some(item => canonicalSkill(item) === canonicalSkill(skill))
      if (exists) return prev.filter(item => canonicalSkill(item) !== canonicalSkill(skill))
      if (prev.length >= proofSlots) return prev
      return [...prev, skill]
    })
  }

  const toggleType = (t) => {
    setQTypes(prev =>
      prev.includes(t)
        ? prev.length > 1 ? prev.filter(x => x !== t) : prev  // keep at least 1
        : [...prev, t]
    )
  }

  const handleGenerate = async () => {
    if (!resumeData) { setGenError('Please upload your resume first'); return }
    if (selectedStacks.length === 0) { setGenError('Please select at least one tech stack'); return }

    setGenError('')
    setGenerating(true)

    try {
      const r = await testAPI.generate({
        resumeText:    resumeData.rawText,
        resumeSummary: resumeData.summary,
        resumeSkills:  resumeData.skills || [],
        candidateName: resumeData.name,
        candidateExp:  resumeData.experience,
        candidateEdu:  resumeData.education,
        selectedStacks,
        proofSkills: selectedProofSkills,
        difficulty,
        questionCount: qCount,
        questionTypes: qTypes,
        timeLimit:     timed ? qCount * timePerQ : 0,
        level,
        tone,
      })
      if (!r.data?.sessionId) throw new Error('The server did not return a session. Please try again.')
      navigate(`/test/${r.data.sessionId}`)
    } catch (e) {
      setGenError(messageFrom(e, 'Failed to generate test. Please try again.'))
      setGenerating(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#fcfcff] dark:bg-slate-950 transition-colors duration-300 overflow-x-hidden">
  
       <nav className="fixed top-0 inset-x-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-100 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button onClick={() => navigate('/')} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors group">
               <ArrowLeft className="w-5 h-5 text-slate-500 group-hover:text-primary-600 transition-colors" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-600 to-indigo-500 flex items-center justify-center">
                <Brain className="w-3.5 h-3.5 text-white" />
              </div>
              <span className="font-bold text-slate-900 dark:text-white text-base">Setup Interview</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </nav>

      {/* Hero Header */}
      <div className="pt-24 pb-12 px-4 relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-64 bg-primary-500/5 blur-[120px] pointer-events-none" />
        <div className="max-w-6xl mx-auto text-center relative">
           <h1 className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">
             Ready to Start?
           </h1>
           <p className="text-slate-500 dark:text-slate-400 text-lg max-w-2xl mx-auto">
             Upload your resume and customize your test parameters. AI will handle the rest.
           </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          <div className="hidden lg:block lg:col-span-3 sticky top-24 space-y-8">
             {[
               { id: 1, label: 'Resume Analysis', active: !resumeData },
               { id: 2, label: 'Tech Stack', active: resumeData && selectedStacks.length === 0 },
               { id: 3, label: 'Configuration', active: selectedStacks.length > 0 },
             ].map((s, i) => (
               <div key={s.id} className="flex items-center gap-4 group">
                 <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm transition-all shadow-sm ${
                   s.active ? 'bg-primary-600 text-white shadow-primary-500/20' : 'bg-slate-100 dark:bg-slate-900 text-slate-400'
                 }`}>
                   {s.id}
                 </div>
                 <div className="flex flex-col">
                   <span className={`text-xs font-bold uppercase tracking-widest transition-colors ${s.active ? 'text-primary-600' : 'text-slate-400'}`}>Step {s.id}</span>
                   <span className={`font-bold text-sm transition-colors ${s.active ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>{s.label}</span>
                 </div>
               </div>
             ))}
          </div>

          <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-2 gap-8">

            <div className="space-y-8">
              <section className="card p-6 border-transparent hover:border-primary-100 dark:hover:border-primary-900/50">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                   <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center">
                    <FileText className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                   </div>
                   Resume Details
                </h2>
                <UploadSection onParsed={setResumeData} />
              </section>

              <section className="card p-6 border-transparent">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Experience Level</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {LEVELS.map(l => (
                    <button
                      key={l.id}
                      onClick={() => setLevel(l.id)}
                      className={`p-4 rounded-2xl border-2 text-left transition-all ${
                        level === l.id
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 shadow-lg shadow-primary-500/5'
                          : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/50 hover:border-primary-200 dark:hover:border-primary-800'
                      }`}
                    >
                      <p className={`font-bold text-sm mb-1 ${level === l.id ? 'text-primary-700 dark:text-primary-400' : 'text-slate-900 dark:text-white'}`}>{l.label}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">{l.sub} · {l.desc}</p>
                    </button>
                  ))}
                </div>
              </section>
            </div>

            {/* Test Configuration */}
            <div className="space-y-8">
              <section className="card p-6 border-transparent">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-primary-600" /> Tech Stack to Test
                </h2>
                <div className="space-y-5">
                  {Object.entries(STACKS).map(([category, techs]) => (
                    <div key={category}>
                      <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-3">{category}</p>
                      <div className="flex flex-wrap gap-2">
                        {techs.map(tech => (
                          <button
                            key={tech}
                            onClick={() => toggleStack(tech)}
                            className={`px-3 py-2 rounded-xl text-xs font-bold border-2 transition-all ${
                              selectedStacks.includes(tech)
                                ? 'border-primary-500 bg-primary-600 text-white shadow-lg shadow-primary-500/20'
                                : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 hover:border-primary-200 dark:hover:border-primary-800'
                            }`}
                          >
                            {tech}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                {selectedStacks.length > 0 && (
                   <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 p-3 bg-primary-50 dark:bg-primary-900/20 rounded-xl border border-primary-100 dark:border-primary-800/50">
                     <p className="text-xs font-bold text-primary-700 dark:text-primary-400">{selectedStacks.length} stack{selectedStacks.length > 1 ? 's' : ''} selected</p>
                   </motion.div>
                )}
              </section>

              {/* Resume Proof Score */}
              {matchedProofSkills.length > 0 && (
                <motion.section
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="card p-6 border-transparent overflow-hidden relative"
                >
                  <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-indigo-500/10 blur-2xl pointer-events-none" />
                  <div className="relative">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-indigo-500" /> Resume Proof Score
                      </h2>
                      <span className="px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-300">
                        {selectedProofSkills.length}/{matchedProofSkills.length}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                      {selectedProofSkills.length > 0
                        ? `AI will verify these skills with ${plannedDepth} increasingly deep question${plannedDepth > 1 ? 's' : ''} each, then label them Proven, Shaky or Not Shown.`
                        : `Select the skills you want to prove. Each one gets ${plannedDepth} increasingly deep question${plannedDepth > 1 ? 's' : ''}.`}
                    </p>
                    <Link to="/project-deepdive" className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 mb-4">
                      <span>Try Project Deep-dive (explain a resume project)</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>

                    <div className="flex flex-wrap gap-2">
                      {matchedProofSkills.map(skill => {
                        const active = selectedProofSkills.some(item => canonicalSkill(item) === canonicalSkill(skill))
                        const atLimit = !active && selectedProofSkills.length >= proofSlots
                        return (
                          <button
                            key={skill}
                            type="button"
                            onClick={() => toggleProofSkill(skill)}
                            disabled={atLimit}
                            title={atLimit ? `Your test can verify up to ${proofSlots} skills` : skill}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border-2 transition-all ${
                              active
                                ? 'border-indigo-500 bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                                : atLimit
                                  ? 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-slate-300 dark:text-slate-600 cursor-not-allowed'
                                  : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 hover:border-indigo-200 dark:hover:border-indigo-800'
                            }`}
                          >
                            {active ? <CheckCircle className="w-3.5 h-3.5" /> : atLimit ? <Lock className="w-3 h-3 text-slate-300 dark:text-slate-600" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                            {skill}
                          </button>
                        )
                      })}
                    </div>

                    {matchedProofSkills.length > proofSlots && (
                      <p className="mt-3 text-[11px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-900/50 rounded-xl px-3 py-2 leading-relaxed">
                        Your {qCount}-question test can verify up to {proofSlots} skill{proofSlots > 1 ? 's' : ''}. Pick the ones you most want to prove.
                      </p>
                    )}

                    <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                      <span className="text-slate-500 dark:text-slate-400">
                        {selectedProofSkills.length > 0
                          ? `${generalCount} general + ${selectedProofSkills.length * proofDepthCount(qCount, selectedProofSkills.length)} resume-proof questions`
                          : 'No skills selected — this test will only use general questions.'}
                      </span>
                      {selectedProofSkills.length > 0 && (
                        <button
                          type="button"
                          onClick={() => { setProofTouched(true); setProofSkills([]) }}
                          className="text-slate-400 hover:text-red-500 transition-colors"
                        >
                          Skip proof questions
                        </button>
                      )}
                    </div>
                  </div>
                </motion.section>
              )}

              {/* Advanced Config */}
              <section className="card p-6 border-transparent space-y-6">
                 <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">Test Settings</h2>
                    <div className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-full text-[10px] font-black text-slate-500 uppercase tracking-widest">Advanced</div>
                 </div>

                 {/* Question Count */}
                 <div>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Total Questions</p>
                    <div className="flex gap-2">
                      {COUNTS.map(c => (
                        <button key={c} onClick={() => setQCount(c)}
                          className={`flex-1 py-3 rounded-xl border-2 font-black transition-all ${
                            qCount === c ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400' : 'border-slate-100 dark:border-slate-800 dark:bg-slate-900/50 text-slate-400'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                 </div>

                 {/* Question Types */}
                 <div>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Question Types</p>
                    <div className="flex flex-wrap gap-2">
                      {Q_TYPES.map(t => {
                        const active = qTypes.includes(t.id)
                        return (
                          <button key={t.id} onClick={() => toggleType(t.id)} title={t.sub}
                            className={`px-3 py-2 rounded-xl text-xs font-bold border-2 transition-all ${
                              active
                                ? 'border-primary-500 bg-primary-600 text-white shadow-lg shadow-primary-500/20'
                                : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 hover:border-primary-200 dark:hover:border-primary-800'
                            }`}
                          >
                            {t.label}
                          </button>
                        )
                      })}
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-2 font-medium">Keep at least one selected.</p>
                 </div>

                 {/* Difficulty Distribution */}
                 <div>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Difficulty Mix</p>
                    <div className="grid grid-cols-3 gap-2">
                      {DIFFICULTY_PRESETS.map(p => {
                        const active = difficulty.easy === p.value.easy
                          && difficulty.medium === p.value.medium
                          && difficulty.hard === p.value.hard
                        return (
                          <button key={p.id} onClick={() => setDifficulty(p.value)}
                            className={`p-3 rounded-xl border-2 text-center transition-all ${
                              active
                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                                : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/50 hover:border-primary-200 dark:hover:border-primary-800'
                            }`}
                          >
                            <span className={`block text-xs font-black ${active ? 'text-primary-700 dark:text-primary-400' : 'text-slate-600 dark:text-slate-400'}`}>{p.label}</span>
                            <span className="block text-[10px] text-slate-400 mt-0.5">{p.sub}</span>
                          </button>
                        )
                      })}
                    </div>
                 </div>

                 {/* Interview Style */}
                 <div>
                    <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Interview Style</p>
                    <div className="grid grid-cols-2 gap-2">
                      {TONES.map(t => (
                        <button key={t.id} onClick={() => setTone(t.id)}
                          className={`px-3 py-2.5 rounded-xl text-xs font-bold border-2 text-left transition-all ${
                            tone === t.id
                              ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                              : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 hover:border-primary-200 dark:hover:border-primary-800'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                 </div>

                 {/* Time per question */}
                 {timed && (
                   <div>
                      <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3">Time per Question</p>
                      <div className="flex gap-2">
                        {TIME_PER_Q_OPTIONS.map(s => (
                          <button key={s} onClick={() => setTimePerQ(s)}
                            className={`flex-1 py-2.5 rounded-xl border-2 text-xs font-black transition-all ${
                              timePerQ === s
                                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400'
                                : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/50 text-slate-400'
                            }`}
                          >
                            {s}s
                          </button>
                        ))}
                      </div>
                   </div>
                 )}

                 {/* Timer Toggle */}
                 <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/50 rounded-2xl">
                    <div className="flex items-center gap-3">
                       <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm">
                          <Clock className={`w-5 h-5 ${timed ? 'text-primary-600' : 'text-slate-400'}`} />
                       </div>
                       <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">Enable Timer</p>
                          <p className="text-xs text-slate-500">{timePerQ}s per question</p>
                       </div>
                    </div>
                    <button onClick={() => setTimed(!timed)}
                      className={`w-12 h-6 rounded-full transition-colors relative ${timed ? 'bg-primary-600' : 'bg-slate-300 dark:bg-slate-700'}`}>
                       <motion.div animate={{ x: timed ? 26 : 2 }} className="absolute top-1 left-0 w-4 h-4 bg-white rounded-full shadow-md" />
                    </button>
                 </div>

                 {genError && (
                    <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/50 rounded-2xl flex items-start gap-3">
                       <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                       <p className="text-xs font-bold text-red-600 dark:text-red-400 leading-relaxed">{genError}</p>
                    </div>
                 )}

                 <button
                    onClick={handleGenerate}
                    disabled={generating || !resumeData || selectedStacks.length === 0}
                    className="w-full py-5 bg-gradient-to-r from-primary-600 to-indigo-600 text-white font-black rounded-2xl text-lg
                               hover:shadow-2xl hover:shadow-primary-500/30 hover:scale-[1.02] active:scale-[0.98] transition-all
                               disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-3 shadow-xl shadow-primary-500/10"
                  >
                    {generating ? (
                      <>
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <span>Crafting Test…</span>
                      </>
                    ) : (
                      <>
                        <span>Start Interview</span>
                        <ChevronRight className="w-6 h-6" />
                      </>
                    )}
                 </button>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
