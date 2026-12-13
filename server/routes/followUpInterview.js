import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'
import { aiDailyLimit } from '../middleware/aiLimit.js'
import {
  startFollowUpInterview,
  getFollowUpInterview,
  listFollowUpInterviews,
  submitFollowUpAnswer,
  getFollowUpHint,
  endFollowUpInterview,
} from '../controllers/followUpInterviewController.js'

const router = express.Router()
router.use(requireAuth)

const ipLimit = Math.max(1, Number(process.env.FOLLOWUP_RATE_LIMIT_IP) || 30)
const userLimit = Math.max(1, Number(process.env.FOLLOWUP_RATE_LIMIT_USER) || 60)
const windowMs = 5 * 60 * 1000

const ipLimiter = rateLimit({
  windowMs,
  max: ipLimit,
  message: 'Too many voice interview requests. Please wait a few minutes and try again.',
})
const userLimiter = rateLimit({
  windowMs,
  max: userLimit,
  keyGenerator: (req) => `user:${req.user?._id || req.ip || 'unknown'}`,
  message: 'You are sending voice interview requests too quickly. Please slow down.',
})

const aiRouteGuards = [ipLimiter, userLimiter, aiDailyLimit]

router.get('/', listFollowUpInterviews)
router.get('/:id', getFollowUpInterview)
router.post('/start', ...aiRouteGuards, startFollowUpInterview)
router.post('/:id/answer', ...aiRouteGuards, submitFollowUpAnswer)
router.post('/:id/hint', ...aiRouteGuards, getFollowUpHint)
router.post('/:id/end', ...aiRouteGuards, endFollowUpInterview)

export default router
