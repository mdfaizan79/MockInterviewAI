import crypto from 'crypto'
import PracticeMistake from '../models/PracticeMistake.js'
import { todayKolkata, addDaysToDateString } from '../utils/kolkata.js'
import { invalidateDashboardCache } from './dashboardController.js'
import logger from '../utils/logger.js'

const normalize = (value) => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ')

const fingerprintFor = (q) => {
  const base = [
    normalize(q.tech),
    normalize(q.type),
    normalize(q.question),
    normalize(q.correctAnswer),
  ].join('|')
  return crypto.createHash('sha1').update(base).digest('hex')
}

const asText = (v) => String(v ?? '').trim()
const asList = (v) => Array.isArray(v) ? v.map(x => asText(x)).filter(Boolean).slice(0, 20) : []

export async function upsertMistakesFromEvaluation({ userId, session }) {
  if (!userId) return { saved: 0 }
  const questions = Array.isArray(session?.questions) ? session.questions : []
  const answers = Array.isArray(session?.userAnswers) ? session.userAnswers : []
  const results = Array.isArray(session?.results?.questionResults) ? session.results.questionResults : []

  const answerMap = new Map(answers.map(a => [Number(a.questionId), a]))
  const resultMap = new Map(results.map(r => [Number(r.questionId), r]))
  const today = todayKolkata()
  const dueTomorrow = addDaysToDateString(today, 1)

  let saved = 0

  for (const q of questions) {
    const qid = Number(q.id)
    const ans = answerMap.get(qid)
    const res = resultMap.get(qid)
    const userAnswer = asText(ans?.answer)
    const flagged = Boolean(ans?.flagged)
    const unanswered = !userAnswer
    const correct = Boolean(res?.correct)
    const wrong = !correct // includes unanswered/partial-false as not correct

    const shouldSave = wrong || unanswered || flagged
    if (!shouldSave) continue

    const fingerprint = fingerprintFor(q)
    const baseDoc = {
      sourceSession: session._id,
      questionId: qid,
      question: asText(q.question).slice(0, 4000),
      type: asText(q.type).slice(0, 40),
      tech: asText(q.tech).slice(0, 80) || 'General',
      difficulty: ['easy', 'medium', 'hard'].includes(asText(q.difficulty)) ? asText(q.difficulty) : 'medium',
      options: Array.isArray(q.options) ? q.options.map(o => asText(o)).slice(0, 8) : [],
      correctAnswer: asText(q.correctAnswer).slice(0, 2000),
      explanation: asText(q.explanation).slice(0, 4000),
      whyOthersWrong: q.whyOthersWrong ?? null,
      realWorldContext: asText(q.realWorldContext).slice(0, 2000),
      topicsToStudy: asList(q.topicsToStudy),
      resources: asList(q.resources),
      wasWrong: wrong && !unanswered,
      wasUnanswered: unanswered,
      wasFlagged: flagged,
    }

    let existing = await PracticeMistake.findOne({ user: userId, fingerprint }).lean(false)

    if (!existing) {
      try {
        await PracticeMistake.create({
          user: userId,
          fingerprint,
          ...baseDoc,
          status: 'active',
          correctStreak: 0,
          correctCount: 0,
          refresherDone: false,
          dueDate: dueTomorrow,
          lastReviewedAt: null,
          lastResult: null,
          lastAnswer: '',
          reviewHistory: [],
        })
        saved += 1
        continue
      } catch (err) {
        // race: duplicate key => fall through to update
        if (err?.code !== 11000) throw err
        existing = await PracticeMistake.findOne({ user: userId, fingerprint })
        if (!existing) throw err
      }
    }

    // Update question content/flags
    existing.set(baseDoc)

    // If missed again in a real test (wrong/unanswered), reset schedule.
    if (wrong || unanswered) {
      existing.status = 'active'
      existing.correctStreak = 0
      existing.refresherDone = false
      existing.dueDate = dueTomorrow
      // keep correctCount as history? reset makes sense for "resets it to 1 day"
      existing.correctCount = 0
      existing.lastResult = 'wrong'
      existing.lastAnswer = userAnswer
      existing.lastReviewedAt = new Date()
    }
    // If only flagged but correct, keep progress/schedule.
    await existing.save()
    saved += 1
  }

  return { saved }
}

const reviewShape = (doc, today) => {
  const dueDate = doc.dueDate
  const isLearned = doc.status === 'learned'
  const refresherDue = isLearned && !doc.refresherDone && dueDate <= today
  const isDue = (!isLearned && dueDate <= today) || refresherDue
  return {
    id: doc._id,
    question: doc.question,
    type: doc.type,
    tech: doc.tech,
    difficulty: doc.difficulty,
    options: doc.options,
    // do not expose correctAnswer/explanation before answer? API will control; list can omit
    status: doc.status,
    dueDate: doc.dueDate,
    isDue,
    correctStreak: doc.correctStreak,
    correctCount: doc.correctCount,
    refresherDone: doc.refresherDone,
    refresherDue,
    lastReviewedAt: doc.lastReviewedAt,
    lastResult: doc.lastResult,
    wasWrong: doc.wasWrong,
    wasUnanswered: doc.wasUnanswered,
    wasFlagged: doc.wasFlagged,
    sourceSession: doc.sourceSession,
    questionId: doc.questionId,
    createdAt: doc.createdAt,
  }
}

// GET /api/practice
export const getPracticeItems = async (req, res) => {
  try {
    const today = todayKolkata()
    const { tech, difficulty, status } = req.query || {}
    const filter = { user: req.user._id }
    if (tech) filter.tech = asText(tech)
    if (difficulty && ['easy', 'medium', 'hard'].includes(asText(difficulty))) filter.difficulty = asText(difficulty)

    const items = await PracticeMistake.find(filter).sort({ dueDate: 1, updatedAt: -1 }).lean()

    const mapped = items.map(doc => reviewShape(doc, today))
    const filtered = status === 'learned'
      ? mapped.filter(i => i.status === 'learned')
      : status === 'due'
        ? mapped.filter(i => i.isDue)
        : status === 'upcoming'
          ? mapped.filter(i => i.status === 'active' && !i.isDue)
          : mapped

    const counts = {
      due: mapped.filter(i => i.isDue).length,
      upcoming: mapped.filter(i => i.status === 'active' && !i.isDue).length,
      learned: mapped.filter(i => i.status === 'learned').length,
      total: mapped.length,
    }

    // filters options
    const techs = [...new Set(items.map(i => i.tech).filter(Boolean))].sort((a,b)=>a.localeCompare(b))
    const difficulties = ['easy', 'medium', 'hard'].filter(d => items.some(i => i.difficulty === d))

    res.json({
      success: true,
      today,
      timezone: 'Asia/Kolkata',
      counts,
      filters: { techs, difficulties },
      items: filtered,
    })
  } catch (error) {
    logger.error({ err: { message: error?.message, name: error?.name } }, 'Get practice items failed')
    res.status(500).json({ success: false, message: 'Failed to load practice mistakes.' })
  }
}

// GET /api/practice/:id (for reviewing a single question - hides explanation until answered? client controls; but we can return safe data)
export const getPracticeItem = async (req, res) => {
  try {
    const item = await PracticeMistake.findOne({ _id: req.params.id, user: req.user._id }).lean()
    if (!item) return res.status(404).json({ success: false, message: 'Practice item not found.' })
    const today = todayKolkata()
    res.json({
      success: true,
      today,
      item: {
        id: item._id,
        question: item.question,
        type: item.type,
        tech: item.tech,
        difficulty: item.difficulty,
        options: item.options,
        status: item.status,
        dueDate: item.dueDate,
        isDue: (item.status === 'active' && item.dueDate <= today) || (item.status === 'learned' && !item.refresherDone && item.dueDate <= today),
        correctStreak: item.correctStreak,
        correctCount: item.correctCount,
        refresherDone: item.refresherDone,
        wasWrong: item.wasWrong,
        wasUnanswered: item.wasUnanswered,
        wasFlagged: item.wasFlagged,
        // explanation NOT included here by default; returned on review submission
      },
    })
  } catch (error) {
    logger.error({ err: { message: error?.message, name: error?.name } }, 'Get practice item failed')
    res.status(500).json({ success: false, message: 'Failed to load practice item.' })
  }
}

const SHORT_STOP_WORDS = new Set(['a', 'an', 'the'])
const NEGATION_RE = /\b(not|no|never|neither|nor|without|cannot|can't|isn't|aren't|doesn't|don't)\b/i

const shortAnswerText = (value) =>
  normalize(value)
    .replace(/[.!?,;:]+$/g, '')
    .replace(/^["'`]+|["'`]+$/g, '')
    .trim()

const shortAnswerTokens = (value) =>
  (shortAnswerText(value).match(/[a-z0-9]+(?:[+#]|\.[a-z0-9]+)*/g) || [])
    .filter(token => !SHORT_STOP_WORDS.has(token))

export function isShortAnswerCorrect(userAnswer, correctAnswer) {
  const given = shortAnswerText(userAnswer)
  const correct = shortAnswerText(correctAnswer)
  if (!given || !correct) return false
  if (given === correct) return true

  const givenTokens = shortAnswerTokens(given)
  const correctTokens = shortAnswerTokens(correct)
  if (!givenTokens.length || !correctTokens.length) return false

  const givenPhrase = givenTokens.join(' ')
  const correctPhrase = correctTokens.join(' ')
  if (givenPhrase === correctPhrase) return true
  if (NEGATION_RE.test(given) !== NEGATION_RE.test(correct)) return false

  const paddedGiven = ` ${givenPhrase} `
  const paddedCorrect = ` ${correctPhrase} `

  // Given answer contains the complete key answer on token boundaries.
  if (correctTokens.length <= 8 && paddedGiven.includes(paddedCorrect)) return true

  // Given answer is a substantive partial of a longer key answer.
  if (
    givenTokens.length <= correctTokens.length &&
    givenTokens.length >= Math.ceil(correctTokens.length * 0.6) &&
    paddedCorrect.includes(paddedGiven)
  ) return true

  return false
}

export function isAnswerCorrect(item, userAnswer) {
  const given = normalize(userAnswer)
  const correct = normalize(item.correctAnswer)
  if (!given) return false
  if (!correct) return false

  if (item.type === 'mcq' || item.type === 'code_output') {
    // correctAnswer may be "A" or "A) ..." or full option
    const letter = correct.match(/^([a-d])\b/i)?.[1]?.toLowerCase()
    const givenLetter = given.match(/^([a-d])\b/i)?.[1]?.toLowerCase()
    if (letter && givenLetter) return letter === givenLetter
    if (letter) return given === letter || given.startsWith(letter + ')') || given.startsWith(letter + '.')
    return given === correct
  }
  if (item.type === 'true_false') {
    return given === correct
  }
  if (item.type === 'fill_blank') {
    const normalizeBlank = (value) => value.replace(/[`"']/g, '')
    return given === correct || normalizeBlank(given) === normalizeBlank(correct)
  }
  return isShortAnswerCorrect(given, correct)
}

// POST /api/practice/:id/review
export const reviewPracticeItem = async (req, res) => {
  try {
    const userAnswer = asText(req.body?.answer).slice(0, 5000)
    const item = await PracticeMistake.findOne({ _id: req.params.id, user: req.user._id })
    if (!item) return res.status(404).json({ success: false, message: 'Practice item not found.' })

    const correct = isAnswerCorrect(item, userAnswer)
    const today = todayKolkata()

    item.lastReviewedAt = new Date()
    item.lastResult = correct ? 'correct' : 'wrong'
    item.lastAnswer = userAnswer
    item.reviewHistory.push({ reviewedAt: new Date(), correct, userAnswer })

    if (!correct) {
      item.status = 'active'
      item.correctStreak = 0
      item.correctCount = 0
      item.refresherDone = false
      item.dueDate = addDaysToDateString(today, 1)
    } else {
      // Correct answer
      item.correctStreak = (Number(item.correctStreak) || 0) + 1
      item.correctCount = (Number(item.correctCount) || 0) + 1

      if (item.status === 'learned') {
        // final refresher answered correctly
        item.refresherDone = true
        item.dueDate = addDaysToDateString(today, 3650) // far future; stays learned
      } else {
        // active progression: after 1st correct -> 3 days, 2nd correct in a row -> 7 days and mark learned? 
        // Requirement: "First review after 1 day, then 3 days, then 7 days for each correct answer.
        // Mark \"learned\" after two correct reviews in a row, with one final refresher 7 days later."
        // So schedule on correct: streak 1 => due in 3 days, streak 2 => learned + final refresher due in 7 days.
        if (item.correctStreak === 1) {
          item.dueDate = addDaysToDateString(today, 3)
          item.status = 'active'
        } else if (item.correctStreak >= 2) {
          item.status = 'learned'
          item.refresherDone = false
          item.dueDate = addDaysToDateString(today, 7) // final refresher 7 days later
        } else {
          // fallback
          item.dueDate = addDaysToDateString(today, 1)
        }
      }
    }

    await item.save()
    invalidateDashboardCache(item.user || req.user?._id)

    res.json({
      success: true,
      correct,
      today,
      item: {
        id: item._id,
        status: item.status,
        dueDate: item.dueDate,
        correctStreak: item.correctStreak,
        correctCount: item.correctCount,
        refresherDone: item.refresherDone,
        lastResult: item.lastResult,
        isDue: (item.status === 'active' && item.dueDate <= todayKolkata()) || (item.status === 'learned' && !item.refresherDone && item.dueDate <= todayKolkata()),
      },
      // explanation revealed only after answering
      explanation: {
        correctAnswer: item.correctAnswer,
        explanation: item.explanation,
        whyOthersWrong: item.whyOthersWrong,
        realWorldContext: item.realWorldContext,
        topicsToStudy: item.topicsToStudy,
        resources: item.resources,
        yourAnswer: userAnswer,
      },
    })
  } catch (error) {
    logger.error({ err: { message: error?.message, name: error?.name } }, 'Review practice item failed')
    res.status(500).json({ success: false, message: 'Failed to submit review.' })
  }
}
