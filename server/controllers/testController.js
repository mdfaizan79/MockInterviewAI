import { GoogleGenerativeAI } from '@google/generative-ai'
import TestSession from '../models/TestSession.js'
import { ownsSession } from '../middleware/auth.js'

const ALLOWED_TYPES = ['mcq', 'true_false', 'fill_blank', 'short_answer', 'code_output']
const DIFFICULTIES = ['easy', 'medium', 'hard']

const getModel = () => {
  if (!process.env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not configured on the server')
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  return genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' })
}

// ─── Helpers ────────────────────────────────────────────────

const withTimeout = (promise, ms, message) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(message)), ms)
  timer.unref?.()
  promise.then(
    value => { clearTimeout(timer); resolve(value) },
    error => { clearTimeout(timer); reject(error) },
  )
})

const callGemini = async (prompt, timeoutMs = 120000) => {
  const result = await withTimeout(
    getModel().generateContent(prompt),
    timeoutMs,
    'The AI request timed out. Please try again.',
  )
  const text = result?.response?.text?.()
  if (!text?.trim()) throw new Error('The AI returned an empty response')
  return text
}

/** Extract the first JSON value from a model response, even if it is fenced. */
const parseJSON = (text) => {
  const cleaned = String(text || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')

  const starts = [cleaned.indexOf('{'), cleaned.indexOf('[')].filter(i => i >= 0)
  if (!starts.length) throw new Error('The AI returned an invalid response. Please try again.')

  const start = Math.min(...starts)
  const closing = cleaned[start] === '[' ? ']' : '}'
  const end = cleaned.lastIndexOf(closing)
  if (end < start) throw new Error('The AI returned an invalid response. Please try again.')

  try {
    return JSON.parse(cleaned.slice(start, end + 1))
  } catch {
    throw new Error('The AI returned malformed JSON. Please try again.')
  }
}

const parseQuestions = (text) => {
  const parsed = parseJSON(text)
  if (Array.isArray(parsed)) return parsed
  if (Array.isArray(parsed?.questions)) return parsed.questions
  if (Array.isArray(parsed?.data)) return parsed.data
  throw new Error('The AI did not return a question list. Please try again.')
}

const TYPE_ALIASES = {
  mcq: 'mcq',
  multiple_choice: 'mcq',
  multiple_choice_question: 'mcq',
  multiplechoice: 'mcq',
  true_false: 'true_false',
  truefalse: 'true_false',
  boolean: 'true_false',
  tf: 'true_false',
  fill_blank: 'fill_blank',
  fill_in_blank: 'fill_blank',
  fill_in_the_blank: 'fill_blank',
  fillintheblank: 'fill_blank',
  short_answer: 'short_answer',
  shortanswer: 'short_answer',
  code_output: 'code_output',
  output: 'code_output',
  code: 'code_output',
}

const normalizeType = (value) => {
  const key = String(value || '').trim().toLowerCase().replace(/[\s-]+/g, '_')
  return TYPE_ALIASES[key] || (ALLOWED_TYPES.includes(key) ? key : 'mcq')
}

const normalizeDifficulty = (value) => {
  const key = String(value || '').trim().toLowerCase()
  return DIFFICULTIES.includes(key) ? key : 'medium'
}

const asStringList = (value) =>
  Array.isArray(value)
    ? value.map(item => String(item).trim()).filter(Boolean)
    : []

const asText = (value, fallback = '') =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback

const normalizeWhyOthersWrong = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const out = {}
  for (const [key, reason] of Object.entries(value)) {
    if (reason == null || !String(reason).trim()) continue
    const label = String(key).trim().toUpperCase().match(/[A-D]/)?.[0] || String(key).trim()
    out[label] = String(reason).trim()
  }
  return Object.keys(out).length ? out : null
}

const stripOptionPrefix = (value) =>
  String(value ?? '').trim().replace(/^[A-D][).:]\s*/i, '').trim()

const sameAnswerText = (a, b) => stripOptionPrefix(a).toLowerCase() === stripOptionPrefix(b).toLowerCase()

const letterFor = (value, options) => {
  const direct = String(value ?? '').trim().match(/^([A-D])(?:[).:\s]|$)/i)
  if (direct) return direct[1].toUpperCase()
  const index = (options || []).findIndex(option => sameAnswerText(option, value))
  return index >= 0 ? String.fromCharCode(65 + index) : null
}

const isObjectiveCorrect = (question, userAnswer) => {
  const answer = String(userAnswer ?? '').trim()
  if (!answer) return false
  const expected = String(question.correctAnswer ?? '').trim()

  if (question.type === 'fill_blank') {
    return answer.toLowerCase() === expected.toLowerCase()
  }

  if (question.type === 'true_false') {
    const truthy = /^t/i.test(expected)
    const got = /^t/i.test(answer) ? true : /^f/i.test(answer) ? false : null
    return got === null ? false : got === truthy
  }

  // mcq / code_output
  const expectedLetter = letterFor(expected, question.options)
  const answerLetter = letterFor(answer, question.options)
  if (expectedLetter && answerLetter) return expectedLetter === answerLetter
  return sameAnswerText(answer, expected)
}

const normalizeQuestion = (raw, index) => {
  const type = normalizeType(raw?.type)
  const difficulty = normalizeDifficulty(raw?.difficulty)

  let options = Array.isArray(raw?.options)
    ? raw.options.map(option => String(option).trim()).filter(Boolean)
    : []

  if (type === 'true_false') {
    options = ['True', 'False']
  } else if (type === 'fill_blank' || type === 'short_answer') {
    options = []
  } else if (options.length === 0) {
    // Leave the list empty; grading still works from correctAnswer.
    options = []
  }

  let correctAnswer = raw?.correctAnswer == null ? '' : String(raw.correctAnswer).trim()

  if (type === 'true_false') {
    correctAnswer = /^t/i.test(correctAnswer) ? 'True' : 'False'
  } else if (type === 'mcq' || type === 'code_output') {
    const letter = letterFor(correctAnswer, options)
    if (letter) correctAnswer = letter
  }

  const question = asText(raw?.question)
  if (!question) return null

  // Questions that cannot be answered or graded would break the test UI.
  if ((type === 'mcq' || type === 'code_output') && options.length < 2) return null
  if (!correctAnswer) return null

  return {
    id: index + 1,
    question,
    type,
    tech: asText(raw?.tech, 'General'),
    difficulty,
    options,
    correctAnswer,
    explanation: asText(raw?.explanation, 'No explanation was generated.'),
    whyOthersWrong: type === 'true_false' ? null : normalizeWhyOthersWrong(raw?.whyOthersWrong),
    realWorldContext: asText(raw?.realWorldContext),
    topicsToStudy: asStringList(raw?.topicsToStudy),
    resources: asStringList(raw?.resources),
  }
}

const normalizeDistribution = (input) => {
  const fallback = { easy: 30, medium: 50, hard: 20 }
  if (!input || typeof input !== 'object') return fallback
  const values = DIFFICULTIES.map(key => Number(input[key]))
  if (values.some(value => !Number.isFinite(value) || value < 0)) return fallback
  const total = values.reduce((sum, value) => sum + value, 0)
  if (total <= 0) return fallback
  const easy = Math.round((values[0] / total) * 100)
  const medium = Math.round((values[1] / total) * 100)
  return { easy, medium, hard: Math.max(0, 100 - easy - medium) }
}

const normalizeQuestionTypes = (input) => {
  const list = Array.isArray(input) ? input : [input].filter(Boolean)
  const types = [...new Set(list.map(normalizeType))]
  return types.length ? types : ['mcq']
}

const normalizeStacks = (input) => {
  const list = Array.isArray(input) ? input : [input].filter(Boolean)
  return [...new Set(list.map(item => String(item).trim()).filter(Boolean))]
}

/** Run async work over items with a small concurrency limit. */
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length)
  let nextIndex = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (true) {
      const index = nextIndex
      nextIndex += 1
      if (index >= items.length) return
      results[index] = await fn(items[index], index)
    }
  })
  await Promise.all(workers)
  return results
}

// ─── Controllers ────────────────────────────────────────────

// @desc  Generate interview questions and create session
// @route POST /api/test/generate
export const generateTest = async (req, res) => {
  try {
    const {
      resumeText,
      resumeSummary,
      resumeSkills = [],
      candidateName,
      candidateExp,
      candidateEdu,
      selectedStacks,
      difficulty,
      questionCount,
      questionTypes,
      timeLimit,
      level = 'junior',
      tone = 'technical',
    } = req.body

    const stacks = normalizeStacks(selectedStacks)
    if (!stacks.length) {
      return res.status(400).json({ success: false, message: 'Please select at least one tech stack' })
    }

    const totalQuestions = Math.min(30, Math.max(1, Number(questionCount) || 10))
    const distribution = normalizeDistribution(difficulty)
    const types = normalizeQuestionTypes(questionTypes)
    const secondsLimit = Number.isFinite(Number(timeLimit)) ? Math.max(0, Number(timeLimit)) : 0

    const easyCount = Math.round((distribution.easy / 100) * totalQuestions)
    const mediumCount = Math.round((distribution.medium / 100) * totalQuestions)
    const hardCount = Math.max(0, totalQuestions - easyCount - mediumCount)

    const prompt = `You are a senior technical interviewer with 10+ years experience at FAANG companies.
Generate exactly ${totalQuestions} interview questions for a ${level} developer.

Tech stacks to cover: ${stacks.join(', ')}
Candidate background: ${resumeSummary || `Skills: ${asStringList(resumeSkills).slice(0, 10).join(', ')}`}
Interview tone: ${tone}
Question type distribution (use ONLY these types: ${types.join(', ')}): mix them naturally
Difficulty: ${easyCount} easy, ${mediumCount} medium, ${hardCount} hard

VERY IMPORTANT: Return ONLY a valid JSON array. No text before or after. No markdown.
[
  {
    "id": 1,
    "question": "What is...",
    "type": "mcq",
    "tech": "React",
    "difficulty": "easy",
    "options": ["A) ...", "B) ...", "C) ...", "D) ..."],
    "correctAnswer": "B",
    "explanation": "Detailed 100-150 word explanation of why the correct answer is correct and educational context",
    "whyOthersWrong": {
      "A": "Why A is wrong...",
      "C": "Why C is wrong...",
      "D": "Why D is wrong..."
    },
    "realWorldContext": "How this concept is used in real production code",
    "topicsToStudy": ["topic1", "topic2"],
    "resources": ["Resource name 1", "Resource name 2"]
  }
]

Rules per type:
- "mcq": options = 4 strings ["A) ...", "B) ...", "C) ...", "D) ..."], correctAnswer = "A"/"B"/"C"/"D"
- "true_false": options = ["True", "False"], correctAnswer = "True" or "False", whyOthersWrong = null
- "fill_blank": question has _____ for the blank, options = null, correctAnswer = the exact word/phrase to fill
- "short_answer": options = null, correctAnswer = ideal answer key points (50-80 words), whyOthersWrong = null
- "code_output": include code snippet in question using backtick code block, options = 4 strings, correctAnswer = "A"/"B"/"C"/"D"

Quality rules:
- Hard questions MUST test real gotchas, edge cases, or deep understanding
- Never repeat the same concept twice
- Distribute questions across ALL selected stacks proportionally
- Questions must be specific to their tech, not generic
- For fill_blank, the blank must have exactly ONE correct answer
- Explanations must be educational and mention WHY others are wrong`

    const questions = parseQuestions(await callGemini(prompt, 180000))
      .map(normalizeQuestion)
      .filter(Boolean)

    if (!questions.length) {
      throw new Error('The AI did not return any usable questions. Please try again.')
    }

    const session = await TestSession.create({
      user: req.user?._id,
      resumeText: typeof resumeText === 'string' ? resumeText.substring(0, 8000) : '',
      resumeSummary: asText(resumeSummary),
      resumeSkills: asStringList(resumeSkills),
      candidateName: asText(candidateName),
      candidateExp: asText(candidateExp),
      candidateEdu: asText(candidateEdu),
      selectedStacks: stacks,
      difficulty: distribution,
      questionCount: questions.length,
      questionTypes: types,
      timeLimit: secondsLimit,
      level,
      tone,
      questions,
      status: 'in_progress',
    })

    // Return questions WITHOUT correct answers (so users can't cheat via dev tools).
    const sanitized = questions.map(q => ({
      id: q.id,
      question: q.question,
      type: q.type,
      tech: q.tech,
      difficulty: q.difficulty,
      options: q.options,
    }))

    res.json({
      success: true,
      sessionId: session._id,
      questions: sanitized,
      timeLimit: secondsLimit,
      meta: {
        total: questions.length,
        stacks,
        level,
      },
    })
  } catch (error) {
    console.error('Test generation error:', error)
    res.status(502).json({
      success: false,
      message: `Failed to generate test: ${error.message}`,
    })
  }
}

// @desc  Get session metadata (for restoring test state)
// @route GET /api/test/:sessionId
export const getSession = async (req, res) => {
  try {
    const session = await TestSession.findById(req.params.sessionId)
    if (!session) return res.status(404).json({ success: false, message: 'Session not found' })

    if (!ownsSession(session, req.user)) {
      return res.status(403).json({ success: false, message: 'This interview belongs to another account.' })
    }

    const questions = (session.questions || []).map(q => ({
      id: q.id,
      question: q.question,
      type: q.type,
      tech: q.tech,
      difficulty: q.difficulty,
      options: q.options,
    }))

    res.json({
      success: true,
      session: {
        _id:            session._id,
        status:         session.status,
        candidateName:  session.candidateName,
        selectedStacks: session.selectedStacks,
        level:          session.level,
        questionCount:  session.questionCount,
        timeLimit:      session.timeLimit,
        createdAt:      session.createdAt,
        questions,
      },
    })
  } catch (error) {
    console.error('Get session error:', error)
    res.status(500).json({ success: false, message: 'Server error' })
  }
}

// @desc  Submit test answers for evaluation
// @route POST /api/test/:sessionId/submit
export const submitTest = async (req, res) => {
  try {
    const { answers, totalTimeTaken } = req.body
    if (!Array.isArray(answers)) {
      return res.status(400).json({ success: false, message: 'Answers must be an array' })
    }

    const session = await TestSession.findById(req.params.sessionId)
    if (!session) return res.status(404).json({ success: false, message: 'Session not found' })
    if (!ownsSession(session, req.user)) {
      return res.status(403).json({ success: false, message: 'This interview belongs to another account.' })
    }
    if (session.status === 'evaluated') {
      return res.json({ success: true, message: 'Already evaluated', sessionId: session._id })
    }
    if (session.status === 'submitted') {
      return res.json({ success: true, message: 'Already submitted. Evaluating…', sessionId: session._id })
    }

    session.userAnswers = answers.map(answer => ({
      questionId: Number(answer?.questionId),
      answer: String(answer?.answer ?? ''),
      timeTaken: Math.max(0, Number(answer?.timeTaken) || 0),
      flagged: Boolean(answer?.flagged),
    }))
    session.status = 'submitted'
    session.submittedAt = new Date()
    session.evaluationError = undefined
    await session.save()

    // Kick off async evaluation; failures are recorded on the session.
    evaluateAnswers(session._id.toString(), session.userAnswers, Number(totalTimeTaken) || 0)
      .catch(error => console.error('Async evaluation crashed:', error))

    res.json({ success: true, message: 'Submitted. Evaluating…', sessionId: session._id })
  } catch (error) {
    console.error('Submit error:', error)
    res.status(500).json({ success: false, message: 'Submit failed' })
  }
}

// @desc  Poll evaluation status
// @route GET /api/test/:sessionId/status
export const getStatus = async (req, res) => {
  try {
    const session = await TestSession.findById(req.params.sessionId).select('status evaluationError user')
    if (!session) return res.status(404).json({ success: false, message: 'Not found' })
    if (!ownsSession(session, req.user)) {
      return res.status(403).json({ success: false, message: 'This interview belongs to another account.' })
    }
    res.json({
      success: true,
      status: session.status,
      message: session.evaluationError || undefined,
    })
  } catch (error) {
    console.error('Get status error:', error)
    res.status(500).json({ success: false, message: 'Server error' })
  }
}

// ─── Internal: evaluate answers asynchronously ───────────────

async function evaluateAnswers(sessionId, answers, totalTimeTaken) {
  try {
    const session = await TestSession.findById(sessionId)
    if (!session) return

    const questions = session.questions || []
    const answerMap = new Map((answers || []).map(answer => [Number(answer.questionId), answer]))

    const evaluated = await mapLimit(questions, 4, async (question) => {
      const userAnswer = String(answerMap.get(question.id)?.answer ?? '').trim()
      let correct = false
      let partialScore = 0
      let aiEvaluation = null

      if (question.type === 'short_answer') {
        if (userAnswer) {
          try {
            const evalPrompt = `You are evaluating a technical interview answer. Be fair but accurate.

Question: ${question.question}
Ideal Answer Key Points: ${question.correctAnswer}
Candidate's Answer: "${userAnswer}"

Return ONLY valid JSON:
{
  "score": 0,
  "verdict": "incorrect",
  "whatWasRight": ["point1"],
  "whatWasMissing": ["point2"],
  "whatWasWrong": ["point3"],
  "idealAnswer": "Complete ideal answer in 3-5 sentences",
  "specificFeedback": "Direct personalized feedback to the candidate"
}

score: 0 = incorrect/blank, 0.5 = partially correct, 1 = fully correct
verdict: "correct" | "partial" | "incorrect"`

            const evaluation = parseJSON(await callGemini(evalPrompt, 90000))
            const rawScore = Number(evaluation?.score)
            partialScore = Number.isFinite(rawScore) ? Math.min(1, Math.max(0, rawScore)) : 0
            correct = partialScore >= 0.8
            aiEvaluation = {
              score: partialScore,
              verdict: asText(evaluation?.verdict, correct ? 'correct' : partialScore > 0 ? 'partial' : 'incorrect'),
              whatWasRight: asStringList(evaluation?.whatWasRight),
              whatWasMissing: asStringList(evaluation?.whatWasMissing),
              whatWasWrong: asStringList(evaluation?.whatWasWrong),
              idealAnswer: asText(evaluation?.idealAnswer),
              specificFeedback: asText(evaluation?.specificFeedback),
            }
          } catch (error) {
            console.error(`Short answer evaluation failed for Q${question.id}:`, error.message)
            aiEvaluation = {
              score: 0,
              verdict: 'incorrect',
              whatWasRight: [],
              whatWasMissing: [],
              whatWasWrong: [],
              idealAnswer: question.correctAnswer,
              specificFeedback: 'Automatic evaluation was unavailable for this answer. Please review the ideal answer.',
            }
          }
        } else {
          aiEvaluation = {
            score: 0,
            verdict: 'incorrect',
            whatWasRight: [],
            whatWasMissing: ['No answer was provided'],
            whatWasWrong: [],
            idealAnswer: question.correctAnswer,
            specificFeedback: 'This question was left blank.',
          }
        }
      } else {
        correct = isObjectiveCorrect(question, userAnswer)
        partialScore = correct ? 1 : 0
      }

      return { question, correct, partialScore, aiEvaluation }
    })

    let totalScore = 0
    const categoryScores = {}
    const difficultyScores = { easy: { got: 0, total: 0 }, medium: { got: 0, total: 0 }, hard: { got: 0, total: 0 } }
    const typeScores = {}
    const questionResults = []

    for (const item of evaluated) {
      const { question, correct, partialScore, aiEvaluation } = item
      totalScore += partialScore
      questionResults.push({ questionId: question.id, correct, partialScore, aiEvaluation })

      const tech = question.tech || 'Other'
      if (!categoryScores[tech]) categoryScores[tech] = { got: 0, total: 0 }
      categoryScores[tech].total += 1
      categoryScores[tech].got += partialScore

      const diff = normalizeDifficulty(question.difficulty)
      difficultyScores[diff].total += 1
      if (correct) difficultyScores[diff].got += 1

      const type = normalizeType(question.type)
      if (!typeScores[type]) typeScores[type] = { got: 0, total: 0 }
      typeScores[type].total += 1
      typeScores[type].got += partialScore
    }

    const maxScore = questions.length
    const percentage = maxScore ? Math.round((totalScore / maxScore) * 100) : 0

    const asPercentages = (source) => {
      const output = {}
      for (const [key, value] of Object.entries(source)) {
        if (!value.total) continue
        output[key] = {
          pct: Math.round((value.got / value.total) * 100),
          correct: value.got,
          total: value.total,
        }
      }
      return output
    }

    const catPct = asPercentages(categoryScores)
    const diffPct = asPercentages(difficultyScores)
    const typePct = asPercentages(typeScores)

    const weakAreas = Object.entries(catPct)
      .filter(([, value]) => value.pct < 70)
      .sort(([, a], [, b]) => a.pct - b.pct)
      .slice(0, 4)
      .map(([key, value]) => `${key}: ${value.pct}%`)

    let improvementPlan = ''
    try {
      const planPrompt = `Generate a personalized study plan based on this mock interview performance.

Candidate Level: ${session.level}
Stacks Tested: ${(session.selectedStacks || []).join(', ')}
Overall Score: ${percentage}%
Category Scores: ${JSON.stringify(catPct)}
Difficulty Scores: ${JSON.stringify(diffPct)}
Weak Areas: ${weakAreas.join(', ') || 'None — excellent work!'}

Write a structured improvement plan with these exact sections:
1. 🔴 WEAK AREAS (below 60%) - for each: what to study, why it matters, hours needed, free resource, practice task
2. 🟡 AVERAGE AREAS (60-79%) - brief improvement notes
3. 🟢 STRONG AREAS (80%+) - brief congratulation and maintenance tips
4. 📅 5-DAY STUDY SCHEDULE - specific daily plan
Keep it encouraging, specific, and actionable. Use bullet points. Plain text, no JSON.`

      improvementPlan = (await callGemini(planPrompt, 120000)).trim()
    } catch (error) {
      console.error('Improvement plan generation failed:', error.message)
      improvementPlan = 'Focus on your weak areas and practice a little every day. Review the explanations for the questions you missed.'
    }

    const badges = []
    if (diffPct.easy?.pct === 100) badges.push({ kind: 'easy-perfect', emoji: '🏆', title: 'Flawless on Easy', desc: 'Got all easy questions right' })
    if (percentage >= 90) badges.push({ kind: 'sharpshooter', emoji: '🎯', title: 'Sharpshooter', desc: 'Scored 90%+ overall' })
    if (percentage >= 80) badges.push({ kind: 'interview-ready', emoji: '🔥', title: 'Interview Ready', desc: 'Scored 80%+ — you can crack interviews' })
    const averageTime = questions.length ? totalTimeTaken / questions.length : 0
    if (averageTime > 0 && averageTime < 45) {
      badges.push({ kind: 'speed-demon', emoji: '⚡', title: 'Speed Demon', desc: 'Average under 45 seconds per question' })
    }
    const perfectCategories = Object.entries(catPct).filter(([, value]) => value.pct === 100)
    if (perfectCategories.length > 0) {
      badges.push({ kind: 'category-expert', tech: perfectCategories[0][0], emoji: '⭐', title: `${perfectCategories[0][0]} Expert`, desc: `100% on ${perfectCategories[0][0]} questions` })
    }

    session.results = {
      totalScore: Math.round(totalScore * 10) / 10,
      maxScore,
      percentage,
      timeTaken: totalTimeTaken,
      categoryScores: catPct,
      difficultyScores: diffPct,
      typeScores: typePct,
      questionResults,
    }
    session.improvementPlan = improvementPlan
    session.badges = badges
    session.status = 'evaluated'
    session.evaluationError = undefined
    session.evaluatedAt = new Date()
    await session.save()
  } catch (error) {
    console.error('Evaluation failed:', error)
    try {
      const session = await TestSession.findById(sessionId)
      if (session) {
        session.status = 'failed'
        session.evaluationError = error.message || 'Evaluation failed'
        await session.save()
      }
    } catch (saveError) {
      console.error('Could not mark session as failed:', saveError)
    }
  }
}
