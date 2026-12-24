import { rateLimit } from './rateLimit.js'
import { createAiDailyLimit } from './aiLimit.js'

const windowMs = Math.max(1000, Number(process.env.AI_RATE_WINDOW_MS) || 5 * 60 * 1000)
const max = Math.max(1, Number(process.env.AI_RATE_LIMIT_MAX) || 30)

/**
 * Per-user burst limiter shared by every AI route. One scope means a user
 * cannot exceed the total AI request rate by hopping between endpoints.
 */
export const aiUserRateLimit = rateLimit({
  windowMs,
  max,
  keyGenerator: (req) => `user:${req.user?._id || req.ip || 'unknown'}`,
  message: 'Too many AI requests. Please wait a few minutes and try again.',
})

/** Weighted daily AI quota helper for routes that make heavier model calls. */
export const aiQuota = (cost = 1) => createAiDailyLimit({ cost })
