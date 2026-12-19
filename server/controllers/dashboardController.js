import mongoose from 'mongoose'
import TestSession from '../models/TestSession.js'
import DashboardCache from '../models/DashboardCache.js'
import FollowUpInterview from '../models/FollowUpInterview.js'
import PracticeMistake from '../models/PracticeMistake.js'
import ProjectDeepDiveReport from '../models/ProjectDeepDiveReport.js'
import ATSReport from '../models/ATSReport.js'
import AiUsage from '../models/AiUsage.js'
import User from '../models/User.js'
import { httpError } from '../utils/httpError.js'
import { publicUser } from '../utils/user.js'
import { addDaysToDateString, kolkataDateString, todayKolkata } from '../utils/kolkata.js'
import logger from '../utils/logger.js'

/* ──────────────────────────────  cache  ────────────────────────────── */

export const DASHBOARD_CACHE_TTL_MS = 30_000

// Shared across instances in MongoDB. The in-memory map is only used when
// MongoDB is not connected (unit tests / dev without a database).
const memoryCache = new Map()
const dbConnected = () => mongoose.connection.readyState === 1

export const getCachedDashboard = async (userId, now = Date.now()) => {
  if (!userId) return null
  if (!dbConnected()) {
    const entry = memoryCache.get(String(userId))
    if (!entry) return null
    if (entry.expiresAt <= now) {
      memoryCache.delete(String(userId))
      return null
    }
    return entry.data
  }
  try {
    const entry = await DashboardCache.findOne({
      user: String(userId),
      expiresAt: { $gt: new Date(now) },
    }).lean()
    return entry?.data ?? null
  } catch {
    return null
  }
}

export const setCachedDashboard = async (userId, data, ttl = DASHBOARD_CACHE_TTL_MS) => {
  if (!userId) return
  if (!dbConnected()) {
    memoryCache.set(String(userId), { data, expiresAt: Date.now() + ttl })
    return
  }
  try {
    await DashboardCache.findOneAndUpdate(
      { user: String(userId) },
      { $set: { data, expiresAt: new Date(Date.now() + ttl) } },
      { upsert: true },
    )
  } catch {
    // Cache writes are best-effort.
  }
}

export const invalidateDashboardCache = async (userId) => {
  if (!userId) return
  if (dbConnected()) {
    try {
      if (String(userId) === '*') await DashboardCache.deleteMany({})
      else await DashboardCache.deleteOne({ user: String(userId) })
    } catch {
      // Best-effort invalidation.
    }
  } else {
    if (String(userId) === '*') memoryCache.clear()
    else memoryCache.delete(String(userId))
  }
}

/** Owner filter used by every dashboard query. Never accepts an id from the body. */
export const ownerQuery = (userId) => {
  if (!userId) throw httpError('Authentication required.', 401)
  return { user: userId }
}

/* ──────────────────────────────  scores  ────────────────────────────── */

export const sessionScore = (session) => {
  const value = Number(session?.results?.percentage)
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : null
}

export const followUpScore = (session) => {
  if (session?.status !== 'completed') return null
  const report = session.report || {}
  const values = [report.accuracy, report.depth, report.clarity]
    .map(Number)
    .filter(Number.isFinite)
  if (!values.length) return null
  const average = values.reduce((sum, value) => sum + value, 0) / values.length
  return Math.max(0, Math.min(100, Math.round(average * 10)))
}

const scoreOf = (entry) => (entry.featureId === 'ai-followup' || entry.featureId === 'voice-interview'
  ? followUpScore(entry.session)
  : sessionScore(entry.session))

/* ──────────────────────────────  gamification  ────────────────────────────── */

export const XP_LEVELS = [
  { level: 1, min: 0, title: 'Explorer' },
  { level: 2, min: 150, title: 'Apprentice' },
  { level: 3, min: 400, title: 'Practitioner' },
  { level: 4, min: 800, title: 'Specialist' },
  { level: 5, min: 1400, title: 'Senior' },
  { level: 6, min: 2200, title: 'Staff' },
  { level: 7, min: 3200, title: 'Principal' },
  { level: 8, min: 4600, title: 'Architect' },
  { level: 9, min: 6400, title: 'Legend' },
]

export const levelFromXp = (xp = 0) => {
  const total = Math.max(0, Number(xp) || 0)
  let current = XP_LEVELS[0]
  for (const entry of XP_LEVELS) if (total >= entry.min) current = entry
  const next = XP_LEVELS.find(entry => entry.min > total) || null
  const span = next ? next.min - current.min : 1
  const progress = next ? Math.max(0, Math.min(1, (total - current.min) / span)) : 1
  return {
    level: current.level,
    title: current.title,
    xp: total,
    nextAt: next?.min ?? null,
    xpToNext: next ? Math.max(0, next.min - total) : 0,
    progress: Math.round(progress * 100),
  }
}

export const xpForSession = (session) => {
  const score = sessionScore(session) || 0
  return 25 + (Number(session?.questionCount) || 0) * 4 + Math.round(score / 10) * 6
}

export const xpForFollowUp = (session) => {
  const score = followUpScore(session) || 0
  return 20 + (Array.isArray(session?.turns) ? session.turns.length : 0) * 5 + Math.round(score / 10) * 6
}

export const computeXp = ({ sessions = [], followUps = [], practice = [] } = {}) => {
  let xp = 0
  for (const session of sessions) if (session.status === 'evaluated') xp += xpForSession(session)
  for (const session of followUps) if (session.status === 'completed') xp += xpForFollowUp(session)
  for (const item of practice) if (item.status === 'learned') xp += 10
  return xp
}

/* ──────────────────────────────  IST dates  ────────────────────────────── */

export const activityDates = ({ sessions = [], followUps = [], practice = [] } = {}) => {
  const dates = []
  for (const session of sessions) dates.push(session.evaluatedAt || session.submittedAt || session.createdAt)
  for (const session of followUps) dates.push(session.completedAt || session.updatedAt || session.createdAt)
  for (const item of practice) if (item.lastReviewedAt) dates.push(item.lastReviewedAt)
  return dates.filter(Boolean)
}

export const computeIstStreak = (dates = [], today = todayKolkata()) => {
  const days = new Set(dates.filter(Boolean).map(date => kolkataDateString(new Date(date))))
  if (!days.size) return { current: 0, longest: 0, activeToday: false, lastActiveDate: null }

  let longest = 0
  for (const day of days) {
    if (days.has(addDaysToDateString(day, -1))) continue
    let length = 1
    let cursor = addDaysToDateString(day, 1)
    while (days.has(cursor)) {
      length += 1
      cursor = addDaysToDateString(cursor, 1)
    }
    longest = Math.max(longest, length)
  }

  const activeToday = days.has(today)
  let current = 0
  let cursor = activeToday ? today : addDaysToDateString(today, -1)
  while (days.has(cursor)) {
    current += 1
    cursor = addDaysToDateString(cursor, -1)
  }

  const sorted = [...days].sort()
  return {
    current,
    longest,
    activeToday,
    lastActiveDate: sorted[sorted.length - 1] || null,
  }
}

export const computeWeeklyGoal = (dates = [], goal = 3, today = todayKolkata()) => {
  const target = Math.min(20, Math.max(1, Number(goal) || 3))
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay()
  const start = addDaysToDateString(today, -((weekday + 6) % 7))
  const completed = dates.filter(Boolean)
    .map(date => kolkataDateString(new Date(date)))
    .filter(day => day >= start && day <= today)
    .length
  return {
    completed,
    goal: target,
    percent: Math.min(100, Math.round((completed / target) * 100)),
    startsOn: start,
  }
}

export const buildHeatmap = (dates = [], { today = todayKolkata(), weeks = 12 } = {}) => {
  const counts = new Map()
  for (const date of dates.filter(Boolean)) {
    const key = kolkataDateString(new Date(date))
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  const days = Math.max(1, weeks) * 7
  const start = addDaysToDateString(today, -(days - 1))
  return Array.from({ length: days }, (_, index) => {
    const date = addDaysToDateString(start, index)
    return { date, count: counts.get(date) || 0 }
  })
}

export const istResetAt = (today = todayKolkata()) => `${addDaysToDateString(today, 1)}T00:00:00+05:30`

/* ──────────────────────────────  bands + trend  ────────────────────────────── */

const daysAgoIso = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()

export const withinWindow = (date, fromIso, toIso = null) => {
  if (!date) return false
  const time = new Date(date).getTime()
  if (!Number.isFinite(time)) return false
  return time >= new Date(fromIso).getTime() && (!toIso || time < new Date(toIso).getTime())
}

const average = (values) => (values.length
  ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length)
  : 0)

/* ──────────────────────────────  sections  ────────────────────────────── */

export const scoreEntries = ({ sessions = [], followUps = [] } = {}) => {
  const entries = []
  for (const session of sessions) {
    if (session.status !== 'evaluated') continue
    const score = sessionScore(session)
    if (score == null) continue
    entries.push({
      id: String(session._id),
      date: session.evaluatedAt || session.submittedAt || session.createdAt,
      score,
      featureId: 'technical-test',
      session,
    })
  }
  for (const session of followUps) {
    const score = followUpScore(session)
    if (score == null) continue
    const voice = (session.turns || []).some(turn => turn.mode === 'voice')
    entries.push({
      id: String(session._id),
      date: session.completedAt || session.updatedAt || session.createdAt,
      score,
      featureId: voice ? 'voice-interview' : 'ai-followup',
      session,
    })
  }
  return entries.sort((a, b) => new Date(a.date) - new Date(b.date))
}

export const buildStats = ({ entries = [], sessions = [], followUps = [], practice = [], streak, proof }) => {
  const scores = entries.map(entry => entry.score)
  const last30 = entries.filter(entry => withinWindow(entry.date, daysAgoIso(30)))
  const prev30 = entries.filter(entry => withinWindow(entry.date, daysAgoIso(60), daysAgoIso(30)))
  const questionsPracticed = sessions.reduce((sum, session) => sum + (Array.isArray(session.userAnswers) ? session.userAnswers.length : 0), 0)
    + followUps.reduce((sum, session) => sum + (Array.isArray(session.turns) ? session.turns.length : 0), 0)
    + practice.reduce((sum, item) => sum + (Number(item.correctCount) || 0), 0)

  return {
    totalInterviews: scores.length,
    averageScore: average(scores),
    bestScore: scores.length ? Math.max(...scores) : 0,
    currentStreak: streak.current,
    questionsPracticed,
    skillsProven: proof.proven,
    deltas: {
      totalInterviews: last30.length - prev30.length,
      averageScore: average(last30.map(e => e.score)) - average(prev30.map(e => e.score)),
      bestScore: (last30.length ? Math.max(...last30.map(e => e.score)) : 0)
        - (prev30.length ? Math.max(...prev30.map(e => e.score)) : 0),
      currentStreak: 0,
      questionsPracticed: last30.reduce((sum, entry) => sum + (entry.session.questionCount || 0), 0)
        - prev30.reduce((sum, entry) => sum + (entry.session.questionCount || 0), 0),
      skillsProven: 0,
    },
  }
}

export const buildTechStrength = (sessions = []) => {
  const map = new Map()
  for (const session of sessions) {
    const categories = session?.results?.categoryScores || {}
    for (const [name, value] of Object.entries(categories)) {
      const key = String(name || '').trim()
      if (!key) continue
      const entry = map.get(key) || { subject: key, correct: 0, total: 0 }
      entry.correct += Number(value?.correct) || 0
      entry.total += Number(value?.total) || 0
      map.set(key, entry)
    }
  }
  return [...map.values()]
    .filter(entry => entry.total > 0)
    .map(entry => ({ subject: entry.subject, score: Math.round((entry.correct / entry.total) * 100) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
}

export const buildProof = (sessions = []) => {
  const perSkill = new Map()
  for (const session of sessions) {
    for (const proof of session?.results?.skillProofs || []) {
      const skill = String(proof?.skill || '').trim()
      if (!skill || perSkill.has(skill)) continue
      perSkill.set(skill, {
        skill,
        label: ['Proven', 'Shaky', 'Not Shown'].includes(proof?.label) ? proof.label : 'Not Shown',
        percentage: Number.isFinite(Number(proof?.percentage)) ? Math.round(Number(proof.percentage)) : 0,
      })
    }
  }
  const skills = [...perSkill.values()]
  const counts = { Proven: 0, Shaky: 0, 'Not Shown': 0 }
  for (const skill of skills) counts[skill.label] += 1
  return {
    proven: counts.Proven,
    shaky: counts.Shaky,
    notShown: counts['Not Shown'],
    total: skills.length,
    weakSkills: skills
      .filter(skill => skill.label !== 'Proven')
      .sort((a, b) => {
        // Practised-but-shaky skills are more actionable than never-seen ones.
        const priority = { Shaky: 0, 'Not Shown': 1 }
        const diff = (priority[a.label] ?? 2) - (priority[b.label] ?? 2)
        return diff !== 0 ? diff : a.percentage - b.percentage
      })
      .slice(0, 3),
  }
}

export const buildPractice = (practice = [], today = todayKolkata()) => {
  let dueToday = 0
  let overdue = 0
  let upcoming = 0
  let learned = 0
  for (const item of practice) {
    if (item.status === 'learned') {
      learned += 1
      if (!item.refresherDone && item.dueDate <= today) dueToday += 1
      else if (!item.refresherDone) upcoming += 1
      continue
    }
    if (item.dueDate < today) overdue += 1
    else if (item.dueDate === today) dueToday += 1
    else upcoming += 1
  }
  return { dueToday, overdue, upcoming, learned, total: practice.length }
}

export const buildActiveItems = ({ sessions = [], followUps = [], now = Date.now() } = {}) => {
  const items = []
  for (const session of sessions) {
    if (!['in_progress', 'configured'].includes(session.status)) continue
    const answered = Array.isArray(session.userAnswers) ? session.userAnswers.length : 0
    const total = Number(session.questionCount) || (Array.isArray(session.questions) ? session.questions.length : 0)
    const startedAt = session.createdAt || new Date(now).toISOString()
    const elapsed = Math.max(0, Math.round((now - new Date(startedAt).getTime()) / 1000))
    const remainingSeconds = Number(session.timeLimit) ? Math.max(0, Number(session.timeLimit) - elapsed) : null
    items.push({
      id: String(session._id),
      kind: 'test',
      featureId: 'technical-test',
      title: Array.isArray(session.selectedStacks) && session.selectedStacks.length
        ? session.selectedStacks.join(' + ')
        : 'Technical test',
      subtitle: 'Technical Test',
      progressLabel: total ? `${answered} of ${total} answered` : 'Not started',
      percent: total ? Math.min(100, Math.round((answered / total) * 100)) : 0,
      resumeUrl: `/test/${session._id}`,
      remainingSeconds,
      startedAt,
      canDiscard: true,
    })
  }
  for (const session of followUps) {
    if (session.status !== 'in_progress') continue
    const turns = Array.isArray(session.turns) ? session.turns : []
    const voice = turns.some(turn => turn.mode === 'voice')
    const total = Number(session.mainQuestionCount) || (Array.isArray(session.mainQuestions) ? session.mainQuestions.length : 0)
    const answered = turns.filter(turn => turn.kind === 'main').length
    items.push({
      id: String(session._id),
      kind: 'followup',
      featureId: voice ? 'voice-interview' : 'ai-followup',
      title: Array.isArray(session.technologies) && session.technologies.length
        ? session.technologies.join(', ')
        : (voice ? 'Voice interview' : 'Follow-up interview'),
      subtitle: voice ? 'Voice Interview' : 'AI Follow-up Interview',
      progressLabel: total ? `Question ${Math.min(answered + 1, total)} of ${total}` : 'In progress',
      percent: total ? Math.min(100, Math.round((answered / total) * 100)) : 0,
      resumeUrl: voice ? `/voice-interview/${session._id}` : `/followup/${session._id}`,
      remainingSeconds: null,
      startedAt: session.updatedAt || session.createdAt || new Date(now).toISOString(),
      canDiscard: true,
    })
  }
  return items.sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))
}

export const buildFeatureStats = ({ sessions = [], followUps = [], practice = [], deepDives = [], atsReports = [] } = {}) => {
  const stats = {}
  const put = (featureId, { score = null, date = null, attempts = 0 } = {}) => {
    const current = stats[featureId] || { attempts: 0, lastScore: null, lastUsedAt: null }
    current.attempts += attempts
    if (score != null && (current.lastScore == null || new Date(date) > new Date(current.lastUsedAt || 0))) {
      current.lastScore = score
      current.lastUsedAt = date
    } else if (!current.lastUsedAt && date) {
      current.lastUsedAt = date
    }
    stats[featureId] = current
  }

  for (const session of sessions) {
    if (session.status !== 'evaluated') continue
    put('technical-test', { score: sessionScore(session), date: session.evaluatedAt || session.createdAt, attempts: 1 })
  }
  for (const session of followUps) {
    if (session.status !== 'completed') continue
    const voice = (session.turns || []).some(turn => turn.mode === 'voice')
    put(voice ? 'voice-interview' : 'ai-followup', {
      score: followUpScore(session),
      date: session.completedAt || session.createdAt,
      attempts: 1,
    })
  }
  for (const report of deepDives) {
    put('project-deepdive', {
      score: Number.isFinite(Number(report?.report?.overallScore)) ? Math.round(Number(report.report.overallScore)) : null,
      date: report.createdAt,
      attempts: 1,
    })
  }
  for (const report of atsReports) {
    put('resume-proof', {
      score: Number.isFinite(Number(report?.overallScore)) ? Math.round(Number(report.overallScore)) : null,
      date: report.lastCheckedAt || report.createdAt,
      attempts: 1,
    })
  }
  const learned = practice.filter(item => item.status === 'learned').length
  put('practice-mistakes', {
    score: practice.length ? Math.round((learned / practice.length) * 100) : null,
    date: practice.reduce((latest, item) => {
      const date = item.lastReviewedAt || item.updatedAt
      return date && (!latest || new Date(date) > new Date(latest)) ? date : latest
    }, null),
    attempts: practice.length,
  })
  stats['jd-interview'] = stats['jd-interview'] || { attempts: 0, lastScore: null, lastUsedAt: null }
  stats['hr-round'] = stats['hr-round'] || { attempts: 0, lastScore: null, lastUsedAt: null }
  stats['live-coding'] = stats['live-coding'] || { attempts: 0, lastScore: null, lastUsedAt: null }
  return stats
}

export const buildRecent = ({ sessions = [], followUps = [], deepDives = [], atsReports = [] } = {}) => {
  const items = []
  for (const session of sessions) {
    const score = sessionScore(session)
    items.push({
      id: String(session._id),
      featureId: 'technical-test',
      title: Array.isArray(session.selectedStacks) && session.selectedStacks.length
        ? session.selectedStacks.join(' + ')
        : 'Technical test',
      score,
      status: session.status,
      date: session.evaluatedAt || session.submittedAt || session.createdAt,
      href: session.status === 'evaluated'
        ? `/results/${session._id}`
        : session.status === 'in_progress' || session.status === 'configured'
          ? `/test/${session._id}`
          : '/history',
    })
  }
  for (const session of followUps) {
    const voice = (session.turns || []).some(turn => turn.mode === 'voice')
    items.push({
      id: String(session._id),
      featureId: voice ? 'voice-interview' : 'ai-followup',
      title: Array.isArray(session.technologies) && session.technologies.length
        ? session.technologies.join(', ')
        : (voice ? 'Voice interview' : 'Follow-up interview'),
      score: followUpScore(session),
      status: session.status === 'completed' ? 'evaluated' : 'in_progress',
      date: session.completedAt || session.updatedAt || session.createdAt,
      href: session.status === 'completed'
        ? (voice ? `/voice-interview/${session._id}` : `/followup/${session._id}`)
        : (voice ? `/voice-interview/${session._id}` : `/followup/${session._id}`),
    })
  }
  for (const report of deepDives) {
    items.push({
      id: String(report._id),
      featureId: 'project-deepdive',
      title: report?.project?.name || 'Project deep-dive',
      score: Number.isFinite(Number(report?.report?.overallScore)) ? Math.round(Number(report.report.overallScore)) : null,
      status: 'evaluated',
      date: report.createdAt,
      href: '/project-deepdive',
    })
  }
  for (const report of atsReports) {
    items.push({
      id: String(report._id),
      featureId: 'resume-proof',
      title: report.fileName || 'Resume check',
      score: Number.isFinite(Number(report?.overallScore)) ? Math.round(Number(report.overallScore)) : null,
      status: 'evaluated',
      date: report.lastCheckedAt || report.createdAt,
      href: '/ats',
    })
  }
  return items
    .filter(item => item.date)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8)
}

export const BADGE_CATALOG = [
  { id: 'first-interview', title: 'First Steps', description: 'Finish your first interview', goal: 1, metric: 'interviews' },
  { id: 'five-interviews', title: 'On a Roll', description: 'Finish five interviews', goal: 5, metric: 'interviews' },
  { id: 'sharp-shooter', title: 'Sharp Shooter', description: 'Score 80% or higher', goal: 80, metric: 'bestScore' },
  { id: 'consistent', title: 'Consistent', description: 'Reach a 7-day streak', goal: 7, metric: 'streak' },
  { id: 'mistake-slayer', title: 'Mistake Slayer', description: 'Master 10 practice questions', goal: 10, metric: 'learned' },
  { id: 'resume-ready', title: 'Resume Ready', description: 'Upload a resume', goal: 1, metric: 'resume' },
  { id: 'speak-up', title: 'Speak Up', description: 'Finish one voice interview', goal: 1, metric: 'voice' },
]

export const buildBadges = ({ stats, streak, practice, resume, featureStats, sessions = [] } = {}) => {
  const metrics = {
    interviews: stats.totalInterviews,
    bestScore: stats.bestScore,
    streak: streak.current,
    learned: practice.learned,
    resume: resume.exists ? 1 : 0,
    voice: featureStats['voice-interview']?.attempts || 0,
  }
  const unlocked = []
  const locked = []
  for (const badge of BADGE_CATALOG) {
    const value = Math.max(0, Number(metrics[badge.metric]) || 0)
    if (value >= badge.goal) unlocked.push({ ...badge, progress: badge.goal })
    else locked.push({ ...badge, progress: Math.min(value, badge.goal) })
  }
  // Existing session badges still appear so old achievements are not lost.
  const seen = new Set(BADGE_CATALOG.map(badge => badge.id))
  for (const session of sessions) {
    for (const badge of session.badges || []) {
      const id = String(badge?.kind || badge?.title || '').trim()
      if (!id || seen.has(id)) continue
      seen.add(id)
      unlocked.push({
        id,
        title: badge?.title || id,
        description: badge?.description || 'Earned in an interview',
        earnedAt: session.evaluatedAt || session.createdAt,
        progress: 1,
        goal: 1,
      })
    }
  }
  return { unlocked, locked }
}

export const buildResume = (user) => {
  const resume = user?.savedResume || null
  const checks = [
    { id: 'resume', label: 'Upload a resume', done: Boolean(resume), fixHref: '/upload' },
    { id: 'projects', label: 'Add at least one project', done: Number(resume?.projects) > 0 || (resume?.projectItems?.length || 0) > 0, fixHref: '/profile' },
    { id: 'role', label: 'Pick a target role', done: Boolean(user?.targetRole), fixHref: '/profile#settings' },
    { id: 'goal', label: 'Set a weekly goal', done: Number(user?.weeklyGoal) >= 1, fixHref: '/profile#settings' },
  ]
  const done = checks.filter(check => check.done).length
  return {
    exists: Boolean(resume),
    fileName: resume?.fileName || '',
    uploadedAt: resume?.uploadedAt || null,
    skillsCount: Array.isArray(resume?.skills) ? resume.skills.length : 0,
    projectsCount: Number(resume?.projects) || (resume?.projectItems?.length || 0),
    completeness: Math.round((done / checks.length) * 100),
    checks,
  }
}

export const buildAiUsage = (usage, today = todayKolkata()) => {
  const limit = Math.max(1, Number(usage?.limit) || Number(process.env.AI_DAILY_LIMIT) || 50)
  const used = Math.max(0, Number(usage?.count) || 0)
  const remaining = Math.max(0, limit - used)
  return {
    used,
    limit,
    remaining,
    percent: Math.min(100, Math.round((used / limit) * 100)),
    resetsAt: istResetAt(today),
    breakdown: [],
  }
}

export const buildRecommendations = ({
  featureStats = {},
  practice = {},
  resume = {},
  techStrength = [],
  lastActivityAt = null,
  now = Date.now(),
} = {}) => {
  const out = []
  const push = (item) => {
    if (!item || out.length >= 3) return
    if (out.some(existing => existing.featureId === item.featureId)) return
    out.push(item)
  }

  const weakest = [...techStrength].sort((a, b) => a.score - b.score)[0]
  if (weakest && weakest.score < 75) {
    push({
      featureId: 'technical-test',
      title: `Retest ${weakest.subject}`,
      reason: `Your ${weakest.subject} accuracy is ${weakest.score}%.`,
      prefill: { tech: weakest.subject },
      cta: 'Start a focused test',
    })
  }

  const due = (practice.dueToday || 0) + (practice.overdue || 0)
  if (due > 0) {
    push({
      featureId: 'practice-mistakes',
      title: `Practice ${due} due ${due === 1 ? 'question' : 'questions'}`,
      reason: `${due} ${due === 1 ? 'review is' : 'reviews are'} due today.`,
      prefill: {},
      cta: 'Open the due queue',
    })
  }

  if (!resume.exists) {
    push({
      featureId: 'technical-test',
      title: 'Upload your resume',
      reason: 'A saved resume unlocks every resume-based interview.',
      prefill: {},
      cta: 'Upload resume',
    })
  }

  const untried = ['project-deepdive', 'hr-round', 'voice-interview', 'jd-interview']
    .find(featureId => (featureStats[featureId]?.attempts || 0) === 0)
  if (untried) {
    const labels = {
      'project-deepdive': 'Project Deep-dive',
      'hr-round': 'HR Round',
      'voice-interview': 'Voice Interview',
      'jd-interview': 'Job Description Interview',
    }
    push({
      featureId: untried,
      title: `Try ${labels[untried]}`,
      reason: 'You have not tried this interview type yet.',
      prefill: {},
      cta: 'Try it once',
    })
  }

  if (lastActivityAt && (now - new Date(lastActivityAt).getTime()) > 14 * 24 * 60 * 60 * 1000) {
    push({
      featureId: 'technical-test',
      title: 'Get back into practice',
      reason: 'It has been more than two weeks since your last session.',
      prefill: {},
      cta: 'Start a warm-up',
    })
  }

  if (!out.length) {
    push({
      featureId: 'technical-test',
      title: 'Start a recommended interview',
      reason: 'A 10-question test is the fastest way to find your next weak spot.',
      prefill: { questionCount: 10 },
      cta: 'Start 10 questions',
    })
  }

  return out
}

/** Feature id -> real client route. Mirrors client/src/lib/features.js. */
export const FEATURE_ROUTES = {
  'technical-test': '/upload',
  'practice-mistakes': '/practice',
  'jd-interview': '/jd-interview',
  'project-deepdive': '/project-deepdive',
  'hr-round': '/hr-round',
  'ai-followup': '/followup',
  'voice-interview': '/voice-interview',
  'resume-proof': '/ats',
}

/** Build a route plus optional prefill query for a recommendation. */
export const recommendationHref = (featureId, prefill = {}) => {
  const route = FEATURE_ROUTES[featureId] || '/upload'
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(prefill || {})) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  const query = params.toString()
  return query ? `${route}?${query}` : route
}

export const buildCta = ({ activeItems = [], practice = {}, resume = {}, recommendations = [] } = {}) => {
  const active = activeItems[0]
  if (active) {
    return {
      kind: 'resume',
      label: `Resume ${active.subtitle}`,
      href: active.resumeUrl,
      featureId: active.featureId,
      reason: 'You have an interview in progress.',
    }
  }
  const due = (practice.dueToday || 0) + (practice.overdue || 0)
  if (due > 0) {
    return {
      kind: 'practice',
      label: `Practice ${due} due ${due === 1 ? 'question' : 'questions'}`,
      href: '/practice',
      featureId: 'practice-mistakes',
      reason: 'Reviews are due today.',
    }
  }
  if (!resume.exists) {
    return {
      kind: 'upload',
      label: 'Upload your resume',
      href: '/upload',
      featureId: 'technical-test',
      reason: 'A resume unlocks every interview type.',
    }
  }
  const recommendation = recommendations[0]
  const featureId = recommendation?.featureId || 'technical-test'
  const prefill = recommendation?.prefill || {}
  return {
    kind: 'recommended',
    label: recommendation?.title || 'Start a recommended interview',
    href: recommendationHref(featureId, prefill),
    featureId,
    reason: recommendation?.reason || 'Start with a short, focused session.',
    prefill,
  }
}

/* ──────────────────────────────  assembly  ────────────────────────────── */

const EMPTY_STREAK = { current: 0, longest: 0, activeToday: false, lastActiveDate: null }
const EMPTY_WEEK = { completed: 0, goal: 3, percent: 0, startsOn: null }
const EMPTY_PRACTICE = { dueToday: 0, overdue: 0, upcoming: 0, learned: 0, total: 0 }
const EMPTY_STATS = {
  totalInterviews: 0, averageScore: 0, bestScore: 0, currentStreak: 0,
  questionsPracticed: 0, skillsProven: 0,
  deltas: { totalInterviews: 0, averageScore: 0, bestScore: 0, currentStreak: 0, questionsPracticed: 0, skillsProven: 0 },
}
const EMPTY_RESUME = { exists: false, completeness: 0, checks: [] }

export const buildDashboard = ({
  user,
  sessions = [],
  followUps = [],
  practice = [],
  deepDives = [],
  atsReports = [],
  aiUsage = null,
  today = todayKolkata(),
  now = Date.now(),
  failedSections = [],
} = {}) => {
  const errors = failedSections.map(section => ({ section, message: 'This section could not load.' }))
  const failed = (name) => failedSections.includes(name)

  /**
   * Build one section. A failed query or an unexpected shape returns null and
   * records the section, so the rest of the dashboard still renders.
   */
  const build = (name, run, fallback = null) => {
    if (failed(name)) return { ok: false, value: fallback }
    try {
      return { ok: true, value: run() }
    } catch (error) {
      errors.push({ section: name, message: 'This section could not load.' })
      return { ok: false, value: fallback }
    }
  }

  const dates = activityDates({ sessions, followUps, practice })
  const streak = build('streak', () => computeIstStreak(dates, today), EMPTY_STREAK).value || EMPTY_STREAK
  const weeklyGoal = build('weeklyGoal', () => computeWeeklyGoal(dates, user?.weeklyGoal, today), EMPTY_WEEK).value || EMPTY_WEEK
  const proof = build('proof', () => buildProof(sessions), { proven: 0, shaky: 0, notShown: 0, total: 0, weakSkills: [] }).value
  const entries = build('trend', () => scoreEntries({ sessions, followUps }), []).value || []
  const practiceSummary = build('practice', () => buildPractice(practice, today), EMPTY_PRACTICE).value || EMPTY_PRACTICE
  const resume = build('resume', () => buildResume(user), EMPTY_RESUME).value || EMPTY_RESUME
  const featureStats = build('featureStats', () => buildFeatureStats({ sessions, followUps, practice, deepDives, atsReports }), {}).value || {}
  const techStrength = build('techStrength', () => buildTechStrength(sessions), []).value || []
  const recent = build('recent', () => buildRecent({ sessions, followUps, deepDives, atsReports }), []).value || []
  const activeItems = build('activeItems', () => buildActiveItems({ sessions, followUps, now }), []).value || []
  const stats = build('stats', () => buildStats({ entries, sessions, followUps, practice, streak, proof }), EMPTY_STATS).value || EMPTY_STATS
  const ai = build('aiUsage', () => buildAiUsage(aiUsage, today), { used: 0, limit: 50, remaining: 50, percent: 0, resetsAt: istResetAt(today), breakdown: [] }).value
  const lastActivityAt = dates.length
    ? dates.reduce((latest, date) => (!latest || new Date(date) > new Date(latest) ? date : latest), null)
    : null
  const recommendations = build('recommendations', () => buildRecommendations({
    featureStats, practice: practiceSummary, resume, techStrength, lastActivityAt, now,
  }), []).value || []
  const trend = build('trend', () => entries
    .filter(entry => withinWindow(entry.date, daysAgoIso(30)))
    .slice(-30)
    .map(entry => ({
      id: entry.id,
      date: entry.date,
      score: entry.score,
      featureId: entry.featureId,
      label: new Date(entry.date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric' }),
    })), []).value || []
  const heatmap = build('heatmap', () => buildHeatmap(dates, { today }), []).value || []
  const badges = build('badges', () => buildBadges({
    stats, streak, practice: practiceSummary, resume, featureStats, sessions,
  }), { unlocked: [], locked: [] }).value || { unlocked: [], locked: [] }
  const cta = build('cta', () => buildCta({ activeItems, practice: practiceSummary, resume, recommendations }), null).value

  const xp = computeXp({ sessions, followUps, practice })
  const level = levelFromXp(xp)
  const nullIfFailed = (name, value) => (failed(name) ? null : value)

  return {
    user: {
      id: String(user?._id || ''),
      name: user?.name || 'Candidate',
      firstName: String(user?.name || 'there').trim().split(/\s+/)[0] || 'there',
      avatar: user?.avatar || '🧑‍💻',
      targetRole: user?.targetRole || '',
      ...level,
      streak,
      weeklyGoal,
      memberSince: user?.createdAt || null,
    },
    activeItems: nullIfFailed('activeItems', activeItems),
    stats: nullIfFailed('stats', stats),
    featureStats: nullIfFailed('featureStats', featureStats),
    practice: nullIfFailed('practice', practiceSummary),
    proof: nullIfFailed('proof', proof),
    trend: nullIfFailed('trend', trend),
    techStrength: nullIfFailed('techStrength', techStrength),
    heatmap: nullIfFailed('heatmap', heatmap),
    recent: nullIfFailed('recent', recent),
    badges: nullIfFailed('badges', badges),
    resume: nullIfFailed('resume', resume),
    aiUsage: nullIfFailed('aiUsage', ai),
    recommendations: nullIfFailed('recommendations', recommendations),
    cta: nullIfFailed('cta', cta),
    meta: {
      generatedAt: new Date(now).toISOString(),
      cached: false,
      timezone: 'Asia/Kolkata',
      today,
      errors,
    },
  }
}

/* ──────────────────────────────  controllers  ────────────────────────────── */

const monthStart = () => new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)

export const getDashboard = async (req, res, next) => {
  try {
    if (!req.user?._id) throw httpError('Please log in to continue.', 401)
    const userId = req.user._id

    const cached = await getCachedDashboard(userId)
    if (cached) {
      return res.json({ success: true, data: { ...cached, meta: { ...cached.meta, cached: true } } })
    }

    const owner = ownerQuery(userId)
    const failedSections = []
    const safeQuery = async (name, run, fallback) => {
      try {
        return await run()
      } catch (error) {
        logger.error({ err: { message: error?.message }, section: name }, 'Dashboard section failed')
        failedSections.push(name)
        return fallback
      }
    }

    const [sessions, followUps, practice, deepDives, atsReports, aiUsage] = await Promise.all([
      safeQuery('sessions', () => TestSession.find({ ...owner })
        .sort({ createdAt: -1 })
        .limit(300)
        .select('selectedStacks level questionCount timeLimit status results badges userAnswers.questionId createdAt submittedAt evaluatedAt')
        .lean(), []),
      safeQuery('followUps', () => FollowUpInterview.find({ ...owner })
        .sort({ createdAt: -1 })
        .limit(200)
        .select('technologies level mainQuestionCount status turns.questionId turns.kind turns.mode mainQuestions.id report createdAt updatedAt completedAt')
        .lean(), []),
      safeQuery('practice', () => PracticeMistake.find({ ...owner })
        .select('status dueDate refresherDone tech difficulty correctCount lastReviewedAt updatedAt')
        .lean(), []),
      safeQuery('deepDives', () => ProjectDeepDiveReport.find({ ...owner, createdAt: { $gte: monthStart() } })
        .sort({ createdAt: -1 })
        .limit(30)
        .select('project.name report.overallScore createdAt')
        .lean(), []),
      safeQuery('atsReports', () => ATSReport.find({ ...owner, createdAt: { $gte: monthStart() } })
        .sort({ createdAt: -1 })
        .limit(30)
        .select('fileName overallScore lastCheckedAt createdAt')
        .lean(), []),
      safeQuery('aiUsage', () => AiUsage.findOne({ ...owner, day: todayKolkata() }).lean(), null),
    ])

    const data = buildDashboard({
      user: req.user,
      sessions,
      followUps,
      practice,
      deepDives,
      atsReports,
      aiUsage,
      failedSections,
    })

    await setCachedDashboard(userId, data)
    res.json({ success: true, data })
  } catch (error) {
    next(error)
  }
}

export const getGoal = async (req, res, next) => {
  try {
    if (!req.user?._id) throw httpError('Please log in to continue.', 401)
    const [sessions, followUps, practice] = await Promise.all([
      TestSession.find({ user: req.user._id }).select('createdAt evaluatedAt submittedAt').lean(),
      FollowUpInterview.find({ user: req.user._id }).select('createdAt completedAt updatedAt').lean(),
      PracticeMistake.find({ user: req.user._id }).select('lastReviewedAt').lean(),
    ])
    const dates = activityDates({ sessions, followUps, practice })
    res.json({
      success: true,
      data: {
        weeklyGoal: Math.min(20, Math.max(1, Number(req.user.weeklyGoal) || 3)),
        week: computeWeeklyGoal(dates, req.user.weeklyGoal),
      },
    })
  } catch (error) {
    next(error)
  }
}

export const updateGoal = async (req, res, next) => {
  try {
    if (!req.user?._id) throw httpError('Please log in to continue.', 401)
    const goal = Number(req.body?.weeklyGoal)
    if (!Number.isInteger(goal) || goal < 1 || goal > 20) {
      throw httpError('Weekly goal must be a number between 1 and 20.', 400)
    }
    const user = await User.findByIdAndUpdate(req.user._id, { weeklyGoal: goal }, { returnDocument: 'after', runValidators: true })
    if (!user) throw httpError('User not found.', 404)
    await invalidateDashboardCache(req.user._id)
    res.json({ success: true, data: { user: publicUser(user), weeklyGoal: goal } })
  } catch (error) {
    next(error)
  }
}

/** Discard an unfinished item. Only the authenticated owner can delete it. */
export const discardActiveItem = async (req, res, next) => {
  try {
    if (!req.user?._id) throw httpError('Please log in to continue.', 401)
    const { kind, id } = req.params
    const model = kind === 'test' ? TestSession : kind === 'followup' ? FollowUpInterview : null
    if (!model) throw httpError('Unknown active item type.', 400)
    const result = await model.deleteOne({ _id: id, user: req.user._id })
    if (!result.deletedCount) throw httpError('Active item not found.', 404)
    await invalidateDashboardCache(req.user._id)
    res.json({ success: true, message: 'Removed from your active list.' })
  } catch (error) {
    next(error)
  }
}
