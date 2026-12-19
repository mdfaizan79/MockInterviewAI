import pino from 'pino'

/**
 * Structured JSON logger writing to stdout. Redacts credentials, tokens,
 * cookies and large personal payloads so resumes/answers/codes/OTPs never
 * end up in logs.
 */
const logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
  base: { service: 'mockai-api' },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      'password',
      'otp',
      'token',
      'secret',
      'email',
      'mobile',
      'identifier',
      'resumeText',
      'resume',
      'answers',
      'answer',
      'code',
      'prompt',
      'authorization',
      'authkey',
    ],
    censor: '[redacted]',
  },
})

export default logger
export { logger }
