// One-time / release-time index builder for production (autoIndex is off in
// production). Safe to run repeatedly: createIndexes is idempotent.
// Usage: npm run db:indexes
import '../config/env.js'
import mongoose from 'mongoose'
import User from '../models/User.js'
import Otp from '../models/Otp.js'
import AiUsage from '../models/AiUsage.js'
import TestSession from '../models/TestSession.js'
import ATSReport from '../models/ATSReport.js'
import FollowUpInterview from '../models/FollowUpInterview.js'
import ProjectDeepDiveReport from '../models/ProjectDeepDiveReport.js'
import PracticeMistake from '../models/PracticeMistake.js'
import RateLimit from '../models/RateLimit.js'
import DashboardCache from '../models/DashboardCache.js'

const models = [
  User,
  Otp,
  AiUsage,
  TestSession,
  ATSReport,
  FollowUpInterview,
  ProjectDeepDiveReport,
  PracticeMistake,
  RateLimit,
  DashboardCache,
]

const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mock-interview'

try {
  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 15000,
    connectTimeoutMS: 15000,
    autoIndex: false,
  })

  for (const Model of models) {
    const indexes = await Model.createIndexes()
    console.log(`${Model.modelName}: ${indexes.length} index(es) ensured`)
  }
  console.log('All indexes ensured.')
} catch (error) {
  console.error(`Index creation failed: ${error?.message || error}`)
  process.exitCode = 1
} finally {
  await mongoose.connection.close(false).catch(() => {})
}
