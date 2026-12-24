import dotenv from 'dotenv'

// Load .env before any other module reads process.env. This module must be
// the first import in server.js so route modules that read env at import
// time see the loaded values.
dotenv.config()

const DEFAULTS = {
  NODE_ENV: 'development',
  PORT: '5001',
  TZ: 'UTC',
  LOG_LEVEL: 'info',
  JWT_SECRET: 'mockai-dev-secret-change-me',
  OTP_SECRET: '',
  COOKIE_SAMESITE: 'lax',
  COOKIE_DOMAIN: '',
  SMS_PROVIDER: '',
  MAIL_FROM: 'MockAI <no-reply@mockai.local>',
  REQUEST_TIMEOUT_MS: '120000',
  EVAL_POLL_INTERVAL_MS: '10000',
  EVAL_STALE_AFTER_MS: '120000',
  EVAL_MAX_ATTEMPTS: '3',
  GEMINI_TIMEOUT_MS: '110000',
  MONGO_URI: 'mongodb://127.0.0.1:27017/mock-interview',
}

const WEAK_SECRETS = new Set([
  'mockai-dev-secret-change-me',
  'mockai-dev-otp-secret',
  'replace_with_a_long_random_string',
  'secret',
  'changeme',
  'development',
])

const isTrue = (value) => String(value ?? '').trim().toLowerCase() === 'true'
const isPlaceholder = (value) =>
  /replace|your_real|your_|changeme|example/i.test(String(value ?? '').trim())

export class EnvValidationError extends Error {
  constructor(problems) {
    super(
      'Invalid server environment configuration:\n' +
      problems.map(problem => `  - ${problem}`).join('\n') +
      '\nFix these values in your host environment (or server/.env) and restart.',
    )
    this.name = 'EnvValidationError'
    this.problems = problems
  }
}

/**
 * Validate environment variables. Never include secret *values* in messages.
 * In production the checks are strict; outside production we only validate
 * types so local dev and unit tests keep working with minimal env.
 */
export function validateEnv(env = process.env) {
  const problems = []
  const production = String(env.NODE_ENV || DEFAULTS.NODE_ENV) === 'production'
  const nodeEnv = String(env.NODE_ENV || DEFAULTS.NODE_ENV)

  if (!['production', 'development', 'test'].includes(nodeEnv)) {
    problems.push('NODE_ENV must be one of production, development, test.')
  }

  const port = Number(env.PORT ?? DEFAULTS.PORT)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    problems.push('PORT must be an integer between 1 and 65535.')
  }

  const sameSite = String(env.COOKIE_SAMESITE ?? DEFAULTS.COOKIE_SAMESITE).trim().toLowerCase()
  if (!['lax', 'strict', 'none'].includes(sameSite)) {
    problems.push('COOKIE_SAMESITE must be one of lax, strict, none.')
  }

  const numericVars = [
    ['REQUEST_TIMEOUT_MS', 5000, 300000],
    ['EVAL_POLL_INTERVAL_MS', 1000, 300000],
    ['EVAL_STALE_AFTER_MS', 10000, 3600000],
    ['EVAL_MAX_ATTEMPTS', 1, 20],
    ['GEMINI_TIMEOUT_MS', 5000, 300000],
    ['AI_DAILY_LIMIT', 1, 100000],
    ['AI_RATE_LIMIT_MAX', 1, 100000],
    ['AI_RATE_WINDOW_MS', 1000, 86400000],
  ]
  for (const [name, min, max] of numericVars) {
    const raw = env[name]
    if (raw === undefined || raw === '') continue
    const value = Number(raw)
    if (!Number.isFinite(value) || value < min || value > max) {
      problems.push(`${name} must be a number between ${min} and ${max}.`)
    }
  }

  const mongoUri = String(env.MONGO_URI || '').trim()
  if (mongoUri && !/^mongodb(\+srv)?:\/\//.test(mongoUri)) {
    problems.push('MONGO_URI must start with mongodb:// or mongodb+srv://.')
  }

  const clientOrigins = String(env.CLIENT_ORIGIN || '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)
  for (const origin of clientOrigins) {
    try {
      const parsed = new URL(origin)
      if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol')
      if (parsed.origin !== origin.replace(/\/$/, '')) throw new Error('format')
    } catch {
      problems.push('CLIENT_ORIGIN must be a comma-separated list of origins like https://app.example.com (no wildcards or paths).')
      break
    }
  }

  if (production) {
    const jwtSecret = String(env.JWT_SECRET || '').trim()
    if (!jwtSecret) {
      problems.push('JWT_SECRET is required in production.')
    } else if (jwtSecret.length < 32 || WEAK_SECRETS.has(jwtSecret) || isPlaceholder(jwtSecret)) {
      problems.push('JWT_SECRET must be at least 32 characters and not a default/placeholder value (generate with: openssl rand -hex 32).')
    }

    const otpSecret = String(env.OTP_SECRET || '').trim()
    if (otpSecret && (otpSecret.length < 32 || WEAK_SECRETS.has(otpSecret) || isPlaceholder(otpSecret))) {
      problems.push('OTP_SECRET must be at least 32 characters and not a default/placeholder value.')
    }

    if (!isTrue(env.COOKIE_SECURE)) {
      problems.push('COOKIE_SECURE must be true in production.')
    }

    if (!clientOrigins.length) {
      problems.push('CLIENT_ORIGIN is required in production (comma-separated frontend origins).')
    }

    if (!mongoUri) {
      problems.push('MONGO_URI is required in production (use your MongoDB Atlas connection string).')
    }

    const geminiKey = String(env.GEMINI_API_KEY || '').trim()
    if (!geminiKey || isPlaceholder(geminiKey)) {
      problems.push('GEMINI_API_KEY is required in production.')
    }

    const smsProvider = String(env.SMS_PROVIDER || '').trim().toLowerCase()
    const smtpHost = String(env.SMTP_HOST || '').trim()
    if (smsProvider && !['console', 'msg91', 'twilio'].includes(smsProvider)) {
      problems.push('SMS_PROVIDER must be one of msg91, twilio (console is development-only).')
    }
    if (smsProvider === 'msg91') {
      if (!env.MSG91_AUTH_KEY || !env.MSG91_TEMPLATE_ID) {
        problems.push('SMS_PROVIDER=msg91 requires MSG91_AUTH_KEY and MSG91_TEMPLATE_ID.')
      }
    } else if (smsProvider === 'twilio') {
      if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !env.TWILIO_FROM) {
        problems.push('SMS_PROVIDER=twilio requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM.')
      }
    } else if (!smtpHost) {
      // console/unset SMS provider: OTP sign-in must still be deliverable.
      problems.push('SMS_PROVIDER is not configured for production; set SMTP_HOST (email OTP) or configure msg91/twilio.')
    }

    if (smtpHost) {
      const smtpPort = Number(env.SMTP_PORT || 587)
      if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
        problems.push('SMTP_PORT must be a valid port number.')
      }
      if ((env.SMTP_USER && !env.SMTP_PASS) || (!env.SMTP_USER && env.SMTP_PASS)) {
        problems.push('SMTP_USER and SMTP_PASS must be set together.')
      }
      const mailFrom = String(env.MAIL_FROM || '').trim()
      if (!mailFrom || /@mockai\.local|localhost/i.test(mailFrom)) {
        problems.push('MAIL_FROM must be set to an address on your verified sending domain in production.')
      }
    }

    if (sameSite === 'none' && !isTrue(env.COOKIE_SECURE)) {
      problems.push('COOKIE_SAMESITE=none requires COOKIE_SECURE=true.')
    }
  }

  return {
    ok: problems.length === 0,
    problems,
    value: {
      nodeEnv,
      production,
      port,
      timezone: env.TZ || DEFAULTS.TZ,
      logLevel: env.LOG_LEVEL || DEFAULTS.LOG_LEVEL,
      clientOrigins,
      sameSite,
      cookieSecure: isTrue(env.COOKIE_SECURE) || production,
      cookieDomain: String(env.COOKIE_DOMAIN || '').trim() || undefined,
      requestTimeoutMs: Number(env.REQUEST_TIMEOUT_MS || DEFAULTS.REQUEST_TIMEOUT_MS),
      evalPollIntervalMs: Number(env.EVAL_POLL_INTERVAL_MS || DEFAULTS.EVAL_POLL_INTERVAL_MS),
      evalStaleAfterMs: Number(env.EVAL_STALE_AFTER_MS || DEFAULTS.EVAL_STALE_AFTER_MS),
      evalMaxAttempts: Number(env.EVAL_MAX_ATTEMPTS || DEFAULTS.EVAL_MAX_ATTEMPTS),
      geminiTimeoutMs: Number(env.GEMINI_TIMEOUT_MS || DEFAULTS.GEMINI_TIMEOUT_MS),
    },
  }
}

/** Validate and throw a single clear error listing every problem (no values). */
export function assertValidEnv(env = process.env) {
  const result = validateEnv(env)
  if (!result.ok) throw new EnvValidationError(result.problems)
  return result.value
}

export const envDefaults = DEFAULTS
