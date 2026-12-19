import mongoose from 'mongoose'

/**
 * Atomic fixed-window counters shared by all API instances. Documents expire
 * automatically through the TTL index on resetAt.
 */
const rateLimitSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  resetAt: { type: Date, required: true, index: { expires: 0 } },
})

export default mongoose.model('RateLimit', rateLimitSchema)
