import TestSession from '../models/TestSession.js'
import { publicUser } from '../utils/user.js'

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
          badgeMap.set(key, {
            ...badge,
            count: 1,
            earnedAt: session.evaluatedAt || session.createdAt,
          })
        }
      }
    }

    const badges = [...badgeMap.values()].sort((a, b) => b.count - a.count)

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
    })
  } catch (error) {
    next(error)
  }
}
