import { getGeminiModel, parseJSON, withTimeout } from '../utils/resumeFile.js'

const clean = (v, max = 2000) => String(v ?? '').replace(/\u0000/g, ' ').trim().slice(0, max)
const asList = (v, max = 10) => Array.isArray(v) ? v.map(x => clean(x, 120)).filter(Boolean).slice(0, max) : []

const AREAS = [
  { id: 'purpose', label: 'Purpose', prompt: 'What was the project for? What problem did it solve?' },
  { id: 'role', label: 'Personal role', prompt: 'What was your personal role and what did you own?' },
  { id: 'design', label: 'Design choices', prompt: 'What key design/tech choices did you make, and why?' },
  { id: 'hard_problem', label: 'Hard problem', prompt: 'What was a hard problem you faced and how did you solve it?' },
  { id: 'scaling', label: 'Scaling', prompt: 'How would it scale or handle more users/data/load?' },
  { id: 'improvements', label: 'Improvements', prompt: 'What would you improve next, and why?' },
]

const normalizeProject = (p = {}) => ({
  name: clean(p.name, 120),
  description: clean(p.description, 800),
  tech: asList(p.tech, 12),
})

const normalizeAnswers = (answers = {}) => {
  const out = {}
  for (const area of AREAS) out[area.id] = clean(answers?.[area.id], 2000)
  return out
}

const hasEnoughProject = (project) => project.name.length >= 2

function validatePayload(body) {
  const project = normalizeProject(body?.project)
  if (!hasEnoughProject(project)) {
    const err = new Error('Please add a project name before continuing.')
    err.status = 400
    throw err
  }
  const answers = normalizeAnswers(body?.answers)
  const answeredCount = Object.values(answers).filter(v => v.length >= 10).length
  if (answeredCount < 4) {
    const err = new Error('Please answer at least 4 areas with enough detail (a short sentence is not enough).')
    err.status = 400
    throw err
  }
  return { project, answers }
}

const projectContext = (project) => `Project name: ${project.name}
Description (from resume/user): ${project.description || 'Not provided'}
Tech: ${project.tech.join(', ') || 'Not provided'}`

const answerContext = (answers) => AREAS.map(a => `${a.label}: ${answers[a.id] || '(no answer)'}`).join('\n')

export const generateFollowUps = async (req, res) => {
  try {
    const { project, answers } = validatePayload(req.body)
    const model = getGeminiModel()
    const prompt = `You are a senior interviewer running a project deep-dive.
Generate 2 to 4 follow-up questions based ONLY on the project info and the candidate's answers.

STRICT RULES:
- Do NOT invent project details, metrics, users, team size, or technologies the candidate did not mention.
- Every follow-up must directly reference something the candidate said or a gap in their answer.
- Ask for specifics, trade-offs, or evidence.
- Return ONLY valid JSON: {"followUps":[{"id":"f1","area":"purpose|role|design|hard_problem|scaling|improvements","question":"..."}]}

${projectContext(project)}

Candidate answers:
${answerContext(answers)}`

    let followUps = []
    try {
      const result = await withTimeout(model.generateContent(prompt), 45000, 'AI follow-up generation timed out.')
      const parsed = parseJSON(result?.response?.text?.() || '')
      const raw = Array.isArray(parsed?.followUps) ? parsed.followUps : []
      followUps = raw.map((item, i) => ({
        id: clean(item?.id, 20) || `f${i + 1}`,
        area: AREAS.some(a => a.id === clean(item?.area, 40)) ? clean(item?.area, 40) : 'design',
        question: clean(item?.question, 300),
      })).filter(f => f.question.length >= 10).slice(0, 4)
    } catch (e) {
      console.warn('Follow-up generation fallback:', e.message)
    }

    // deterministic fallback
    if (followUps.length < 2) {
      const fallbacks = []
      if (answers.design) fallbacks.push({ id: 'f1', area: 'design', question: `You mentioned "${answers.design.slice(0, 80)}...". What alternative did you consider, and why did you reject it?` })
      if (answers.hard_problem) fallbacks.push({ id: 'f2', area: 'hard_problem', question: 'How did you verify your fix worked, and what would you do differently next time?' })
      if (answers.role) fallbacks.push({ id: 'f3', area: 'role', question: 'Which part did you personally implement end-to-end, and what did others handle?' })
      if (answers.scaling) fallbacks.push({ id: 'f4', area: 'scaling', question: 'What is the first bottleneck you would expect, and how would you measure it?' })
      followUps = fallbacks.filter(f => f.question).slice(0, 3)
    }

    if (!followUps.length) {
      followUps = [{ id: 'f1', area: 'design', question: 'What was the most important technical trade-off in this project, and why did you choose it?' }]
    }

    res.json({ success: true, data: { followUps } })
  } catch (error) {
    const status = error.status || 500
    if (status >= 500) console.error('Project follow-ups error:', error)
    res.status(status).json({ success: false, message: error.message || 'Could not generate follow-up questions.' })
  }
}

const fallbackReport = (project, answers) => {
  const areaReports = AREAS.map(area => {
    const text = answers[area.id] || ''
    const len = text.trim().length
    const score = len >= 250 ? 78 : len >= 120 ? 62 : len >= 40 ? 45 : 20
    const missing = []
    if (len < 40) missing.push('Answer was missing or too short.')
    if (!/\b(i|my|we)\b/i.test(text)) missing.push('Make your personal contribution explicit.')
    if (!/\b(because|so that|therefore|trade-?off|chose|decided)\b/i.test(text) && ['design','scaling','improvements'].includes(area.id)) missing.push('Explain the reason/trade-off behind your choice.')
    return {
      area: area.id,
      label: area.label,
      score,
      verdict: score >= 75 ? 'Clear' : score >= 55 ? 'Partial' : 'Weak',
      feedback: len < 40 ? `You gave very little detail for ${area.label.toLowerCase()}.` : `You covered ${area.label.toLowerCase()} at a basic level, but it can be more specific and evidence-based.`,
      missing,
      improve: `Add concrete details: what you did, why you did it, and what result/constraint mattered for ${area.label.toLowerCase()}.`,
    }
  })
  const overall = Math.round(areaReports.reduce((a,r)=>a+r.score,0) / areaReports.length)
  return {
    overallScore: overall,
    summary: `Your explanation of "${project.name}" shows the basics, but some areas need clearer ownership, reasoning, and evidence. (Automated fallback report.)`,
    areaReports,
    weakPoints: areaReports.filter(r => r.score < 60).map(r => `${r.label}: ${r.missing[0] || 'Needs more specific detail.'}`).slice(0, 5),
    improvements: [
      'Use a simple structure: context → your action → technical reason → result.',
      'State your personal role clearly ("I designed/implemented/fixed...").',
      'When mentioning design choices, include the trade-off and why alternatives were not chosen.',
    ],
  }
}

export const generateDeepDiveReport = async (req, res) => {
  try {
    const { project, answers } = validatePayload(req.body)
    const followUpAnswers = Array.isArray(req.body?.followUpAnswers) ? req.body.followUpAnswers : []
    const cleanedFollowUps = followUpAnswers.map(item => ({
      question: clean(item?.question, 300),
      answer: clean(item?.answer, 2000),
      area: clean(item?.area, 40),
    })).filter(item => item.question && item.answer).slice(0, 6)

    const model = getGeminiModel()
    const prompt = `You are a senior interviewer evaluating a candidate's project deep-dive.
Evaluate ONLY based on the project info and answers provided. Do NOT invent missing project facts.

Return ONLY valid JSON with this shape:
{
  "overallScore": 0-100,
  "summary": "2-3 sentence summary",
  "areaReports": [
    {"area":"purpose|role|design|hard_problem|scaling|improvements","label":"Purpose","score":0-100,"verdict":"Clear|Partial|Weak","feedback":"...","missing":["..."],"improve":"..."}
  ],
  "weakPoints": ["..."],
  "improvements": ["..."]
}

Scoring rubric per area:
- Clarity and specificity
- Personal ownership (what THEY did)
- Technical reasoning/trade-offs
- Evidence/results/constraints
- Honesty/realism (do not reward vague buzzwords)

${projectContext(project)}

Main answers:
${answerContext(answers)}

Follow-up Q&A:
${cleanedFollowUps.length ? cleanedFollowUps.map((f,i)=>`Q${i+1} (${f.area||'follow-up'}): ${f.question}\nA${i+1}: ${f.answer}`).join('\n') : 'None'}

Include all 6 areas in areaReports. Keep feedback practical and specific.`

    let report
    try {
      const result = await withTimeout(model.generateContent(prompt), 60000, 'AI report generation timed out.')
      const parsed = parseJSON(result?.response?.text?.() || '')
      const byArea = new Map()
      for (const item of (Array.isArray(parsed?.areaReports) ? parsed.areaReports : [])) {
        const area = clean(item?.area, 40)
        if (!AREAS.some(a => a.id === area)) continue
        byArea.set(area, {
          area,
          label: AREAS.find(a => a.id === area)?.label || area,
          score: Math.max(0, Math.min(100, Math.round(Number(item?.score) || 0))),
          verdict: ['Clear','Partial','Weak'].includes(clean(item?.verdict, 20)) ? clean(item?.verdict, 20) : 'Partial',
          feedback: clean(item?.feedback, 500),
          missing: asList(item?.missing, 4),
          improve: clean(item?.improve, 400),
        })
      }
      const areaReports = AREAS.map(a => byArea.get(a.id) || {
        area: a.id, label: a.label, score: 40, verdict: 'Weak', feedback: 'Not enough detail provided.', missing: ['Provide a clearer answer.'], improve: `Explain ${a.label.toLowerCase()} with concrete details.`
      })
      report = {
        overallScore: Math.max(0, Math.min(100, Math.round(Number(parsed?.overallScore) || areaReports.reduce((s,r)=>s+r.score,0)/areaReports.length))),
        summary: clean(parsed?.summary, 700) || `Deep-dive report for ${project.name}.`,
        areaReports,
        weakPoints: asList(parsed?.weakPoints, 6),
        improvements: asList(parsed?.improvements, 6),
      }
      if (!report.weakPoints.length) report.weakPoints = areaReports.filter(r=>r.score < 60).map(r=>`${r.label}: ${r.missing[0] || r.feedback}`).slice(0,5)
      if (!report.improvements.length) report.improvements = areaReports.filter(r=>r.score < 75).map(r=>r.improve).filter(Boolean).slice(0,5)
    } catch (e) {
      console.warn('Deep-dive AI report fallback:', e.message)
      report = fallbackReport(project, answers)
    }

    res.json({ success: true, data: { project, report } })
  } catch (error) {
    const status = error.status || 500
    if (status >= 500) console.error('Project deep-dive report error:', error)
    res.status(status).json({ success: false, message: error.message || 'Could not generate deep-dive report.' })
  }
}
