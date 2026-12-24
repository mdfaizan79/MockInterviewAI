import crypto from 'crypto'
import Otp from '../models/Otp.js'
import User from '../models/User.js'
import { httpError } from '../utils/httpError.js'
import { publicUser } from '../utils/user.js'
import logger from '../utils/logger.js'
import {
  OTP_GRACE_MS,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_SECONDS,
  OTP_TTL_MS,
  deliverOtp,
  generateOtp,
  hashOtp,
  maskIdentifier,
  normalizeIdentifier,
  verifyOtpHash,
} from '../utils/otp.js'
import { clearAuthCookie, setAuthCookie, signToken } from '../middleware/auth.js'

const AVATARS = ['🧑‍💻', '👩‍💻', '🦊', '🚀', '🐼', '🦉', '🐙', '⚡', '🎯', '🌟']

const sanitizeName = (value) => {
  const name = String(value ?? '').replace(/[\u0000-\u001f]/g, '').trim()
  return name ? name.slice(0, 80) : ''
}

const sanitizeSkills = (value) => {
  const list = Array.isArray(value) ? value : []
  return [...new Set(
    list
      .map(skill => String(skill ?? '').trim().slice(0, 40))
      .filter(Boolean),
  )].slice(0, 30)
}

const fallbackName = (channel, identifier) => {
  if (channel === 'email') {
    const local = identifier.split('@')[0].replace(/[._-]+/g, ' ').trim()
    return local ? local.replace(/\b\w/g, c => c.toUpperCase()).slice(0, 80) : 'Candidate'
  }
  return `Candidate ${identifier.slice(-4)}`
}

const avatarFor = (identifier) =>
  AVATARS[Math.abs([...identifier].reduce((sum, char) => sum + char.charCodeAt(0), 0)) % AVATARS.length]

// @desc  Request a 6-digit OTP by email or mobile
// @route POST /api/auth/request-otp
export const requestOtp = async (req, res, next) => {
  try {
    const { identifier } = req.body || {}
    const { channel, value } = normalizeIdentifier(identifier)

    const now = new Date()
    const existing = await Otp.findOne({ identifier: value })

    if (existing && now - existing.lastSentAt < OTP_RESEND_SECONDS * 1000) {
      const retryAfter = Math.max(
        1,
        Math.ceil((OTP_RESEND_SECONDS * 1000 - (now - existing.lastSentAt)) / 1000),
      )
      return res.status(429).json({
        success: false,
        message: `Please wait ${retryAfter}s before requesting another code.`,
        retryAfter,
      })
    }

    const otp = generateOtp()
    const salt = crypto.randomBytes(16).toString('hex')
    const expiresAt = new Date(now.getTime() + OTP_TTL_MS + OTP_GRACE_MS)

    // Keep the code that was still usable as the previous code. A resend should
    // not invalidate a code the user already copied from their inbox or console.
    const carryPrevious = Boolean(existing?.otpHash && existing.expiresAt > now)

    await Otp.findOneAndUpdate(
      { identifier: value },
      {
        $set: {
          identifier: value,
          channel,
          otpHash: hashOtp(otp, salt),
          salt,
          attempts: 0,
          expiresAt,
          lastSentAt: now,
          ...(carryPrevious
            ? {
                previousHash: existing.otpHash,
                previousSalt: existing.salt,
                previousExpiresAt: existing.expiresAt,
              }
            : {}),
        },
        ...(carryPrevious
          ? {}
          : { $unset: { previousHash: '', previousSalt: '', previousExpiresAt: '' } }),
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    )

    let delivery
    try {
      delivery = await deliverOtp({ channel, identifier: value, otp })
    } catch (error) {
      // Do not leave a code the user never received.
      await Otp.deleteOne({ identifier: value }).catch(() => {})
      throw error
    }

    res.json({
      success: true,
      channel,
      masked: maskIdentifier(value),
      expiresIn: Math.round(OTP_TTL_MS / 1000),
      resendAfter: OTP_RESEND_SECONDS,
      dev: Boolean(delivery?.dev),
      message: channel === 'email'
        ? 'Verification code sent to your email.'
        : 'Verification code sent to your mobile.',
    })
  } catch (error) {
    next(error)
  }
}

// @desc  Verify the OTP, create the user if needed, and set the JWT cookie
// @route POST /api/auth/verify-otp
export const verifyOtp = async (req, res, next) => {
  try {
    const { identifier, otp, name } = req.body || {}
    const { channel, value } = normalizeIdentifier(identifier)
    const code = String(otp ?? '').trim()

    if (!/^\d{6}$/.test(code)) throw httpError('Enter the 6-digit code from your message.')

    const record = await Otp.findOne({ identifier: value })
    const now = new Date()

    if (!record) {
      if (process.env.NODE_ENV !== 'production') {
        logger.info({ masked: maskIdentifier(value) }, 'No active OTP for identifier')
      }
      throw httpError(
        `No active code found for ${maskIdentifier(value)}. It may have expired or already been used — request a new code.`,
      )
    }

    if (record.expiresAt <= now) {
      await Otp.deleteOne({ _id: record._id })
      throw httpError('This code has expired. Tap "Resend code" for a new one.')
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      await Otp.deleteOne({ _id: record._id })
      throw httpError('Too many incorrect attempts. Request a new code.', 429)
    }

    const matchesCurrent = verifyOtpHash(code, record.salt, record.otpHash)
    const matchesPrevious = Boolean(
      record.previousHash &&
      record.previousSalt &&
      record.previousExpiresAt > now &&
      verifyOtpHash(code, record.previousSalt, record.previousHash),
    )

    if (!matchesCurrent && !matchesPrevious) {
      record.attempts += 1
      await record.save()
      const remaining = Math.max(0, OTP_MAX_ATTEMPTS - record.attempts)
      if (remaining === 0) {
        await Otp.deleteOne({ _id: record._id })
        throw httpError('Too many incorrect attempts. Request a new code.', 429)
      }
      throw httpError(`Incorrect code. ${remaining} attempt${remaining === 1 ? '' : 's'} left.`)
    }

    await Otp.deleteOne({ _id: record._id })

    const query = channel === 'email' ? { email: value } : { mobile: value }
    let user = await User.findOne(query)

    if (!user) {
      try {
        user = await User.create({
          ...query,
          name: sanitizeName(name) || fallbackName(channel, value),
          avatar: avatarFor(value),
        })
      } catch (error) {
        // Two simultaneous verifications can race on the unique index.
        if (error?.code === 11000) user = await User.findOne(query)
        else throw error
      }
    }

    if (!user) throw httpError('Could not create your account. Please try again.', 500)

    const cleanedName = sanitizeName(name)
    if (cleanedName && (!user.name || user.name === 'Candidate')) {
      user.name = cleanedName
    }
    user.lastLoginAt = new Date()
    await user.save()

    setAuthCookie(res, signToken(user))

    res.json({
      success: true,
      user: publicUser(user),
      message: 'Logged in successfully.',
    })
  } catch (error) {
    next(error)
  }
}

// @desc  Return the currently logged-in user (or null)
// @route GET /api/auth/me
export const getMe = (req, res) => {
  res.json({ success: true, user: req.user ? publicUser(req.user) : null })
}

// @desc  Revoke issued tokens and clear the auth cookie
// @route POST /api/auth/logout
export const logout = async (req, res) => {
  if (req.user?._id) {
    try {
      await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } })
    } catch (error) {
      logger.warn({ err: { message: error?.message, name: error?.name } }, 'Could not revoke tokens on logout')
    }
  }
  clearAuthCookie(res)
  res.json({ success: true, message: 'Logged out.' })
}

// @desc  Update profile name, avatar and skills
// @route PATCH /api/auth/profile
export const updateProfile = async (req, res, next) => {
  try {
    const { name, avatar, skills } = req.body || {}
    const updates = {}

    if (name !== undefined) {
      const cleaned = sanitizeName(name)
      if (!cleaned) throw httpError('Name cannot be empty.')
      updates.name = cleaned
    }

    if (avatar !== undefined) {
      const cleaned = String(avatar ?? '').trim().slice(0, 500)
      updates.avatar = cleaned || '🧑‍💻'
    }

    if (skills !== undefined) {
      if (!Array.isArray(skills)) throw httpError('Skills must be a list.')
      updates.skills = sanitizeSkills(skills)
    }

    if (!Object.keys(updates).length) throw httpError('Nothing to update.')

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      returnDocument: 'after',
      runValidators: true,
    })
    if (!user) throw httpError('User not found.', 404)

    res.json({ success: true, user: publicUser(user), message: 'Profile updated.' })
  } catch (error) {
    next(error)
  }
}
