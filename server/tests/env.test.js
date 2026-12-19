import test from 'node:test'
import assert from 'node:assert/strict'
import { assertValidEnv, validateEnv } from '../config/env.js'

const baseProduction = () => ({
  NODE_ENV: 'production',
  PORT: '5001',
  CLIENT_ORIGIN: 'https://app.example.com',
  MONGO_URI: 'mongodb+srv://user:pass@cluster.example.net/mockai_prod',
  JWT_SECRET: 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0',
  COOKIE_SECURE: 'true',
  GEMINI_API_KEY: 'AIzaSyTestKeyNotPlaceholder1234567890',
  SMTP_HOST: 'smtp.postmarkapp.com',
  MAIL_FROM: 'MockAI <no-reply@auth.example.com>',
  SMS_PROVIDER: 'console',
})

test('a complete production environment passes validation', () => {
  const result = validateEnv(baseProduction())
  assert.equal(result.ok, true, result.problems.join('\n'))
  assert.equal(result.value.cookieSecure, true)
  assert.deepEqual(result.value.clientOrigins, ['https://app.example.com'])
})

test('production rejects weak or missing secrets and insecure cookies', () => {
  const cases = [
    ['JWT_SECRET', { JWT_SECRET: 'short' }],
    ['JWT_SECRET', { JWT_SECRET: 'mockai-dev-secret-change-me' }],
    ['OTP_SECRET', { OTP_SECRET: 'short' }],
    ['COOKIE_SECURE', { COOKIE_SECURE: 'false' }],
    ['CLIENT_ORIGIN', { CLIENT_ORIGIN: '' }],
    ['MONGO_URI', { MONGO_URI: '' }],
    ['GEMINI_API_KEY', { GEMINI_API_KEY: '' }],
    ['SMS_PROVIDER', { SMS_PROVIDER: 'msg91' }],
  ]
  for (const [field, patch] of cases) {
    const result = validateEnv({ ...baseProduction(), ...patch })
    assert.equal(result.ok, false, `${field} should fail validation`)
    assert.ok(
      result.problems.some(problem => problem.includes(field)),
      `expected a problem mentioning ${field}, got: ${result.problems.join(' | ')}`,
    )
  }
})

test('production rejects console SMS without an email provider and placeholder MAIL_FROM', () => {
  const noEmail = validateEnv({ ...baseProduction(), SMTP_HOST: '', MAIL_FROM: '' })
  assert.equal(noEmail.ok, false)
  assert.ok(noEmail.problems.some(problem => problem.includes('SMS_PROVIDER')))

  const localFrom = validateEnv({ ...baseProduction(), MAIL_FROM: 'MockAI <no-reply@mockai.local>' })
  assert.equal(localFrom.ok, false)
  assert.ok(localFrom.problems.some(problem => problem.includes('MAIL_FROM')))
})

test('validation errors never include secret values', () => {
  const secret = 'super-secret-value-that-must-not-appear-xyz'
  const result = validateEnv({ ...baseProduction(), SMS_PROVIDER: 'twilio', TWILIO_AUTH_TOKEN: secret })
  assert.equal(result.ok, false)
  const text = result.problems.join('\n')
  assert.equal(text.includes(secret), false)
  assert.throws(
    () => assertValidEnv({ ...baseProduction(), JWT_SECRET: 'tiny' }),
    error => error.name === 'EnvValidationError' && !error.message.includes('tiny'),
  )
})

test('cookie SameSite=none requires COOKIE_SECURE=true', () => {
  const result = validateEnv({ ...baseProduction(), COOKIE_SAMESITE: 'none', COOKIE_SECURE: 'false' })
  assert.equal(result.ok, false)
  assert.ok(result.problems.some(problem => problem.includes('COOKIE_SECURE')))
})

test('development keeps working with minimal env', () => {
  const result = validateEnv({ NODE_ENV: 'development' })
  assert.equal(result.ok, true)
  assert.equal(result.value.port, 5001)
})
