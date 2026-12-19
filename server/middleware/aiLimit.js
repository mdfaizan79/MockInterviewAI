import AiUsage from '../models/AiUsage.js'
import { kolkataDateString } from '../utils/kolkata.js'

const dailyLimit = () => Math.max(1, Number(process.env.AI_DAILY_LIMIT) || 50)

/**
 * Shared daily AI quota. Count one call per authenticated user per Kolkata day.
 * Blocked attempts are rolled back so a 429 does not consume quota.
 */
export const aiDailyLimit = async (req, res, next) => {
  if (!req.user?._id) {
    return res.status(401).json({ success: false, message: 'Please log in to continue.' })
  }

  const day = kolkataDateString()
  const limit = dailyLimit()

  try {
    const usage = await AiUsage.findOneAndUpdate(
      { user: req.user._id, day },
      { $inc: { count: 1 }, $setOnInsert: { limit } },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
    ).lean()

    if (usage.count > limit) {
      await AiUsage.updateOne(
        { _id: usage._id, count: { $gt: limit } },
        { $inc: { count: -1 } },
      ).catch(() => {})
      res.setHeader('X-AI-Daily-Limit', limit)
      res.setHeader('X-AI-Daily-Remaining', 0)
      return res.status(429).json({
        success: false,
        code: 'AI_DAILY_LIMIT',
        message: `You have reached today's AI limit (${limit} requests). Please try again tomorrow.`,
      })
    }

    res.setHeader('X-AI-Daily-Limit', limit)
    res.setHeader('X-AI-Daily-Remaining', Math.max(0, limit - usage.count))
    return next()
  } catch (error) {
    // A duplicate-key race can happen on the first two parallel requests of a
    // day. Retry the increment once before treating it as a server error.
    if (error?.code === 11000) {
      try {
        const usage = await AiUsage.findOneAndUpdate(
          { user: req.user._id, day },
          { $inc: { count: 1 } },
          { returnDocument: 'after' },
        ).lean()
        if (usage && usage.count <= limit) return next()
        return res.status(429).json({
          success: false,
          code: 'AI_DAILY_LIMIT',
          message: `You have reached today's AI limit (${limit} requests). Please try again tomorrow.`,
        })
      } catch (retryError) {
        return next(retryError)
      }
    }
    return next(error)
  }
}
