/**
 * Voice answers arrive with client-computed speaking metrics. Treat them as
 * untrusted data: keep only sane values, and never let bad metrics block the
 * answer itself.
 */

const MAX_DURATION_SEC = 180
const MAX_WPM = 400
const MAX_FILLERS = 500
const MAX_FILLER_WORDS = 20
const MAX_WORD_LENGTH = 40

const toInt = (value) => {
  const number = Number(value)
  return Number.isFinite(number) ? Math.round(number) : null
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

const cleanWord = (value) =>
  String(value ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_WORD_LENGTH)

/**
 * @param {object} input
 * @returns {{mode: 'voice'|'typed', edited: boolean, durationSec?: number, wpm?: number, fillerCount?: number, fillerWords?: Array<{word: string, count: number}>}}
 */
export function sanitizeAnswerMetrics(input = {}) {
  const raw = input && typeof input === 'object' ? input : {}
  const mode = raw.mode === 'voice' ? 'voice' : 'typed'
  const edited = Boolean(raw.edited)

  if (mode !== 'voice') return { mode, edited }

  const durationSec = toInt(raw.durationSec)
  const wpm = toInt(raw.wpm)

  const fillerWords = Array.isArray(raw.fillerWords)
    ? raw.fillerWords
      .map((item) => {
        const word = cleanWord(item?.word)
        const count = toInt(item?.count)
        if (!word || count === null || count <= 0) return null
        return { word, count: clamp(count, 1, MAX_FILLERS) }
      })
      .filter(Boolean)
      .slice(0, MAX_FILLER_WORDS)
    : []

  const listTotal = fillerWords.reduce((sum, item) => sum + item.count, 0)
  const rawFillerCount = toInt(raw.fillerCount)

  // A voice answer without a usable duration or pace is still saved as voice;
  // it simply has no pace statistics in the report.
  if (durationSec === null || wpm === null) {
    return { mode, edited }
  }

  return {
    mode,
    edited,
    durationSec: clamp(durationSec, 0, MAX_DURATION_SEC),
    wpm: clamp(wpm, 0, MAX_WPM),
    fillerCount: clamp(Math.max(rawFillerCount ?? 0, listTotal, 0), 0, MAX_FILLERS),
    fillerWords,
  }
}

export const SPEAKING_METRIC_LIMITS = {
  MAX_DURATION_SEC,
  MAX_WPM,
  MAX_FILLERS,
  MAX_FILLER_WORDS,
  MAX_WORD_LENGTH,
}
