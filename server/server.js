import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import path from 'path'
import fs from 'fs'
import zlib from 'zlib'
import { fileURLToPath } from 'url'

dotenv.config()

import resumeRoutes  from './routes/resume.js'
import testRoutes    from './routes/test.js'
import resultsRoutes from './routes/results.js'
import authRoutes    from './routes/auth.js'
import profileRoutes from './routes/profile.js'
import historyRoutes from './routes/history.js'
import atsRoutes     from './routes/ats.js'
import practiceRoutes from './routes/practice.js'
import jdRoutes       from './routes/jd.js'
import projectDeepDiveRoutes from './routes/projectDeepDive.js'
import hrRoutes       from './routes/hr.js'
import voiceRoutes    from './routes/voice.js'
import followUpInterviewRoutes from './routes/followUpInterview.js'
import dashboardRoutes from './routes/dashboard.js'
import { attachUser } from './middleware/auth.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname  = path.dirname(__filename)
fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true })

const app  = express()
const PORT = process.env.PORT || 5001

app.disable('x-powered-by')
app.set('trust proxy', 1)

// Allow local development from any port plus any explicitly configured origin.
const configuredOrigins = (process.env.CLIENT_ORIGIN || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean)
const isLocalOrigin = (origin) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || isLocalOrigin(origin) || configuredOrigins.includes(origin)) {
      return callback(null, true)
    }
    return callback(null, false)
  },
  credentials: true,
}))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

// Gzip JSON/text responses for clients that accept it. Uses Node's built-in
// zlib so there is no extra runtime dependency. Responses under 1 KB and
// already-encoded streams are passed through untouched.
function gzipJsonResponses(req, res, next) {
  const accept = String(req.headers['accept-encoding'] || '')
  if (req.method === 'HEAD' || !/\bgzip\b/.test(accept)) return next()
  const originalJson = res.json.bind(res)
  res.json = (body) => {
    if (res.headersSent || res.getHeader('Content-Encoding')) return originalJson(body)
    const type = 'application/json; charset=utf-8'
    let raw
    try {
      raw = JSON.stringify(body)
    } catch {
      return originalJson(body)
    }
    if (raw == null) return originalJson(body)
    const payload = Buffer.from(raw)
    const vary = String(res.getHeader('Vary') || '')
    if (!/\bAccept-Encoding\b/i.test(vary)) {
      res.setHeader('Vary', vary ? `${vary}, Accept-Encoding` : 'Accept-Encoding')
    }
    if (payload.length < 1024) {
      res.setHeader('Content-Type', type)
      res.setHeader('Content-Length', payload.length)
      return res.end(payload)
    }
    const compressed = zlib.gzipSync(payload, { level: 6 })
    res.setHeader('Content-Type', type)
    res.setHeader('Content-Encoding', 'gzip')
    res.setHeader('Content-Length', compressed.length)
    return res.end(compressed)
  }
  return next()
}
app.use(gzipJsonResponses)

// Attach req.user when a valid JWT cookie exists. Guest requests continue.
app.use('/api', attachUser)

// Routes
app.use('/api/auth',    authRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/history', historyRoutes)
app.use('/api/resume',  resumeRoutes)
app.use('/api/ats',     atsRoutes)
app.use('/api/practice', practiceRoutes)
app.use('/api/jd', jdRoutes)
app.use('/api/project-deepdive', projectDeepDiveRoutes)
app.use('/api/hr', hrRoutes)
app.use('/api/voice', voiceRoutes)
app.use('/api/followup', followUpInterviewRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/test',    testRoutes)
app.use('/api/results', resultsRoutes)

app.get('/api/health', (_, res) => res.json({
  status: 'ok',
  database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
}))

app.get('/', (_, res) => res.json({
  success: true,
  message: 'MockAI API is running. See /api/health for status.',
}))

// Unknown API routes should return JSON instead of Express HTML.
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` })
})

// Global error handler
app.use((err, req, res, next) => {
  let status = err.status || 500
  let message = err.message || 'Internal server error'

  if (err.name === 'CastError') {
    status = 400
    message = 'Invalid ID format.'
  }
  if (err.code === 'LIMIT_FILE_SIZE') {
    status = 400
    message = 'File must be under 5MB'
  }
  if (err.type === 'entity.parse.failed') {
    status = 400
    message = 'Invalid JSON request body.'
  }

  if (status >= 500) {
    console.error(err.stack || err)
  } else {
    // Expected validation/auth failures should not fill the log with stacks.
    console.warn(`[${status}] ${req.method} ${req.originalUrl} — ${err.message}`)
  }

  res.status(status).json({ success: false, message })
})

// Connect to MongoDB and start
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mock-interview'

mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 })
  .then(() => {
    console.log('MongoDB connected')
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`))
  })
  .catch(err => {
    console.error('MongoDB connection failed:', err.message)
    console.error('Start MongoDB locally or update MONGO_URI in server/.env.')
    process.exit(1)
  })
