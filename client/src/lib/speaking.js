/* Pure speaking-metric helpers. Safe to import in the browser and in Node tests. */

export const COMFORTABLE_WPM_MIN = 110
export const COMFORTABLE_WPM_MAX = 160

/**
 * Filler phrases we can reliably detect in a transcript.
 * The `word` is the canonical label; `pattern` is the matching regex body.
 * Keep the longest phrases first so "you know" is not partially matched.
 */
export const FILLERS = [
  { word: 'you know', pattern: '\\byou\\s+know\\b' },
  { word: 'sort of', pattern: '\\bsort\\s+of\\b' },
  { word: 'kind of', pattern: '\\bkind\\s+of\\b' },
  { word: 'i mean', pattern: '\\bi\\s+mean\\b' },
  { word: 'basically', pattern: '\\bbasically\\b' },
  { word: 'actually', pattern: '\\bactually\\b' },
  { word: 'like', pattern: '\\blike\\b' },
  { word: 'um', pattern: '\\bum+\\b' },
  { word: 'uh', pattern: '\\buh+\\b' },
  { word: 'so', pattern: '\\bso\\b' },
]

const wordPattern = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g

export function countWords(text) {
  const matches = String(text || '').match(wordPattern)
  return matches ? matches.length : 0
}

export function computeWpm(text, durationSec) {
  const seconds = Number(durationSec)
  if (!Number.isFinite(seconds) || seconds <= 0) return 0
  const words = countWords(text)
  if (!words) return 0
  return Math.max(0, Math.round((words / seconds) * 60))
}

export function countFillers(text) {
  const source = String(text || '')
  const byWord = {}
  let total = 0

  for (const filler of FILLERS) {
    const matches = source.match(new RegExp(filler.pattern, 'gi'))
    if (!matches?.length) continue
    byWord[filler.word] = (byWord[filler.word] || 0) + matches.length
    total += matches.length
  }

  const list = Object.entries(byWord)
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))

  return { total, byWord, list }
}

export function analyzeTranscript(text, durationSec) {
  const duration = Math.max(0, Math.round(Number(durationSec) || 0))
  const words = countWords(text)
  const wpm = computeWpm(text, duration)
  const fillers = countFillers(text)
  return {
    words,
    durationSec: duration,
    wpm,
    fillerCount: fillers.total,
    fillerWords: fillers.list,
  }
}

export function wpmStatus(wpm) {
  const value = Number(wpm)
  if (!Number.isFinite(value) || value <= 0) {
    return { label: 'Not enough speech', tone: 'neutral' }
  }
  if (value < COMFORTABLE_WPM_MIN) return { label: 'A little slow', tone: 'cyan' }
  if (value > COMFORTABLE_WPM_MAX) return { label: 'A little fast', tone: 'amber' }
  return { label: 'Comfortable', tone: 'lime' }
}

export const comfortableWpmLabel = `${COMFORTABLE_WPM_MIN}–${COMFORTABLE_WPM_MAX} WPM`
