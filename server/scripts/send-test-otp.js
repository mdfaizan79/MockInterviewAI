// Admin smoke-test for OTP delivery. Sends a real code through the configured
// email/SMS provider and never prints the code itself.
//
// Usage (production/staging host env with real providers):
//   npm run send-test-otp -- --email you@example.com
//   npm run send-test-otp -- --mobile +919876543210
import { assertValidEnv, EnvValidationError } from '../config/env.js'
import {
  assertDeliveryReady,
  generateOtp,
  maskIdentifier,
  normalizeIdentifier,
  sendEmailOtp,
  sendSmsOtp,
} from '../utils/otp.js'
import logger from '../utils/logger.js'

const args = process.argv.slice(2)
const flag = name => {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : ''
}
const raw = flag('--email') || flag('--mobile') || ''

const fail = (message) => {
  logger.error(message)
  process.exit(1)
}

if (process.env.NODE_ENV !== 'production') {
  fail('send-test-otp only runs with NODE_ENV=production and a real SMTP/SMS provider. The dev console OTP is already printed by the server.')
}

try {
  assertValidEnv(process.env)
  assertDeliveryReady()
} catch (error) {
  if (error instanceof EnvValidationError) fail(error.message)
  throw error
}

if (!raw) fail('Pass --email <address> or --mobile <+countrycode number>.')

let target
try {
  target = normalizeIdentifier(raw)
} catch (error) {
  fail(error.message)
}

const otp = generateOtp()
try {
  const result = target.channel === 'email'
    ? await sendEmailOtp(target.value, otp)
    : await sendSmsOtp(target.value, otp)
  logger.info(
    { channel: target.channel, masked: maskIdentifier(target.value), provider: result.sentVia },
    'Test OTP sent successfully',
  )
} catch (error) {
  fail(`Test OTP delivery failed: ${error?.message || 'unknown error'}`)
}
