import mongoose from 'mongoose'

/**
 * Daily AI call counter, keyed by user and Asia/Kolkata calendar day.
 * One row per user per day keeps the shared daily limit atomic and cheap.
 */
const aiUsageSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  day: { type: String, required: true, index: true },
  count: { type: Number, default: 0 },
  limit: { type: Number },
}, { timestamps: true })

aiUsageSchema.index({ user: 1, day: 1 }, { unique: true })

export default mongoose.model('AiUsage', aiUsageSchema)
