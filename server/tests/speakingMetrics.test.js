import test from 'node:test'
import assert from 'node:assert/strict'
import { sanitizeAnswerMetrics, SPEAKING_METRIC_LIMITS } from '../utils/speakingMetrics.js'

test('typed answers keep only mode and edited', () => {
  assert.deepEqual(
    sanitizeAnswerMetrics({ mode: 'typed', edited: true, durationSec: 30, wpm: 130, fillerCount: 4 }),
    { mode: 'typed', edited: true },
  )
})

test('unknown modes fall back to typed', () => {
  assert.deepEqual(sanitizeAnswerMetrics({ mode: 'telepathy' }), { mode: 'typed', edited: false })
  assert.deepEqual(sanitizeAnswerMetrics(null), { mode: 'typed', edited: false })
})

test('valid voice metrics survive', () => {
  const result = sanitizeAnswerMetrics({
    mode: 'voice',
    edited: false,
    durationSec: 42,
    wpm: 128,
    fillerCount: 4,
    fillerWords: [{ word: 'Um', count: 3 }, { word: 'like', count: 1 }],
  })
  assert.equal(result.mode, 'voice')
  assert.equal(result.durationSec, 42)
  assert.equal(result.wpm, 128)
  assert.equal(result.fillerCount, 4)
  assert.deepEqual(result.fillerWords, [{ word: 'um', count: 3 }, { word: 'like', count: 1 }])
})

test('out-of-range voice metrics are clamped', () => {
  const result = sanitizeAnswerMetrics({
    mode: 'voice',
    durationSec: 9999,
    wpm: 9999,
    fillerCount: 9999,
    fillerWords: Array.from({ length: 30 }, (_, index) => ({ word: `filler-${index}`, count: 1000 })),
  })
  assert.equal(result.durationSec, SPEAKING_METRIC_LIMITS.MAX_DURATION_SEC)
  assert.equal(result.wpm, SPEAKING_METRIC_LIMITS.MAX_WPM)
  assert.equal(result.fillerCount, SPEAKING_METRIC_LIMITS.MAX_FILLERS)
  assert.equal(result.fillerWords.length, SPEAKING_METRIC_LIMITS.MAX_FILLER_WORDS)
  assert.ok(result.fillerWords.every(item => item.count <= SPEAKING_METRIC_LIMITS.MAX_FILLERS))
})

test('invalid filler entries are dropped', () => {
  const result = sanitizeAnswerMetrics({
    mode: 'voice',
    durationSec: 10,
    wpm: 100,
    fillerCount: 2,
    fillerWords: [
      { word: '', count: 3 },
      { word: 'um', count: 0 },
      { word: 'like', count: -1 },
      { word: 'you know', count: 2 },
    ],
  })
  assert.deepEqual(result.fillerWords, [{ word: 'you know', count: 2 }])
})

test('filler count is never smaller than the breakdown total', () => {
  const result = sanitizeAnswerMetrics({
    mode: 'voice',
    durationSec: 30,
    wpm: 120,
    fillerCount: 1,
    fillerWords: [{ word: 'um', count: 3 }, { word: 'like', count: 2 }],
  })
  assert.equal(result.fillerCount, 5)
})

test('voice answers with unusable duration or wpm keep the mode but drop pace stats', () => {
  const noDuration = sanitizeAnswerMetrics({ mode: 'voice', wpm: 120, fillerCount: 2 })
  assert.equal(noDuration.mode, 'voice')
  assert.equal(noDuration.durationSec, undefined)
  assert.equal(noDuration.wpm, undefined)
  assert.equal(noDuration.fillerCount, undefined)

  const noWpm = sanitizeAnswerMetrics({ mode: 'voice', durationSec: 20, fillerCount: 2 })
  assert.equal(noWpm.mode, 'voice')
  assert.equal(noWpm.durationSec, undefined)
})

test('zero values are accepted for short recordings', () => {
  const result = sanitizeAnswerMetrics({
    mode: 'voice',
    durationSec: 0,
    wpm: 0,
    fillerCount: 0,
    fillerWords: [],
  })
  assert.equal(result.durationSec, 0)
  assert.equal(result.wpm, 0)
  assert.equal(result.fillerCount, 0)
})
