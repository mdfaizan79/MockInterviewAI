/**
 * Small in-memory rate limiter for auth endpoints. It is intentionally
 * dependency-free; for a multi-instance deployment back this with Redis.
 */
const buckets = new Map()
const MAX_BUCKETS = 10_000

const sweep = (now) => {
  if (buckets.size < MAX_BUCKETS) return
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key)
  }
}

export const rateLimit = ({ windowMs, max, message = 'Too many requests. Please try again later.' }) => {
  return (req, res, next) => {
    const now = Date.now()
    sweep(now)

    const key = req.ip || req.socket?.remoteAddress || 'unknown'
    let bucket = buckets.get(key)

    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs }
      buckets.set(key, bucket)
    }

    bucket.count += 1
    const remaining = Math.max(0, max - bucket.count)
    res.setHeader('X-RateLimit-Limit', max)
    res.setHeader('X-RateLimit-Remaining', remaining)

    if (bucket.count > max) {
      const retryAfter = Math.ceil((bucket.resetAt - now) / 1000)
      res.setHeader('Retry-After', retryAfter)
      return res.status(429).json({ success: false, message, retryAfter })
    }

    next()
  }
}
