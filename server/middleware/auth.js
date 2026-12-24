import jwt from 'jsonwebtoken'
import User from '../models/User.js'

const cookieName = () => process.env.AUTH_COOKIE_NAME || 'mockai_token'
const jwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET is not configured')
  return 'mockai-dev-secret-change-me'
}
const cookieMaxAge = () => Math.max(1, Number(process.env.AUTH_COOKIE_DAYS) || 7) * 24 * 60 * 60 * 1000

const cookieOptions = () => {
  const sameSite = String(process.env.COOKIE_SAMESITE || 'lax').trim().toLowerCase()
  const secure = process.env.NODE_ENV === 'production' || String(process.env.COOKIE_SECURE).toLowerCase() === 'true'
  const domain = String(process.env.COOKIE_DOMAIN || '').trim()
  return {
    httpOnly: true,
    secure,
    sameSite: ['lax', 'strict', 'none'].includes(sameSite) ? sameSite : 'lax',
    path: '/',
    ...(domain ? { domain } : {}),
  }
}

export const signToken = (user) =>
  jwt.sign({
    sub: String(user._id),
    tv: Number(user.tokenVersion) || 0,
  }, jwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })

export const setAuthCookie = (res, token) => {
  res.cookie(cookieName(), token, {
    ...cookieOptions(),
    maxAge: cookieMaxAge(),
  })
}

export const clearAuthCookie = (res) => {
  res.clearCookie(cookieName(), cookieOptions())
}

/**
 * Populate req.user when a valid JWT cookie is present, but never reject the
 * request. This keeps guest interviews working while letting authenticated
 * requests be linked to an account.
 */
export const attachUser = async (req, res, next) => {
  req.user = null
  const token = req.cookies?.[cookieName()]
  if (!token) return next()

  try {
    const payload = jwt.verify(token, jwtSecret())
    const user = await User.findById(payload.sub).lean()
    const tokenVersion = Number(payload.tv) || 0
    const userVersion = Number(user?.tokenVersion) || 0
    if (user && tokenVersion === userVersion) req.user = user
    else clearAuthCookie(res)
  } catch {
    clearAuthCookie(res)
  }
  next()
}

export const requireAuth = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Please log in to continue.' })
  }
  next()
}

/**
 * Only the authenticated owner can access a session. Guest sessions are no longer allowed.
 */
export const ownsSession = (session, user) => {
  if (!session || !user) return false
  return Boolean(session.user && String(session.user) === String(user._id))
}
