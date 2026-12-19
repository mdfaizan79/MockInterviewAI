import mongoose from 'mongoose'

/**
 * Dashboard response cache shared across API instances. TTL index cleans up
 * expired rows; reads also compare expiresAt so stale entries are never served.
 */
const dashboardCacheSchema = new mongoose.Schema({
  user: { type: String, required: true, unique: true },
  data: { type: mongoose.Schema.Types.Mixed },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
})

export default mongoose.model('DashboardCache', dashboardCacheSchema)
