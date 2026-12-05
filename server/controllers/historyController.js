import TestSession from '../models/TestSession.js'
import { summarizeSession } from './profileController.js'

const ALLOWED_STATUSES = ['configured', 'in_progress', 'submitted', 'evaluated', 'failed']

// @desc  Paginated interview history for the logged-in user
// @route GET /api/history?page=1&limit=10&status=evaluated
export const getHistory = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10))
    const filter = { user: req.user._id }

    const status = String(req.query.status || '').toLowerCase()
    if (ALLOWED_STATUSES.includes(status)) filter.status = status

    const [sessions, total] = await Promise.all([
      TestSession.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('selectedStacks level questionCount status results badges createdAt submittedAt evaluatedAt')
        .lean(),
      TestSession.countDocuments(filter),
    ])

    res.json({
      success: true,
      sessions: sessions.map(summarizeSession),
      pagination: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
        hasMore: page * limit < total,
      },
    })
  } catch (error) {
    next(error)
  }
}
