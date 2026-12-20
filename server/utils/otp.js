import crypto from 'crypto'
import nodemailer from 'nodemailer'
import { httpError } from './httpError.js'
import logger from './logger.js'

const isProduction = () => process.env.NODE_ENV === 'production'

export const OTP_TTL_MS = Math.max(1, Number(process.env.OTP_TTL_MINUTES) || 5) * 60 * 1000
// Accept a code slightly past its advertised lifetime, and let MongoDB keep the
// document around a little longer than that so the TTL monitor cannot remove it
// just as someone is typing the last digit.
export const OTP_GRACE_MS = Math.max(0, Number(process.env.OTP_GRACE_SECONDS) || 60) * 1000
export const OTP_MAX_ATTEMPTS = Math.max(1, Number(process.env.OTP_MAX_ATTEMPTS) || 5)
export const OTP_RESEND_SECONDS = Math.max(5, Number(process.env.OTP_RESEND_SECONDS) || 30)
export const OTP_LENGTH = 6

const otpSecret = () => {
  if (process.env.OTP_SECRET) return process.env.OTP_SECRET
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET
  if (isProduction()) throw new Error('OTP_SECRET/JWT_SECRET is not configured')
  return 'mockai-dev-otp-secret'
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Turn either an email address or a mobile number into a canonical value. */
export const normalizeIdentifier = (raw) => {
  const input = String(raw ?? '').trim()
  if (!input) throw httpError('Enter your email or mobile number')

  if (input.includes('@')) {
    const email = input.toLowerCase()
    if (!EMAIL_RE.test(email)) throw httpError('Enter a valid email address')
    return { channel: 'email', value: email }
  }

  let digits = input.replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.length < 8 || digits.length > 15) {
    throw httpError('Enter a valid mobile number with country code (8–15 digits)')
  }
  return { channel: 'sms', value: `+${digits}` }
}

export const maskIdentifier = (identifier) => {
  if (identifier.includes('@')) {
    const [local, domain] = identifier.split('@')
    return `${local.slice(0, 1)}***@${domain}`
  }
  const digits = identifier.replace(/\D/g, '')
  return `+${digits.slice(0, 2)}••••${digits.slice(-4)}`
}

export const generateOtp = () =>
  String(crypto.randomInt(100_000, 1_000_000))

/** OTPs are never stored in plain text — only a salted HMAC digest. */
export const hashOtp = (otp, salt) =>
  crypto.createHmac('sha256', otpSecret()).update(`${salt}:${otp}`).digest('hex')

export const verifyOtpHash = (otp, salt, storedHash) => {
  const expected = Buffer.from(String(storedHash), 'hex')
  const actual = Buffer.from(hashOtp(otp, salt), 'hex')
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual)
}

// ── Email (Nodemailer) ──────────────────────────────────────

let transporter

const getTransporter = () => {
  if (transporter) return transporter
  if (!process.env.SMTP_HOST) return null

  const port = Number(process.env.SMTP_PORT) || 587
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: String(process.env.SMTP_SECURE).toLowerCase() === 'true' || port === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
    // Fail with a clear server error instead of hanging a login request when
    // the SMTP host is unreachable or slow.
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  })
  return transporter
}

const mailFrom = () => process.env.MAIL_FROM || 'MockAI <no-reply@mockai.local>'

const emailHtml = (otp) => `
  <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:28px;background:#f8fafc">
    <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);border-radius:18px;padding:28px;color:#fff">
      <div style="font-size:20px;font-weight:800;letter-spacing:-.4px">🧠 MockAI</div>
      <h1 style="margin:18px 0 6px;font-size:24px">Your sign-in code</h1>
      <p style="margin:0;opacity:.85;font-size:14px">Use this 6-digit code to continue. It expires in ${Math.round(OTP_TTL_MS / 60000)} minutes.</p>
    </div>
    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:28px;margin-top:16px;text-align:center">
      <div style="font-size:38px;font-weight:800;letter-spacing:10px;color:#1e293b;padding-left:10px">${otp}</div>
      <p style="color:#64748b;font-size:13px;margin:16px 0 0">If you didn't request this code, you can safely ignore this email.</p>
    </div>
  </div>
`

export const sendEmailOtp = async (to, otp) => {
  const transport = getTransporter()
  if (!transport) {
    if (isProduction()) {
      throw httpError('Email delivery is not configured. Set the SMTP_* variables on the server.', 503)
    }
    return { dev: true, sentVia: 'console' }
  }

  try {
    const info = await transport.sendMail({
      from: mailFrom(),
      to,
      subject: `${otp} is your MockAI sign-in code`,
      text: `Your MockAI verification code is ${otp}. It expires in ${Math.round(OTP_TTL_MS / 60000)} minutes.`,
      html: emailHtml(otp),
    })

    const accepted = Array.isArray(info?.accepted) ? info.accepted : []
    const rejected = Array.isArray(info?.rejected) ? info.rejected : []
    if (!accepted.length || rejected.length) {
      logger.error(
        { to: maskIdentifier(to), accepted: accepted.length, rejected: rejected.length },
        'OTP email was rejected by the SMTP server',
      )
      throw httpError('The email server rejected that recipient address. Check the address and try again.', 502)
    }

    logger.info(
      { to: maskIdentifier(to), messageId: info.messageId },
      'OTP email accepted by SMTP server',
    )
    return { dev: false, sentVia: 'email' }
  } catch (error) {
    if (error.status) throw error
    logger.error(
      {
        to: maskIdentifier(to),
        code: error?.code,
        responseCode: error?.responseCode,
        command: error?.command,
        reason: String(error?.message || '').slice(0, 240),
      },
      'OTP email delivery failed',
    )
    const message = ['EAUTH', 'ENOAUTH'].includes(error?.code)
      ? 'Email delivery is not configured correctly on the server.'
      : 'Could not send the verification email. Please try again.'
    throw httpError(message, 502)
  }
}

// ── SMS (MSG91 or Twilio) ───────────────────────────────────

const sendMsg91Otp = async (to, otp) => {
  const authKey = process.env.MSG91_AUTH_KEY
  const templateId = process.env.MSG91_TEMPLATE_ID
  if (!authKey || !templateId) {
    throw httpError('MSG91 is not configured. Set MSG91_AUTH_KEY and MSG91_TEMPLATE_ID.', 503)
  }

  const response = await fetch('https://control.msg91.com/api/v5/otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', authkey: authKey },
    body: JSON.stringify({
      template_id: templateId,
      mobile: to.replace(/^\+/, ''),
      otp,
    }),
  })

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw httpError(`MSG91 could not send the code${detail ? `: ${detail.slice(0, 120)}` : ''}`, 502)
  }
  return { dev: false, sentVia: 'msg91' }
}

const sendTwilioOtp = async (to, otp) => {
  const sid = process.env.TWILIO_ACCOUNT_SID
  const token = process.env.TWILIO_AUTH_TOKEN
  const from = process.env.TWILIO_FROM
  if (!sid || !token || !from) {
    throw httpError('Twilio is not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM.', 503)
  }

  const response = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
    {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        To: to,
        From: from,
        Body: `Your MockAI verification code is ${otp}. It expires in ${Math.round(OTP_TTL_MS / 60000)} minutes.`,
      }),
    },
  )

  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw httpError(`Twilio could not send the code${detail ? `: ${detail.slice(0, 120)}` : ''}`, 502)
  }
  return { dev: false, sentVia: 'twilio' }
}

export const sendSmsOtp = async (to, otp) => {
  const configured = String(process.env.SMS_PROVIDER || '').toLowerCase()
  const provider = configured
    || (process.env.MSG91_AUTH_KEY ? 'msg91' : process.env.TWILIO_ACCOUNT_SID ? 'twilio' : 'console')

  if (provider === 'console') {
    if (isProduction()) {
      throw httpError('SMS delivery is not configured. Set SMS_PROVIDER and the matching provider variables.', 503)
    }
    return { dev: true, sentVia: 'console' }
  }
  if (provider === 'msg91') return sendMsg91Otp(to, otp)
  if (provider === 'twilio') return sendTwilioOtp(to, otp)

  throw httpError(`Unsupported SMS_PROVIDER "${provider}". Use msg91, twilio or console.`, 503)
}

/**
 * Deliver an OTP. When no email/SMS provider is configured in development the
 * code is printed to the server console so the flow can be tested locally.
 * Only that console fallback is reported as `dev: true` to the client.
 */
export const deliverOtp = async ({ channel, identifier, otp }) => {
  const delivery = channel === 'email'
    ? await sendEmailOtp(identifier, otp)
    : await sendSmsOtp(identifier, otp)

  if (delivery?.dev && !isProduction()) {
    const minutes = Math.round(OTP_TTL_MS / 60000)
    logger.info(
      { channel, identifier: maskIdentifier(identifier), devCode: otp, expiresInMinutes: minutes },
      'Development OTP printed to console (no delivery provider configured)',
    )
  }

  return { ...delivery, dev: Boolean(delivery?.dev) }
}

/** Startup sanity check for delivery configuration (production only). */
export const assertDeliveryReady = () => {
  if (!isProduction()) return
  const smtpReady = Boolean(process.env.SMTP_HOST)
  const smsProvider = String(process.env.SMS_PROVIDER || '').trim().toLowerCase()
  const smsReady = smsProvider === 'msg91'
    ? Boolean(process.env.MSG91_AUTH_KEY && process.env.MSG91_TEMPLATE_ID)
    : smsProvider === 'twilio'
      ? Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM)
      : false
  if (!smtpReady && !smsReady) {
    logger.fatal('No OTP delivery provider configured. Set SMTP_HOST or SMS_PROVIDER=msg91/twilio.')
    process.exit(1)
  }
  if (smtpReady && !process.env.MAIL_FROM) {
    logger.fatal('SMTP_HOST is set but MAIL_FROM is missing.')
    process.exit(1)
  }
}
