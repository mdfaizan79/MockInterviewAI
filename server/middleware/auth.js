import jwt from 'jsonwebtoken'
import User from '../models/User.js'

const cookieName = () => process.env.AUTH_COOKIE_NAME || 'mockai_token'
const jwtSecret = () => process.env.JWT_SECRET || 'mockai-dev-secret-change-me'
const cookieMaxAge = () => Math.max(1, Number(process.env.AUTH_COOKIE_DAYS) || 7) * 24 * 60 * 60 * 1000

export const signToken = (user) =>
  jwt.sign({ sub: String(user._id) }, jwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })

export const setAuthCookie = (res, token) => {
  const secure = process.env.NODE_ENV === 'production' || String(process.env.COOKIE_SECURE).toLowerCase() === 'true'
  res.cookie(cookieName(), token, {
    httpOnly: true,
    secure,
    sameSite: process.env.COOKIE_SAMESITE || 'lax',
    maxAge: cookieMaxAge(),
    path: '/',
  })
}

export const clearAuthCookie = (res) => {
  const secure = process.env.NODE_ENV === 'production' || String(process.env.COOKIE_SECURE).toLowerCase() === 'true'
  res.clearCookie(cookieName(), {
    httpOnly: true,
    secure,
    sameSite: process.env.COOKIE_SAMESITE || 'lax',
    path: '/',
  })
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
    if (user) req.user = user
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
 * Sessions created while logged in belong to that user. Guest sessions keep
 * their unguessable capability URL so the existing no-signup flow still works.
 */
export const ownsSession = (session, user) => {
  if (!session) return false
  if (!session.user) return true
  return Boolean(user && String(session.user) === String(user._id))
}
