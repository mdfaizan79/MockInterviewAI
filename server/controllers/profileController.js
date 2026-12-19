import mongoose from 'mongoose'
import TestSession from '../models/TestSession.js'
import ProjectDeepDiveReport from '../models/ProjectDeepDiveReport.js'
import PracticeMistake from '../models/PracticeMistake.js'
import ATSReport from '../models/ATSReport.js'
import FollowUpInterview from '../models/FollowUpInterview.js'
import AiUsage from '../models/AiUsage.js'
import Otp from '../models/Otp.js'
import User from '../models/User.js'
import { publicUser } from '../utils/user.js'
import { httpError } from '../utils/httpError.js'
import { clearAuthCookie } from '../middleware/auth.js'
import { addDaysToDateString, kolkataDateString, todayKolkata } from '../utils/kolkata.js'

const scoreOf = (session) => {
  const percentage = Number(session?.results?.percentage)
  return Number.isFinite(percentage) ? percentage : null
}

export const summarizeSession = (session) => ({
  id:            String(session._id),
  date:          session.evaluatedAt || session.submittedAt || session.createdAt,
  createdAt:     session.createdAt,
  stacks:        Array.isArray(session.selectedStacks) ? session.selectedStacks : [],
  level:         session.level || 'junior',
  questionCount: session.questionCount || 0,
  status:        session.status,
  score:         scoreOf(session),
  totalScore:    session.results?.totalScore ?? null,
  maxScore:      session.results?.maxScore ?? null,
  hasReport:     Boolean(session.results),
  badges:        Array.isArray(session.badges) ? session.badges : [],
})

const asText = (value, max = 200) => String(value ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max)

const isValidUrl = (value) => {
  if (!value) return true
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

const normalizeLinks = (links = {}) => {
  const out = {
    github: asText(links.github, 200),
    linkedin: asText(links.linkedin, 200),
    portfolio: asText(links.portfolio, 200),
  }
  for (const [key, value] of Object.entries(out)) {
    if (value && !isValidUrl(value)) throw httpError(`Enter a valid ${key} URL (https://...).`)
  }
  return out
}

const normalizeSkills = (value) => {
  const list = Array.isArray(value) ? value : []
  return [...new Set(list.map(skill => asText(skill, 40)).filter(Boolean))].slice(0, 30)
}

const normalizeProjectItems = (value) => {
  const list = Array.isArray(value) ? value : []
  return list.map(item => ({
    name: asText(item?.name, 120),
    description: asText(item?.description, 500),
    tech: normalizeSkills(item?.tech).slice(0, 12),
  })).filter(item => item.name || item.description).slice(0, 10)
}

// Streaks and weekly progress are computed on the Asia/Kolkata calendar day,
// independent of the server's TZ (which should be UTC in production).
const computeStreak = (sessions) => {
  const days = [...new Set(
    sessions
      .map(s => s.evaluatedAt || s.createdAt)
      .filter(Boolean)
      .map(d => kolkataDateString(new Date(d)))
  )].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))

  if (!days.length) return { current: 0, longest: 0, activeToday: false, lastActiveDate: null }

  const today = todayKolkata()
  const yesterday = addDaysToDateString(today, -1)
  const activeToday = days[0] === today
  let current = 0
  // allow streak if last active was yesterday or today
  if (days[0] === today || days[0] === yesterday) {
    let cursor = days[0]
    for (const day of days) {
      if (day === cursor) { current += 1; cursor = addDaysToDateString(cursor, -1) }
      else if (day < cursor) break
    }
  }

  // longest
  let longest = 1
  let run = 1
  for (let i = 1; i < days.length; i++) {
    if (addDaysToDateString(days[i], 1) === days[i - 1]) { run += 1; longest = Math.max(longest, run) }
    else if (days[i] === days[i - 1]) continue
    else run = 1
  }

  return {
    current,
    longest,
    activeToday,
    lastActiveDate: new Date(`${days[0]}T00:00:00.000Z`).toISOString(),
  }
}

const computeWeeklyProgress = (sessions, weeklyGoal) => {
  const today = todayKolkata()
  const [y, m, d] = today.split('-').map(Number)
  const dayOfWeek = new Date(Date.UTC(y, m - 1, d)).getUTCDay() // 0 Sun
  const diffToMonday = (dayOfWeek + 6) % 7
  const weekStart = addDaysToDateString(today, -diffToMonday)
  const completed = sessions.filter(s => {
    const date = s.evaluatedAt || s.createdAt
    if (!date) return false
    const day = kolkataDateString(new Date(date))
    return day >= weekStart && day <= today
  }).length
  const goal = Math.min(20, Math.max(1, Number(weeklyGoal) || 3))
  return { completed, goal, percent: Math.min(100, Math.round((completed / goal) * 100)) }
}

const buildInsights = (sessions, user) => {
  const skillMap = new Map()
  for (const session of sessions) {
    const cat = session?.results?.categoryScores || {}
    for (const [name, value] of Object.entries(cat)) {
      const key = name.trim()
      if (!key) continue
      const entry = skillMap.get(key) || { skill: key, total: 0, correct: 0, attempts: 0 }
      entry.total += Number(value?.total) || 0
      entry.correct += Number(value?.correct) || 0
      entry.attempts += 1
      skillMap.set(key, entry)
    }
  }

  const skillProgress = [...skillMap.values()]
    .map(item => ({
      skill: item.skill,
      percentage: item.total ? Math.round((item.correct / item.total) * 100) : 0,
      correct: Math.round(item.correct * 10) / 10,
      total: item.total,
      attempts: item.attempts,
    }))
    .sort((a, b) => b.percentage - a.percentage || b.total - a.total)

  const weakTopics = [...skillProgress]
    .filter(item => item.total > 0)
    .sort((a, b) => a.percentage - b.percentage || b.total - a.total)
    .slice(0, 5)

  const recentWeak = weakTopics[0]
  const savedSkills = Array.isArray(user?.skills) ? user.skills : []
  const resumeSkills = Array.isArray(user?.savedResume?.skills) ? user.savedResume.skills : []
  const pool = [...new Set([...savedSkills, ...resumeSkills].map(s => String(s).trim()).filter(Boolean))]
  const recommendedSkill = recentWeak?.skill || pool[0] || (sessions[0]?.selectedStacks?.[0]) || 'JavaScript'
  const lastLevel = sessions[0]?.level || 'junior'
  const recommended = {
    skill: recommendedSkill,
    level: lastLevel,
    reason: recentWeak
      ? `${recentWeak.skill} is your weakest area (${recentWeak.percentage}%). A focused retest will help.`
      : pool.length
        ? `Start with ${recommendedSkill} based on your saved skills.`
        : 'Take a quick JavaScript fundamentals test to build your baseline.',
  }

  return { skillProgress, weakTopics, recommended }
}

// @desc  Profile with aggregate stats, progress and badges
// @route GET /api/profile
export const getProfile = async (req, res, next) => {
  try {
    const sessions = await TestSession.find({ user: req.user._id, status: 'evaluated' })
      .sort({ evaluatedAt: -1, createdAt: -1 })
      .select('selectedStacks level questionCount results badges createdAt submittedAt evaluatedAt')
      .lean()

    const scores = sessions.map(scoreOf).filter(score => score !== null)
    const totalTests = scores.length
    const averageScore = totalTests
      ? Math.round(scores.reduce((sum, score) => sum + score, 0) / totalTests)
      : 0
    const bestScore = totalTests ? Math.max(...scores) : 0

    const progress = [...sessions]
      .reverse()
      .slice(-12)
      .map((session, index) => ({
        index: index + 1,
        date: session.evaluatedAt || session.createdAt,
        score: scoreOf(session) ?? 0,
        stacks: Array.isArray(session.selectedStacks) ? session.selectedStacks : [],
        sessionId: String(session._id),
      }))

    const badgeMap = new Map()
    for (const session of sessions) {
      for (const badge of session.badges || []) {
        const key = badge?.kind || badge?.title || 'badge'
        const existing = badgeMap.get(key)
        if (existing) {
          existing.count += 1
          existing.earnedAt = existing.earnedAt || session.evaluatedAt || session.createdAt
        } else {
          badgeMap.set(key, { ...badge, count: 1, earnedAt: session.evaluatedAt || session.createdAt })
        }
      }
    }

    const badges = [...badgeMap.values()].sort((a, b) => b.count - a.count)
    const streak = computeStreak(sessions)
    const weeklyGoal = computeWeeklyProgress(sessions, req.user.weeklyGoal)
    const insights = buildInsights(sessions, req.user)

    res.json({
      success: true,
      user: publicUser(req.user),
      stats: {
        totalTests,
        averageScore,
        bestScore,
        totalBadges: badges.reduce((sum, badge) => sum + badge.count, 0),
      },
      progress,
      badges,
      recent: sessions.slice(0, 3).map(summarizeSession),
      streak,
      weeklyGoal,
      ...insights,
    })
  } catch (error) {
    next(error)
  }
}

// @desc  Update profile details
// @route PATCH /api/profile
export const updateProfileDetails = async (req, res, next) => {
  try {
    const body = req.body || {}
    const updates = {}

    if (body.name !== undefined) {
      const name = asText(body.name, 80)
      if (!name) throw httpError('Name cannot be empty.')
      updates.name = name
    }
    if (body.avatar !== undefined) {
      const avatar = asText(body.avatar, 500)
      updates.avatar = avatar || '🧑‍💻'
    }
    if (body.skills !== undefined) {
      if (!Array.isArray(body.skills)) throw httpError('Skills must be a list.')
      updates.skills = normalizeSkills(body.skills)
    }
    if (body.bio !== undefined) updates.bio = asText(body.bio, 500)
    if (body.education !== undefined) updates.education = asText(body.education, 200)
    if (body.experience !== undefined) updates.experience = asText(body.experience, 120)
    if (body.targetRole !== undefined) updates.targetRole = asText(body.targetRole, 120)
    if (body.links !== undefined) {
      if (!body.links || typeof body.links !== 'object' || Array.isArray(body.links)) throw httpError('Links must be an object.')
      updates.links = normalizeLinks(body.links)
    }
    if (body.weeklyGoal !== undefined) {
      const goal = Number(body.weeklyGoal)
      if (!Number.isInteger(goal) || goal < 1 || goal > 20) throw httpError('Weekly goal must be a number between 1 and 20.')
      updates.weeklyGoal = goal
    }

    if (!Object.keys(updates).length) throw httpError('Nothing to update.')

    const user = await User.findByIdAndUpdate(req.user._id, updates, { returnDocument: 'after', runValidators: true })
    if (!user) throw httpError('User not found.', 404)
    res.json({ success: true, user: publicUser(user) })
  } catch (error) {
    next(error)
  }
}

// @desc  Save parsed resume to profile
// @route PUT /api/profile/resume
export const saveResume = async (req, res, next) => {
  try {
    const body = req.body || {}
    const projectItems = normalizeProjectItems(body.projectItems)
    const savedResume = {
      fileName: asText(body.fileName, 160) || 'resume',
      uploadedAt: new Date(),
      name: asText(body.name, 120),
      experience: asText(body.experience, 120),
      education: asText(body.education, 240),
      skills: normalizeSkills(body.skills),
      projects: Math.max(0, Math.min(100, Number(body.projects) || projectItems.length || 0)),
      projectItems,
      companies: Array.isArray(body.companies) ? body.companies.map(c => asText(c, 80)).filter(Boolean).slice(0, 20) : [],
      summary: asText(body.summary, 1200),
      rawText: String(body.rawText || '').slice(0, 6000),
    }

    const hasMeaning = savedResume.skills.length || savedResume.summary || savedResume.rawText.length >= 40
    if (!hasMeaning) throw httpError('Resume data is empty. Upload and parse a resume first.')

    // Also merge skills into profile skills (non-destructive)
    const mergedSkills = [...new Set([...(req.user.skills || []), ...savedResume.skills])].slice(0, 30)

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { savedResume, skills: mergedSkills } },
      { returnDocument: 'after', runValidators: true },
    )
    if (!user) throw httpError('User not found.', 404)
    res.json({ success: true, user: publicUser(user), message: 'Resume saved to your profile.' })
  } catch (error) {
    next(error)
  }
}

// @desc  Update the project list extracted from the saved resume
// @route PATCH /api/profile/projects
export const updateSavedProjects = async (req, res, next) => {
  try {
    if (!req.user.savedResume) {
      throw httpError('Upload and parse a resume before editing resume projects.', 400)
    }
    if (!Array.isArray(req.body?.projectItems)) {
      throw httpError('Project list must be an array.')
    }
    const projectItems = normalizeProjectItems(req.body.projectItems)
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: {
          'savedResume.projectItems': projectItems,
          'savedResume.projects': projectItems.length,
        },
      },
      { returnDocument: 'after', runValidators: true },
    )
    if (!user) throw httpError('User not found.', 404)
    res.json({ success: true, user: publicUser(user), message: 'Projects updated.' })
  } catch (error) {
    next(error)
  }
}

// @desc  Delete saved resume
// @route DELETE /api/profile/resume
export const deleteSavedResume = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(req.user._id, { $set: { savedResume: null } }, { returnDocument: 'after' })
    if (!user) throw httpError('User not found.', 404)
    res.json({ success: true, user: publicUser(user), message: 'Saved resume deleted.' })
  } catch (error) {
    next(error)
  }
}

// @desc  Delete account and owned data
// @route DELETE /api/profile
export const deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user._id
    const user = await User.findById(userId).lean()
    const identifiers = [user?.email, user?.mobile].filter(Boolean)
    await Promise.all([
      TestSession.deleteMany({ user: userId }),
      ProjectDeepDiveReport.deleteMany({ user: userId }),
      PracticeMistake.deleteMany({ user: userId }),
      ATSReport.deleteMany({ user: userId }),
      FollowUpInterview.deleteMany({ user: userId }),
      AiUsage.deleteMany({ user: userId }),
      identifiers.length
        ? Otp.deleteMany({ identifier: { $in: identifiers } })
        : Promise.resolve(),
      User.findByIdAndDelete(userId),
    ])
    clearAuthCookie(res)
    res.json({ success: true, message: 'Your account and data were deleted.' })
  } catch (error) {
    next(error)
  }
}
