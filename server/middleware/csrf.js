const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

const normalizeOrigin = (value) => {
  try {
    const url = new URL(String(value))
    if (!['http:', 'https:'].includes(url.protocol)) return null
    return url.origin
  } catch {
    return null
  }
}

const header = (req, name) => {
  if (typeof req.get === 'function') return req.get(name)
  return req.headers?.[name.toLowerCase()]
}

/**
 * CSRF protection for cookie-authenticated state-changing requests.
 *
 * Browsers attach the auth cookie automatically, so every unsafe method must
 * come from an allowlisted app origin or the same host. Requests without an
 * Origin/Referer (curl, server-to-server) are allowed unless the browser
 * explicitly marks them Sec-Fetch-Site: cross-site.
 */
export const createCsrfProtection = ({
  allowedOrigins = [],
  production = process.env.NODE_ENV === 'production',
} = {}) => {
  const allowlist = new Set()
  for (const origin of allowedOrigins) {
    const normalized = normalizeOrigin(origin)
    if (normalized) allowlist.add(normalized)
  }

  const isLocalOrigin = (origin) =>
    !production && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)

  const reject = (res) => res.status(403).json({
    success: false,
    code: 'CSRF_BLOCKED',
    message: 'Request blocked: origin not allowed.',
  })

  return (req, res, next) => {
    if (SAFE_METHODS.has(String(req.method || '').toUpperCase())) return next()

    const originHeader = header(req, 'origin')
    const refererHeader = header(req, 'referer')
    const fetchSite = String(header(req, 'sec-fetch-site') || '').trim().toLowerCase()

    const requestHost = String(header(req, 'host') || '').trim().toLowerCase()
    const requestProtocol = String(req.protocol || 'http').toLowerCase()
    const requestOrigin = requestHost ? normalizeOrigin(`${requestProtocol}://${requestHost}`) : null

    const isAllowed = (origin) => {
      if (!origin || origin === 'null') return false
      if (allowlist.has(origin) || isLocalOrigin(origin)) return true
      if (requestOrigin && origin === requestOrigin) return true
      if (requestHost) {
        try {
          if (new URL(origin).host.toLowerCase() === requestHost) return true
        } catch {
          return false
        }
      }
      return false
    }

    if (originHeader !== undefined) {
      const origin = normalizeOrigin(originHeader)
      if (!origin || !isAllowed(origin)) return reject(res)
      return next()
    }

    if (refererHeader) {
      const origin = normalizeOrigin(refererHeader)
      if (!origin || !isAllowed(origin)) return reject(res)
      return next()
    }

    // No browser origin metadata: allow non-browser clients, but reject a
    // browser-declared cross-site state-changing request.
    if (fetchSite === 'cross-site') return reject(res)
    return next()
  }
}
