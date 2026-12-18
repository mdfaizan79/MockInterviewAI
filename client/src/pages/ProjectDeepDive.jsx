import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertCircle, CheckCircle2, ChevronRight, Edit3, FolderKanban, Lightbulb,
  Loader2, Pencil, Plus, Sparkles, Trash2, Wand2,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Button from '../components/ui/Button'
import Badge from '../components/ui/Badge'
import { useToast } from '../components/ui/Toast'
import { profileAPI, projectDeepDiveAPI, messageFrom } from '../services/api'
import { formatDate } from '../lib/formatters'
import { cx } from '../components/ui/cx'

const AREAS = [
  { id: 'purpose', label: 'Purpose', hint: 'What was the project for? What problem did it solve?' },
  { id: 'role', label: 'Personal role', hint: 'What did you personally own/build? Be specific about your contribution.' },
  { id: 'design', label: 'Design choices', hint: 'What key tech/design choices did you make and why?' },
  { id: 'hard_problem', label: 'Hard problem', hint: 'A real challenge you hit and how you solved it.' },
  { id: 'scaling', label: 'Scaling', hint: 'How would it handle more users/data/load? What would bottleneck first?' },
  { id: 'improvements', label: 'Improvements', hint: 'What would you improve next, and why?' },
]

const MIN_ANSWER_CHARS = 10
const manualStorageKey = (userId) => `mockai_project_deepdive_manual_${userId || 'anonymous'}`

const emptyAnswers = () => Object.fromEntries(AREAS.map(area => [area.id, '']))
const emptyProject = () => ({ id: null, source: 'manual', name: '', description: '', tech: [], techText: '' })

const normalizeProject = (project, index, source) => ({
  id: source === 'resume' ? `resume-${index}` : (project.id || `manual-${Date.now()}-${index}`),
  source,
  name: String(project.name || '').trim(),
  description: String(project.description || '').trim(),
  tech: Array.isArray(project.tech)
    ? project.tech.map(item => String(item || '').trim()).filter(Boolean)
    : String(project.techText || '').split(',').map(item => item.trim()).filter(Boolean),
})

const toDraft = (project) => ({
  ...project,
  techText: (project.tech || []).join(', '),
})

const draftToProject = (draft, id, source) => ({
  id,
  source,
  name: String(draft.name || '').trim(),
  description: String(draft.description || '').trim(),
  tech: String(draft.techText || '').split(',').map(item => item.trim()).filter(Boolean),
})

const sameProjectName = (project, selected) => (
  String(project?.name || '').trim().toLowerCase() === String(selected?.name || '').trim().toLowerCase()
)

const readManualProjects = (userId) => {
  try {
    const raw = window.localStorage.getItem(manualStorageKey(userId))
    const parsed = raw ? JSON.parse(raw) : []
    return (Array.isArray(parsed) ? parsed : [])
      .map((item, index) => normalizeProject(item, index, 'manual'))
      .filter(item => item.name || item.description)
  } catch {
    return []
  }
}

const writeManualProjects = (userId, projects) => {
  try {
    window.localStorage.setItem(
      manualStorageKey(userId),
      JSON.stringify(projects.filter(p => p.source === 'manual').map(({ id, name, description, tech }) => ({
        id, name, description, tech,
      }))),
    )
  } catch {
    // Storage can be disabled; in-memory edits still work for this session.
  }
}

const answersFromReport = (doc) => {
  const next = emptyAnswers()
  for (const area of AREAS) next[area.id] = String(doc?.answers?.[area.id] || '')
  return next
}

function ScorePill({ score }) {
  const tone = score >= 75
    ? 'bg-lime-400/15 text-lime-300 border-lime-400/30'
    : score >= 55
      ? 'bg-amber-400/15 text-amber-300 border-amber-400/30'
      : 'bg-rose-400/15 text-rose-300 border-rose-400/30'
  return <span className={cx('inline-flex min-h-9 shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-bold', tone)}>{score}/100</span>
}

export default function ProjectDeepDive() {
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState('anonymous')
  const [projects, setProjects] = useState([])
  const [reports, setReports] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [draft, setDraft] = useState(emptyProject())
  const [editing, setEditing] = useState(false)
  const [isNew, setIsNew] = useState(false)
  const [savingProject, setSavingProject] = useState(false)
  const [answers, setAnswers] = useState(emptyAnswers)
  const [followUps, setFollowUps] = useState([])
  const [followUpAnswers, setFollowUpAnswers] = useState({})
  const [followUpsLoading, setFollowUpsLoading] = useState(false)
  const [reportLoading, setReportLoading] = useState(false)
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const selectedProject = projects.find(project => project.id === selectedId) || null

  const applyReportDoc = (doc) => {
    if (!doc) {
      setReport(null)
      setFollowUps([])
      setFollowUpAnswers({})
      setAnswers(emptyAnswers())
      return
    }
    setReport(doc.report || null)
    setAnswers(answersFromReport(doc))
    const savedFollowUps = Array.isArray(doc.followUpAnswers) ? doc.followUpAnswers : []
    const items = savedFollowUps.map((item, index) => ({
      id: `saved-${index}`,
      area: item.area || 'design',
      question: item.question || '',
    })).filter(item => item.question)
    const answerMap = {}
    savedFollowUps.forEach((item, index) => {
      if (item.question) answerMap[`saved-${index}`] = item.answer || ''
    })
    setFollowUps(items)
    setFollowUpAnswers(answerMap)
  }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const [profileResult, reportsResult] = await Promise.allSettled([
          profileAPI.get(),
          projectDeepDiveAPI.list(),
        ])
        if (cancelled) return

        const profileUser = profileResult.status === 'fulfilled' ? profileResult.value?.data?.user : null
        const savedReports = reportsResult.status === 'fulfilled'
          ? (reportsResult.value?.data?.data?.reports || [])
          : []
        const uid = profileUser?.id || 'anonymous'
        setUserId(uid)

        const resumeItems = (profileUser?.savedResume?.projectItems || [])
          .map((item, index) => normalizeProject(item, index, 'resume'))
          .filter(item => item.name || item.description)
        const manualItems = readManualProjects(uid)
        const allProjects = [...resumeItems, ...manualItems]

        setProjects(allProjects)
        setReports(savedReports)

        const query = searchParams.get('project')
        let chosen = null
        if (query) {
          const needle = query.toLowerCase()
          chosen = allProjects.find(project => (
            project.id === query || project.name.toLowerCase() === needle
          )) || null
        }
        if (!chosen && allProjects.length > 0) chosen = allProjects[0]
        if (!chosen && savedReports.length > 0) {
          chosen = allProjects.find(project => sameProjectName(savedReports[0].project, project)) || null
        }

        if (chosen) {
          setSelectedId(chosen.id)
          setDraft(toDraft(chosen))
          const saved = savedReports.find(item => sameProjectName(item.project, chosen))
          if (saved) {
            applyReportDoc(saved)
            setNotice(`Saved deep-dive report for "${chosen.name}" restored.`)
          }
        } else {
          setEditing(true)
          setIsNew(true)
          setDraft(emptyProject())
        }
      } catch (loadError) {
        if (!cancelled) setError(messageFrom(loadError, 'Could not load your saved projects.'))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
    // Only run once on mount using the initial query param.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const updateParam = (projectId) => {
    if (projectId) setSearchParams({ project: projectId }, { replace: true })
    else setSearchParams({}, { replace: true })
  }

  const pickProject = (project) => {
    setSelectedId(project.id)
    setDraft(toDraft(project))
    setEditing(false)
    setIsNew(false)
    const saved = reports.find(item => sameProjectName(item.project, project))
    applyReportDoc(saved)
    setError('')
    setNotice(saved ? `Saved deep-dive report for "${project.name}" restored.` : '')
    updateParam(project.id)
  }

  const startEditSelected = () => {
    if (!selectedProject) return
    setDraft(toDraft(selectedProject))
    setIsNew(false)
    setEditing(true)
    setError('')
    setNotice('')
  }

  const cancelEdit = () => {
    if (selectedProject) {
      setDraft(toDraft(selectedProject))
      setEditing(false)
      setIsNew(false)
    } else if (projects.length > 0) {
      pickProject(projects[0])
    }
  }

  const addManual = () => {
    setSelectedId(null)
    setDraft(emptyProject())
    setEditing(true)
    setIsNew(true)
    applyReportDoc(null)
    setError('')
    setNotice('')
    updateParam(null)
  }

  const persistResumeProjects = async (nextProjects) => {
    const projectItems = nextProjects
      .filter(project => project.source === 'resume')
      .map(({ name, description, tech }) => ({ name, description, tech }))
    await profileAPI.updateProjects(projectItems)
  }

  const saveProject = async () => {
    setError('')
    setNotice('')
    const name = draft.name.trim()
    if (!name) {
      setError('Project name is required.')
      return
    }
    const source = isNew ? 'manual' : (draft.source || 'manual')
    const id = isNew ? `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` : draft.id
    const savedProject = draftToProject({ ...draft, name }, id, source)
    const nextProjects = isNew
      ? [...projects, savedProject]
      : projects.map(project => (project.id === id ? savedProject : project))

    setSavingProject(true)
    try {
      if (source === 'resume') await persistResumeProjects(nextProjects)
      setProjects(nextProjects)
      writeManualProjects(userId, nextProjects)
      setSelectedId(savedProject.id)
      setDraft(toDraft(savedProject))
      setEditing(false)
      setIsNew(false)
      updateParam(savedProject.id)
      if (isNew) applyReportDoc(null)
      const message = source === 'resume'
        ? 'Project updated and saved to your resume profile.'
        : 'Project saved for your deep-dive.'
      setNotice(message)
      toast.success(message)
    } catch (saveError) {
      setError(messageFrom(saveError, 'Could not save project changes.'))
    } finally {
      setSavingProject(false)
    }
  }

  const removeProject = async (project) => {
    setError('')
    setNotice('')
    const nextProjects = projects.filter(item => item.id !== project.id)
    setSavingProject(true)
    try {
      if (project.source === 'resume') await persistResumeProjects(nextProjects)
      setProjects(nextProjects)
      writeManualProjects(userId, nextProjects)
      if (selectedId === project.id) {
        if (nextProjects.length > 0) {
          const first = nextProjects[0]
          setSelectedId(first.id)
          setDraft(toDraft(first))
          setEditing(false)
          setIsNew(false)
          const saved = reports.find(item => sameProjectName(item.project, first))
          applyReportDoc(saved)
          setNotice(saved ? `Saved deep-dive report for "${first.name}" restored.` : '')
          updateParam(first.id)
        } else {
          setSelectedId(null)
          setDraft(emptyProject())
          setEditing(true)
          setIsNew(true)
          applyReportDoc(null)
          updateParam(null)
        }
      }
      const message = project.source === 'resume'
        ? 'Project removed from your resume profile.'
        : 'Project removed.'
      setNotice(message)
    } catch (removeError) {
      setError(messageFrom(removeError, 'Could not remove project.'))
    } finally {
      setSavingProject(false)
    }
  }

  const updateAnswer = (id, value) => setAnswers(prev => ({ ...prev, [id]: value }))

  const missingAreas = () => AREAS
    .filter(area => String(answers[area.id] || '').trim().length < MIN_ANSWER_CHARS)
    .map(area => area.label)

  const projectPayload = () => ({
    name: selectedProject.name,
    description: selectedProject.description,
    tech: selectedProject.tech,
  })

  const getFollowUps = async () => {
    setError('')
    setNotice('')
    if (!selectedProject) {
      setError('Pick or add a project first.')
      return
    }
    const missing = missingAreas()
    if (missing.length > 0) {
      setError(`Answer all 6 areas with a short sentence each before generating follow-ups. Missing: ${missing.join(', ')}.`)
      return
    }
    setFollowUpsLoading(true)
    try {
      const { data } = await projectDeepDiveAPI.followUps({ project: projectPayload(), answers })
      const items = data?.data?.followUps || []
      setFollowUps(items)
      const map = {}
      items.forEach(item => { map[item.id] = '' })
      setFollowUpAnswers(map)
      setReport(null)
      setNotice('Follow-up questions generated based on your answers.')
    } catch (followUpError) {
      setError(messageFrom(followUpError, 'Could not generate follow-up questions.'))
    } finally {
      setFollowUpsLoading(false)
    }
  }

  const getReport = async () => {
    setError('')
    setNotice('')
    if (!selectedProject) {
      setError('Pick or add a project first.')
      return
    }
    const missing = missingAreas()
    if (missing.length > 0) {
      setError(`Answer all 6 areas with a short sentence each. Missing: ${missing.join(', ')}.`)
      return
    }
    setReportLoading(true)
    try {
      const followUpPayload = followUps
        .map(item => ({
          question: item.question,
          area: item.area,
          answer: (followUpAnswers[item.id] || '').trim(),
        }))
        .filter(item => item.answer)
      const { data } = await projectDeepDiveAPI.report({
        project: projectPayload(),
        answers,
        followUpAnswers: followUpPayload,
      })
      const nextReport = data?.data?.report || null
      setReport(nextReport)
      setNotice(nextReport ? 'Deep-dive report ready and saved to your account.' : '')
      if (nextReport) {
        const savedDoc = {
          id: data?.data?.reportId || `report-${Date.now()}`,
          project: data?.data?.project || projectPayload(),
          answers: { ...answers },
          followUpAnswers: followUpPayload,
          report: nextReport,
          createdAt: data?.data?.savedAt || new Date().toISOString(),
        }
        setReports(prev => [savedDoc, ...prev.filter(item => item.id !== savedDoc.id)])
      }
    } catch (reportError) {
      setError(messageFrom(reportError, 'Could not generate the report.'))
    } finally {
      setReportLoading(false)
    }
  }

  const answeredCount = AREAS.filter(area => String(answers[area.id] || '').trim().length >= MIN_ANSWER_CHARS).length

  return (
    <div className="min-h-dvh">
      <AppHeader title="Project Deep-dive" />
      <main className="mx-auto max-w-6xl px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:pt-8 lg:pb-16">
        <div className="mb-8">
          <div className="mb-3 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-violet-400/25 bg-violet-400/10 px-3 py-1.5 text-xs font-semibold text-violet-300">
            <FolderKanban className="h-3.5 w-3.5 shrink-0" aria-hidden /> Extends Resume Proof Score
          </div>
          <h1 className="break-words-safe font-display text-2xl font-bold tracking-tight text-ink xs:text-3xl sm:text-4xl">Project Deep-dive</h1>
          <p className="mt-2 max-w-2xl break-words-safe text-sm leading-relaxed text-ink-muted sm:text-base">
            Pick a resume project and explain it the way a real interviewer would probe it. You’ll get
            follow-ups based only on what you wrote, plus a report on how well you explained each area.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card min-w-0 p-4 xs:p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="min-w-0 break-words-safe font-display text-lg font-bold text-ink xs:text-xl">Projects from your resume</h2>
              <Button size="sm" variant="secondary" onClick={addManual} leftIcon={<Plus className="h-4 w-4 shrink-0" aria-hidden />}>
                Add manually
              </Button>
            </div>

            {loading ? (
              <div className="flex items-center gap-2 break-words-safe text-sm text-ink-muted">
                <Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden /> Loading saved resume projects...
              </div>
            ) : projects.length === 0 ? (
              <div className="break-words-safe rounded-2xl border border-dashed border-[var(--glass-border-strong)] p-4 text-sm text-ink-muted xs:p-5">
                <p className="mb-1 font-semibold text-ink">No project found on your saved resume.</p>
                <p>Add one manually below. You can also re-upload your resume on the Upload page to extract projects automatically.</p>
              </div>
            ) : (
              <div className="mb-4 space-y-2">
                {projects.map(project => {
                  const active = selectedId === project.id
                  return (
                    <div
                      key={project.id}
                      className={cx(
                        'flex min-w-0 items-start gap-1 rounded-2xl border p-2.5 transition xs:gap-2 xs:p-3',
                        active
                          ? 'border-violet-400/50 bg-violet-400/10'
                          : 'border-[var(--glass-border)] bg-white/[0.02] hover:border-violet-400/30',
                      )}
                    >
                      <button type="button" onClick={() => pickProject(project)} className="min-h-11 min-w-0 flex-1 rounded-xl px-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="min-w-0 break-words-safe font-semibold text-ink">{project.name || 'Untitled project'}</p>
                          <span className={cx(
                            'shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide',
                            project.source === 'resume'
                              ? 'border-cyan-400/30 bg-cyan-400/10 text-cyan-300'
                              : 'border-violet-400/30 bg-violet-400/10 text-violet-300',
                          )}>
                            {project.source === 'resume' ? 'Resume' : 'Manual'}
                          </span>
                        </div>
                        <p className="mt-0.5 break-words-safe text-xs leading-relaxed text-ink-muted">
                          {project.description || project.tech.join(', ') || 'No description'}
                        </p>
                      </button>
                      <div className="flex shrink-0 items-center gap-0.5 xs:gap-1">
                        <button
                          type="button"
                          onClick={() => { pickProject(project); setDraft(toDraft(project)); setIsNew(false); setEditing(true); setError(''); setNotice('') }}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted transition hover:bg-white/[0.06] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                          aria-label={`Edit ${project.name || 'project'}`}
                        >
                          <Pencil className="h-4 w-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeProject(project)}
                          disabled={savingProject}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-ink-muted transition hover:bg-rose-400/10 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)] disabled:opacity-50"
                          aria-label={`Remove ${project.name || 'project'}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {!loading && (
            <div className="mt-5 border-t border-[var(--glass-border)] pt-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <h3 className="break-words-safe font-semibold text-ink">
                  {editing ? (isNew ? 'Add a project' : 'Edit project') : 'Selected project'}
                </h3>
                {selectedProject && !editing && (
                  <button
                    type="button"
                    onClick={startEditSelected}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-violet-300 transition hover:text-violet-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--violet)]"
                  >
                    <Edit3 className="h-4 w-4 shrink-0" aria-hidden /> Edit
                  </button>
                )}
              </div>

              {editing ? (
                <div className="space-y-3">
                  <input
                    className="input-field"
                    autoComplete="off"
                    enterKeyHint="done"
                    aria-label="Project name"
                    placeholder="Project name *"
                    value={draft.name}
                    onChange={event => setDraft(prev => ({ ...prev, name: event.target.value }))}
                  />
                  <textarea
                    className="input-field min-h-[110px] resize-y break-words-safe"
                    autoComplete="off"
                    enterKeyHint="done"
                    aria-label="Short project description"
                    placeholder="Short description (what it does). Use only real details."
                    value={draft.description}
                    onChange={event => setDraft(prev => ({ ...prev, description: event.target.value }))}
                  />
                  <input
                    className="input-field"
                    autoComplete="off"
                    enterKeyHint="done"
                    aria-label="Tech stack"
                    placeholder="Tech stack (comma separated)"
                    value={draft.techText}
                    onChange={event => setDraft(prev => ({ ...prev, techText: event.target.value }))}
                  />
                  <p className="break-words-safe text-[11px] text-ink-muted">
                    {!isNew && draft.source === 'resume'
                      ? 'Saving updates this project in your saved resume profile.'
                      : 'Manually added projects are stored on this device.'}
                  </p>
                  <div className="flex flex-col gap-2 xs:flex-row xs:flex-wrap">
                    <Button type="button" onClick={saveProject} loading={savingProject} disabled={savingProject} className="w-full xs:w-auto">
                      {!savingProject && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />}
                      {isNew ? 'Add project' : 'Save project'}
                    </Button>
                    {(selectedProject || projects.length > 0) && (
                      <Button type="button" variant="secondary" onClick={cancelEdit} disabled={savingProject} className="w-full xs:w-auto">
                        Cancel
                      </Button>
                    )}
                  </div>
                </div>
              ) : selectedProject ? (
                <div className="min-w-0 rounded-2xl border border-[var(--glass-border)] bg-white/[0.03] p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="min-w-0 break-words-safe font-semibold text-ink">{selectedProject.name}</p>
                    {reports.some(item => sameProjectName(item.project, selectedProject)) && (
                      <Badge tone="lime">Saved report</Badge>
                    )}
                  </div>
                  <p className="mt-1 break-words-safe text-sm text-ink-muted">
                    {selectedProject.description || 'Add a short description so follow-ups stay grounded in your real project.'}
                  </p>
                  {selectedProject.tech.length > 0 && (
                    <p className="mt-2 break-words-safe text-xs text-ink-muted">Tech: {selectedProject.tech.join(', ')}</p>
                  )}
                </div>
              ) : (
                <p className="text-sm text-ink-muted">Select a project above or add one manually to start.</p>
              )}
            </div>
            )}
          </motion.div>

          {!loading && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card min-w-0 p-4 xs:p-5 sm:p-6">
            <h2 className="mb-2 break-words-safe font-display text-lg font-bold text-ink xs:text-xl">What the deep-dive checks</h2>
            <p className="mb-4 break-words-safe text-sm leading-relaxed text-ink-muted">
              All 6 areas are evaluated for clarity, your personal ownership, technical reasoning,
              evidence, and realism. Follow-ups and feedback stay grounded in what you wrote — no invented project facts.
            </p>
            <div className="space-y-3">
              {AREAS.map((area, index) => {
                const ready = String(answers[area.id] || '').trim().length >= MIN_ANSWER_CHARS
                return (
                  <div key={area.id} className="flex gap-3 text-sm">
                    <div className={cx(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold',
                      ready ? 'bg-lime-400/15 text-lime-300' : 'bg-violet-400/10 text-violet-300',
                    )}>
                      {ready ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> : index + 1}
                    </div>
                    <div className="min-w-0">
                      <p className="break-words-safe font-semibold text-ink">{area.label}</p>
                      <p className="break-words-safe text-ink-muted">{area.hint}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </motion.div>
          )}
        </div>

        {!loading && (
        <div className="card mt-8 min-w-0 p-4 xs:p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="break-words-safe font-display text-lg font-bold text-ink xs:text-xl">Deep-dive questions</h2>
              <p className="mt-1 break-words-safe text-sm text-ink-muted">
                Answer all 6 areas in your own words. Specifics beat buzzwords.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedProject && <Badge tone="violet">{selectedProject.name}</Badge>}
              <Badge tone={answeredCount === AREAS.length ? 'lime' : 'neutral'}>{answeredCount}/6 ready</Badge>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {AREAS.map(area => {
              const value = answers[area.id] || ''
              const ready = value.trim().length >= MIN_ANSWER_CHARS
              return (
                <div key={area.id} className="min-w-0">
                  <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor={`deepdive-${area.id}`} className="min-w-0 break-words-safe text-sm font-semibold text-ink">{area.label}</label>
                    <span className={cx('shrink-0 text-[10px] font-semibold', ready ? 'text-lime-300' : 'text-ink-muted')}>
                      {ready ? 'Ready' : `Min ${MIN_ANSWER_CHARS} chars`}
                    </span>
                  </div>
                  <p className="mb-2 break-words-safe text-xs text-ink-muted">{area.hint}</p>
                  <textarea
                    id={`deepdive-${area.id}`}
                    rows={4}
                    autoComplete="off"
                    enterKeyHint="done"
                    className="input-field min-h-[120px] resize-y break-words-safe"
                    value={value}
                    onChange={event => updateAnswer(area.id, event.target.value)}
                    placeholder="Your answer..."
                  />
                </div>
              )
            })}
          </div>

          {error && (
            <div role="alert" className="mt-5 flex min-w-0 gap-2 break-words-safe rounded-xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span className="min-w-0 break-words-safe">{error}</span>
            </div>
          )}
          {notice && (
            <div role="status" className="mt-5 flex min-w-0 gap-2 break-words-safe rounded-xl border border-lime-400/30 bg-lime-400/10 px-4 py-3 text-sm text-lime-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /><span className="min-w-0 break-words-safe">{notice}</span>
            </div>
          )}

          <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 -mx-4 mt-6 flex flex-col gap-2 border-t border-[var(--glass-border)] bg-[color:var(--glass-bg-strong)] px-4 py-3 backdrop-blur-xl xs:flex-row xs:gap-3 sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
            <Button
              type="button"
              variant="secondary"
              onClick={getFollowUps}
              loading={followUpsLoading}
              disabled={followUpsLoading || reportLoading}
              className="w-full xs:w-auto"
              leftIcon={!followUpsLoading ? <Wand2 className="h-4 w-4 shrink-0" aria-hidden /> : null}
            >
              {followUpsLoading ? 'Generating follow-ups…' : 'Generate follow-ups'}
            </Button>
            <Button
              type="button"
              onClick={getReport}
              loading={reportLoading}
              disabled={reportLoading || followUpsLoading}
              className="w-full xs:w-auto"
              leftIcon={!reportLoading ? <Sparkles className="h-4 w-4 shrink-0" aria-hidden /> : null}
            >
              {reportLoading ? 'Building report…' : 'Get deep-dive report'}
            </Button>
          </div>
        </div>
        )}

        {followUps.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card mt-6 min-w-0 p-4 xs:p-5 sm:p-6">
            <h2 className="mb-1 break-words-safe font-display text-lg font-bold text-ink xs:text-xl">Follow-up questions</h2>
            <p className="mb-5 break-words-safe text-sm text-ink-muted">
              Based on your answers (no invented project details). Answer them, then generate the report again for a fuller evaluation.
            </p>
            <div className="space-y-4">
              {followUps.map((followUp, index) => (
                <div key={followUp.id || index} className="min-w-0 rounded-2xl border border-[var(--glass-border)] bg-white/[0.02] p-4">
                  <p className="mb-2 break-words-safe text-sm font-semibold text-ink">
                    <span className="mr-2 text-violet-300">Follow-up {index + 1}</span>
                    {followUp.question}
                  </p>
                  <textarea
                    rows={3}
                    autoComplete="off"
                    enterKeyHint="done"
                    className="input-field min-h-[90px] resize-y break-words-safe"
                    value={followUpAnswers[followUp.id] || ''}
                    onChange={event => setFollowUpAnswers(prev => ({ ...prev, [followUp.id]: event.target.value }))}
                    placeholder="Your answer..."
                  />
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {report && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6 space-y-6">
            <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
              <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-violet-300">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden /> Project deep-dive report
                  </p>
                  <h2 className="mt-1 break-words-safe font-display text-xl font-bold text-ink xs:text-2xl">
                    {selectedProject?.name || 'Project report'}
                  </h2>
                  <p className="mt-2 max-w-3xl break-words-safe text-sm leading-relaxed text-ink-muted">{report.summary}</p>
                </div>
                <div className="shrink-0 rounded-2xl border border-violet-400/25 bg-violet-400/10 px-5 py-4 text-center">
                  <p className="text-3xl font-bold text-violet-300">{report.overallScore}</p>
                  <p className="mt-1 text-xs text-ink-muted">Overall / 100</p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {(report.areaReports || []).map(area => (
                <div key={area.area} className="card min-w-0 p-4 xs:p-5">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="min-w-0 break-words-safe font-semibold text-ink">{area.label}</h3>
                    <ScorePill score={Number(area.score) || 0} />
                  </div>
                  <p className="mb-2 break-words-safe text-xs font-semibold uppercase tracking-wide text-ink-muted">{area.verdict}</p>
                  <p className="break-words-safe text-sm text-ink-muted">{area.feedback}</p>
                  {area.missing?.length > 0 && (
                    <p className="mt-3 break-words-safe text-sm text-amber-300">
                      <span className="font-semibold">Missing:</span> {area.missing.join(' ')}
                    </p>
                  )}
                  {area.improve && (
                    <p className="mt-2 break-words-safe text-sm text-lime-300">
                      <span className="font-semibold">Improve:</span> {area.improve}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                <h3 className="mb-3 flex flex-wrap items-center gap-2 break-words-safe font-display text-base font-bold text-ink xs:text-lg">
                  <AlertCircle className="h-5 w-5 shrink-0 text-amber-300" aria-hidden /> Weak points
                </h3>
                <ul className="space-y-2 break-words-safe text-sm text-ink-muted">
                  {(report.weakPoints || []).map((weakPoint, index) => (
                    <li key={index} className="flex min-w-0 gap-2">
                      <span className="mt-0.5 shrink-0 text-amber-300">•</span><span className="min-w-0 break-words-safe">{weakPoint}</span>
                    </li>
                  ))}
                  {(!report.weakPoints || report.weakPoints.length === 0) && (
                    <li>No major weak points detected.</li>
                  )}
                </ul>
              </div>
              <div className="card min-w-0 p-4 xs:p-5 sm:p-6">
                <h3 className="mb-3 flex flex-wrap items-center gap-2 break-words-safe font-display text-base font-bold text-ink xs:text-lg">
                  <Lightbulb className="h-5 w-5 shrink-0 text-violet-300" aria-hidden /> How to improve
                </h3>
                <ul className="space-y-2 break-words-safe text-sm text-ink-muted">
                  {(report.improvements || []).map((improvement, index) => (
                    <li key={index} className="flex min-w-0 gap-2">
                      <span className="mt-0.5 shrink-0 text-violet-300">•</span><span className="min-w-0 break-words-safe">{improvement}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </motion.div>
        )}

        {reports.length > 0 && !report && (
          <div className="card mt-6 min-w-0 p-4 xs:p-5">
            <h3 className="mb-3 flex flex-wrap items-center gap-2 break-words-safe font-display text-base font-semibold text-ink">
              <ChevronRight className="h-4 w-4 shrink-0 text-violet-300" aria-hidden /> Saved deep-dive reports
            </h3>
            <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
              {reports.slice(0, 6).map((item) => (
                <div key={item.id} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-[var(--glass-border)] bg-white/[0.02] px-3 py-2.5 text-sm">
                  <div className="min-w-0 flex-1">
                    <p className="break-words-safe font-medium text-ink">{item.project?.name || 'Project'}</p>
                    <p className="break-words-safe text-[11px] text-ink-muted">
                      {item.createdAt ? formatDate(item.createdAt) : 'Saved report'}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-bold text-violet-300">
                    {item.report?.overallScore ?? 0}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
