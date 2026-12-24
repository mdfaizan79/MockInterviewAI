// Load .env and validate configuration before anything else uses it.
import { assertValidEnv, EnvValidationError } from './config/env.js'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import compression from 'compression'
import mongoose from 'mongoose'
import crypto from 'crypto'
import pinoHttp from 'pino-http'
import logger from './utils/logger.js'
import { attachUser } from './middleware/auth.js'
import { createCsrfProtection } from './middleware/csrf.js'

let env
try {
  env = assertValidEnv(process.env)
} catch (error) {
  if (error instanceof EnvValidationError) {
    // Messages list variable names and rules only, never secret values.
    logger.fatal({ problems: error.problems }, 'Invalid server environment configuration')
    process.exit(1)
  }
  throw error
}

const { production } = env

// Optional Sentry (only initialized when SENTRY_DSN is provided). PII is stripped.
let sentry = null
if (process.env.SENTRY_DSN) {
  try {
    sentry = await import('@sentry/node')
    sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: env.nodeEnv,
      sendDefaultPii: false,
      tracesSampleRate: 0,
      beforeSend(event) {
        if (event.request) {
          delete event.request.data
          delete event.request.cookies
          delete event.request.query_string
          if (event.request.headers) {
            for (const key of Object.keys(event.request.headers)) {
              if (['authorization', 'cookie', 'x-api-key'].includes(key.toLowerCase())) {
                delete event.request.headers[key]
              }
            }
          }
        }
        if (event.user) {
          delete event.user.email
          delete event.user.ip_address
          delete event.user.username
        }
        return event
      },
    })
  } catch (error) {
    logger.warn({ err: { message: error?.message } }, 'Sentry could not be initialized')
    sentry = null
  }
}

import resumeRoutes from './routes/resume.js'
import testRoutes from './routes/test.js'
import resultsRoutes from './routes/results.js'
import authRoutes from './routes/auth.js'
import profileRoutes from './routes/profile.js'
import historyRoutes from './routes/history.js'
import atsRoutes from './routes/ats.js'
import practiceRoutes from './routes/practice.js'
import jdRoutes from './routes/jd.js'
import projectDeepDiveRoutes from './routes/projectDeepDive.js'
import hrRoutes from './routes/hr.js'
import voiceRoutes from './routes/voice.js'
import followUpInterviewRoutes from './routes/followUpInterview.js'
import dashboardRoutes from './routes/dashboard.js'
import { assertDeliveryReady } from './utils/otp.js'
import { startEvaluationWorker, stopEvaluationWorker } from './controllers/testController.js'

assertDeliveryReady()

const app = express()
const PORT = env.port

app.disable('x-powered-by')
app.set('trust proxy', 1)

// ── Security headers ────────────────────────────────────────
const cspConnect = ["'self'", ...env.clientOrigins]
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      'default-src': ["'self'"],
      'base-uri': ["'self'"],
      'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
      'form-action': ["'self'"],
      'frame-ancestors': ["'none'"],
      'img-src': ["'self'", 'data:', 'blob:', 'https:'],
      'object-src': ["'none'"],
      'script-src': ["'self'"],
      'script-src-attr': ["'none'"],
      'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      'connect-src': cspConnect,
      'worker-src': ["'self'", 'blob:'],
      'media-src': ["'self'", 'blob:'],
      ...(production ? { 'upgrade-insecure-requests': [] } : {}),
    },
  },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  frameguard: { action: 'deny' },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}))

// ── Request logging with request IDs ────────────────────────
app.use(pinoHttp({
  logger,
  genReqId(req, res) {
    const incoming = req.headers['x-request-id']
    const id = typeof incoming === 'string' && /^[A-Za-z0-9._-]{8,64}$/.test(incoming)
      ? incoming
      : crypto.randomUUID()
    res.setHeader('X-Request-Id', id)
    return id
  },
  autoLogging: {
    ignore: req => req.url === '/api/health' || req.url === '/api/ready',
  },
  customLogLevel(req, res, err) {
    if (err || res.statusCode >= 500) return 'error'
    if (res.statusCode >= 400) return 'warn'
    return 'info'
  },
  serializers: {
    req(req) {
      return {
        id: req.id,
        method: req.method,
        path: String(req.url || '').split('?')[0],
        remoteAddress: req.remoteAddress,
      }
    },
    res(res) {
      return { statusCode: res.statusCode }
    },
  },
}))

// ── CORS: strict allowlist from CLIENT_ORIGIN ──────────────
const allowedOrigins = new Set(env.clientOrigins)
const isLocalOrigin = origin => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
const isAllowedOrigin = (origin) => {
  if (!origin) return true // same-origin, curl, server-to-server
  if (allowedOrigins.has(origin)) return true
  return !production && isLocalOrigin(origin)
}

app.use(cors({
  origin(origin, callback) {
    callback(null, isAllowedOrigin(origin))
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 600,
}))

// Reject cross-site state-changing requests before parsing bodies or hitting routes.
app.use(createCsrfProtection({ allowedOrigins: env.clientOrigins, production }))

app.use(compression())
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: false, limit: '100kb' }))
app.use(cookieParser())

// Attach req.user when a valid JWT cookie exists. Guest requests continue.
app.use('/api', attachUser)

// ── Health checks ───────────────────────────────────────────
const dbState = () => (mongoose.connection.readyState === 1 ? 'connected' : 'disconnected')
app.get('/api/health', (_, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.json({ status: 'ok', database: dbState() })
})

app.get('/api/ready', async (_, res) => {
  res.setHeader('Cache-Control', 'no-store')
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({ status: 'not_ready', database: 'disconnected' })
  }
  try {
    await mongoose.connection.db.admin().ping()
    return res.json({ status: 'ready', database: 'connected' })
  } catch {
    return res.status(503).json({ status: 'not_ready', database: 'disconnected' })
  }
})

// ── Routes ──────────────────────────────────────────────────
app.use('/api/auth', authRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/history', historyRoutes)
app.use('/api/resume', resumeRoutes)
app.use('/api/ats', atsRoutes)
app.use('/api/practice', practiceRoutes)
app.use('/api/jd', jdRoutes)
app.use('/api/project-deepdive', projectDeepDiveRoutes)
app.use('/api/hr', hrRoutes)
app.use('/api/voice', voiceRoutes)
app.use('/api/followup', followUpInterviewRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/test', testRoutes)
app.use('/api/results', resultsRoutes)

app.get('/', (_, res) => res.json({
  success: true,
  message: 'MockAI API is running. See /api/health for status.',
}))

// Unknown API routes should return JSON instead of Express HTML.
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.path}` })
})

if (sentry) sentry.setupExpressErrorHandler(app)

// Global error handler: never leak stacks; generic 500 message in production.
app.use((err, req, res, _next) => {
  let status = Number(err.status) || 500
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
  if (err.type === 'entity.too.large') {
    status = 413
    message = 'Request body is too large.'
  }
  if (err.name === 'MulterError') {
    status = 400
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File must be under 5MB' : 'Invalid file upload.'
  }

  if (status >= 500) {
    logger.error({ err, reqId: req.id, status }, 'Request failed')
    if (production) message = 'Internal server error'
  } else if (status === 404) {
    logger.warn({ reqId: req.id, status }, 'Not found')
  } else {
    logger.info({ reqId: req.id, status, reason: err.message }, 'Request rejected')
  }

  if (res.headersSent) return res.end()
  res.status(status).json({ success: false, message })
})

// ── MongoDB connection (Atlas-ready: pool, timeouts, retry) ──
const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/mock-interview'
const mongoOptions = {
  maxPoolSize: 20,
  minPoolSize: 2,
  maxIdleTimeMS: 60000,
  serverSelectionTimeoutMS: 10000,
  connectTimeoutMS: 10000,
  socketTimeoutMS: 45000,
  autoIndex: !production,
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

async function connectMongo(attempts = 5) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await mongoose.connect(mongoUri, mongoOptions)
      logger.info('MongoDB connected')
      return
    } catch (error) {
      logger.error(
        { attempt, attempts, err: { name: error?.name, message: error?.message } },
        'MongoDB connection failed',
      )
      if (attempt === attempts) throw error
      await sleep(Math.min(8000, 500 * 2 ** (attempt - 1)))
    }
  }
}

let server = null
let shuttingDown = false

async function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  logger.info({ signal }, 'Shutting down gracefully')
  const forced = setTimeout(() => {
    logger.warn('Graceful shutdown timed out; forcing exit')
    process.exit(1)
  }, 15000)
  forced.unref?.()

  try {
    if (server) {
      await new Promise(resolve => {
        server.close(resolve)
        if (typeof server.closeIdleConnections === 'function') server.closeIdleConnections()
        setTimeout(() => {
          if (typeof server.closeAllConnections === 'function') server.closeAllConnections()
        }, 5000).unref?.()
      })
    }
    await stopEvaluationWorker(8000)
    await mongoose.connection.close(false)
  } catch (error) {
    logger.error({ err: { message: error?.message } }, 'Error during shutdown')
  } finally {
    clearTimeout(forced)
    process.exit(0)
  }
}

process.on('SIGTERM', () => { shutdown('SIGTERM') })
process.on('SIGINT', () => { shutdown('SIGINT') })

try {
  await connectMongo()
} catch {
  logger.fatal('Could not connect to MongoDB. Check MONGO_URI and network access.')
  process.exit(1)
}

server = app.listen(PORT, '0.0.0.0', () => {
  logger.info({ port: PORT, env: env.nodeEnv }, 'Server listening')
})
server.requestTimeout = env.requestTimeoutMs
server.headersTimeout = Math.min(60000, env.requestTimeoutMs)
server.keepAliveTimeout = 65000

startEvaluationWorker()
