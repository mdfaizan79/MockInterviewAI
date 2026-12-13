/* Shared formatting helpers. Keep pure so they are safe in render. */

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export const pad2 = (value) => String(Math.max(0, Math.floor(value))).padStart(2, '0')

/** 125 -> "2:05", 3725 -> "1:02:05" */
export const formatClock = (totalSeconds) => {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return h > 0 ? `${h}:${pad2(m)}:${pad2(s)}` : `${m}:${pad2(s)}`
}

/** Human duration: 95 -> "1m 35s" */
export const formatDuration = (totalSeconds) => {
  const seconds = Math.max(0, Math.round(Number(totalSeconds) || 0))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  if (minutes < 60) return rest ? `${minutes}m ${rest}s` : `${minutes}m`
  const hours = Math.floor(minutes / 60)
  return `${hours}h ${minutes % 60}m`
}

export const formatDate = (value, options = {}) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  })
}

export const formatDateTime = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  })
}

export const formatRelativeTime = (value) => {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  const diff = Date.now() - date.getTime()
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  if (diff < minute) return 'just now'
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`
  if (diff < day) return `${Math.floor(diff / hour)}h ago`
  if (diff < 7 * day) return `${Math.floor(diff / day)}d ago`
  return formatDate(date)
}

export const scorePercent = (score, total) => {
  const max = Number(total) || 0
  if (!max) return Number(score) || 0
  return clamp(Math.round((Number(score || 0) / max) * 100), 0, 100)
}

export const gradeForScore = (percent) => {
  const value = Number(percent) || 0
  if (value >= 90) return { label: 'Outstanding', tone: 'lime', message: 'Top performer — interview ready.' }
  if (value >= 80) return { label: 'Excellent', tone: 'cyan', message: 'Strong signal. Polish the edges.' }
  if (value >= 70) return { label: 'Good', tone: 'violet', message: 'Solid base. A little more depth.' }
  if (value >= 60) return { label: 'Fair', tone: 'amber', message: 'You are close. Target weak areas.' }
  if (value >= 40) return { label: 'Needs work', tone: 'amber', message: 'Fundamentals first, then depth.' }
  return { label: 'Foundational', tone: 'rose', message: 'Start with the roadmap below.' }
}

export const scoreTone = (percent) => {
  const value = Number(percent) || 0
  if (value >= 80) return 'lime'
  if (value >= 65) return 'cyan'
  if (value >= 50) return 'amber'
  return 'rose'
}

export const scoreColor = (percent) => {
  const value = Number(percent) || 0
  if (value >= 80) return '#a3e635'
  if (value >= 65) return '#22d3ee'
  if (value >= 50) return '#fbbf24'
  return '#fb7185'
}

export const formatPercent = (value, digits = 0) => `${Number(value || 0).toFixed(digits)}%`

export const formatFileSize = (bytes) => {
  const size = Number(bytes) || 0
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(0)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export const initials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'AI'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export const truncate = (value, max = 80) => {
  const text = String(value || '')
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}

export const pluralize = (count, singular, plural = `${singular}s`) =>
  `${count} ${Number(count) === 1 ? singular : plural}`

/** XP gained for a finished interview. Mirrors the gamification rules in the UI. */
export const xpForTest = ({ total = 0, score = 0 } = {}) => {
  const base = 25 + Math.max(0, Number(total) || 0) * 4
  const bonus = Math.round((Number(score) || 0) / 10) * 6
  return base + bonus
}

export const LEVELS = [
  { level: 1, min: 0, title: 'Explorer' },
  { level: 2, min: 150, title: 'Apprentice' },
  { level: 3, min: 400, title: 'Practitioner' },
  { level: 4, min: 800, title: 'Specialist' },
  { level: 5, min: 1400, title: 'Senior' },
  { level: 6, min: 2200, title: 'Staff' },
  { level: 7, min: 3200, title: 'Principal' },
  { level: 8, min: 4600, title: 'Architect' },
  { level: 9, min: 6400, title: 'Legend' },
]

export const levelFromXp = (xp = 0) => {
  const total = Math.max(0, Number(xp) || 0)
  let current = LEVELS[0]
  for (const entry of LEVELS) if (total >= entry.min) current = entry
  const next = LEVELS.find(entry => entry.min > total) || null
  const span = next ? next.min - current.min : 1
  const progress = next ? clamp((total - current.min) / span, 0, 1) : 1
  return { ...current, xp: total, next, progress }
}

export const difficultyLabel = (value) => {
  const key = String(value || '').toLowerCase()
  if (key === 'easy') return 'Easy'
  if (key === 'hard') return 'Hard'
  return 'Medium'
}
