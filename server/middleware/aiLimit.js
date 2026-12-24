import AiUsage from '../models/AiUsage.js'
import { kolkataDateString } from '../utils/kolkata.js'

const dailyLimit = () => Math.max(1, Number(process.env.AI_DAILY_LIMIT) || 50)

const setQuotaHeaders = (res, limit, count) => {
  res.setHeader('X-AI-Daily-Limit', limit)
  res.setHeader('X-AI-Daily-Remaining', Math.max(0, limit - count))
}

/**
 * Shared daily AI quota. Each request consumes `cost` credits (default 1) per
 * authenticated user per Kolkata day. Expensive multi-call endpoints should
 * use a higher cost so the same budget caps real provider spend.
 *
 * Blocked attempts are rolled back so a 429 does not consume quota.
 */
export const createAiDailyLimit = ({ cost = 1 } = {}) => {
  const weight = Math.max(1, Math.ceil(Number(cost) || 1))

  return async (req, res, next) => {
    if (!req.user?._id) {
      return res.status(401).json({ success: false, message: 'Please log in to continue.' })
    }

    const day = kolkataDateString()
    const limit = dailyLimit()

    try {
      let usage
      try {
        usage = await AiUsage.findOneAndUpdate(
          { user: req.user._id, day },
          { $inc: { count: weight }, $setOnInsert: { limit } },
          { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
        ).lean()
      } catch (error) {
        // A duplicate-key race can happen on the first two parallel requests of
        // a day. Retry the increment once before treating it as a server error.
        if (error?.code !== 11000) throw error
        usage = await AiUsage.findOneAndUpdate(
          { user: req.user._id, day },
          { $inc: { count: weight } },
          { returnDocument: 'after' },
        ).lean()
        if (!usage) throw error
      }

      if (usage.count > limit) {
        await AiUsage.updateOne(
          { _id: usage._id },
          { $inc: { count: -weight } },
        ).catch(() => {})
        res.setHeader('X-AI-Daily-Limit', limit)
        res.setHeader('X-AI-Daily-Remaining', 0)
        return res.status(429).json({
          success: false,
          code: 'AI_DAILY_LIMIT',
          message: `You have reached today's AI limit (${limit} AI credits). Please try again tomorrow.`,
        })
      }

      setQuotaHeaders(res, limit, usage.count)
      return next()
    } catch (error) {
      return next(error)
    }
  }
}

/** Default one-credit daily AI quota used by single-call AI routes. */
export const aiDailyLimit = createAiDailyLimit()
