/**
 * Rate limiter shared across instances via MongoDB. Falls back to a small
 * in-memory map only when MongoDB is not connected (unit tests / local dev
 * without a database) or if the database errors — limiter failures fail open
 * so a transient DB blip does not lock every user out.
 */
import mongoose from 'mongoose'
import RateLimit from '../models/RateLimit.js'
import logger from '../utils/logger.js'

const buckets = new Map()
const MAX_BUCKETS = 10_000
let limiterSeq = 0

const sweepMemory = (now) => {
  if (buckets.size < MAX_BUCKETS) return
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key)
  }
}

const consumeMemory = (key, windowMs, max, now = Date.now()) => {
  sweepMemory(now)
  let bucket = buckets.get(key)
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs }
    buckets.set(key, bucket)
  }
  bucket.count += 1
  return { count: bucket.count, resetAt: bucket.resetAt, max }
}

const consumeMongo = async (key, windowMs, max) => {
  const now = Date.now()
  const nowDate = new Date(now)
  const nextReset = new Date(now + windowMs)

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      // Active window: increment atomically.
      const active = await RateLimit.findOneAndUpdate(
        { key, resetAt: { $gt: nowDate } },
        { $inc: { count: 1 } },
        { returnDocument: 'after' },
      ).lean()
      if (active) return { count: active.count, resetAt: active.resetAt.getTime(), max }

      // No active window: create/reset. If another request wins the race,
      // MongoDB throws a duplicate-key error and we retry.
      const fresh = await RateLimit.findOneAndUpdate(
        { key, resetAt: { $lte: nowDate } },
        { $set: { count: 1, resetAt: nextReset } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
      ).lean()
      if (fresh) return { count: 1, resetAt: nextReset.getTime(), max }
    } catch (error) {
      if (error?.code === 11000) continue
      throw error
    }
  }

  // Extremely contended key: count in memory for this instance rather than
  // failing the request.
  return consumeMemory(key, windowMs, max, now)
}

/** Test helper: clear in-memory buckets. */
export const resetRateLimitMemory = () => buckets.clear()

export const rateLimit = ({
  windowMs,
  max,
  message = 'Too many requests. Please try again later.',
  keyGenerator = null,
}) => {
  // Scope each limiter so different windows/quotas cannot share or overwrite
  // one another's buckets for the same IP.
  const scope = `limiter:${(limiterSeq += 1)}`
  return async (req, res, next) => {
    const baseKey = keyGenerator
      ? String(keyGenerator(req))
      : (req.ip || req.socket?.remoteAddress || 'unknown')
    const key = `${scope}:${baseKey}`

    let result
    if (mongoose.connection.readyState === 1) {
      try {
        result = await consumeMongo(key, windowMs, max)
      } catch (error) {
        logger.warn({ err: { message: error?.message, code: error?.code } }, 'rate-limit store error; failing open')
        return next()
      }
    } else {
      result = consumeMemory(key, windowMs, max)
    }

    const remaining = Math.max(0, max - result.count)
    res.setHeader('X-RateLimit-Limit', max)
    res.setHeader('X-RateLimit-Remaining', remaining)

    if (result.count > max) {
      const retryAfter = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000))
      res.setHeader('Retry-After', retryAfter)
      return res.status(429).json({ success: false, message, retryAfter })
    }

    return next()
  }
}
