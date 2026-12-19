/**
 * Resolve the API base URL from `VITE_API_BASE_URL`.
 *
 * Accepted values:
 *   ""                              -> "/api" (same-origin; recommended)
 *   "/api"                          -> "/api"
 *   "https://api.example.com"       -> "https://api.example.com/api"
 *   "https://api.example.com/api"   -> "https://api.example.com/api"
 *   "https://api.example.com/api/"  -> "https://api.example.com/api"
 */
export const resolveApiBaseUrl = (raw) => {
  const value = String(raw ?? '').trim().replace(/\/+$/, '')
  if (!value) return '/api'
  if (value === '/api') return '/api'

  if (value.startsWith('/')) {
    return value.endsWith('/api') ? value : `${value}/api`
  }

  try {
    const url = new URL(value)
    if (!['http:', 'https:'].includes(url.protocol)) return '/api'
    const pathname = url.pathname.replace(/\/+$/, '')
    url.pathname = pathname.endsWith('/api') ? pathname : `${pathname}/api`
    url.search = ''
    url.hash = ''
    return url.toString().replace(/\/+$/, '')
  } catch {
    return '/api'
  }
}

/** Origin of the API server, or '' when using the same origin. */
export const resolveApiOrigin = (baseUrl) => {
  const base = resolveApiBaseUrl(baseUrl)
  if (!/^https?:\/\//i.test(base)) return ''
  try {
    return new URL(base).origin
  } catch {
    return ''
  }
}
