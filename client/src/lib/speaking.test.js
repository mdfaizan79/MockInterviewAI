import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COMFORTABLE_WPM_MAX,
  COMFORTABLE_WPM_MIN,
  analyzeTranscript,
  computeWpm,
  countFillers,
  countWords,
  wpmStatus,
} from './speaking.js'

test('countWords handles empty and whitespace-only input', () => {
  assert.equal(countWords(''), 0)
  assert.equal(countWords('   \n\t '), 0)
  assert.equal(countWords(null), 0)
})

test('countWords ignores punctuation and preserves contractions', () => {
  assert.equal(countWords('Hello, world!'), 2)
  assert.equal(countWords("Don't stop. It's fine."), 4)
  assert.equal(countWords('... --- !!!'), 0)
  assert.equal(countWords('state-of-the-art'), 1)
})

test('computeWpm returns zero for zero words or zero duration', () => {
  assert.equal(computeWpm('', 60), 0)
  assert.equal(computeWpm('one two three', 0), 0)
  assert.equal(computeWpm('one two three', -10), 0)
  assert.equal(computeWpm('one two three', Number.NaN), 0)
})

test('computeWpm rounds words per minute', () => {
  assert.equal(computeWpm(Array.from({ length: 120 }, () => 'word').join(' '), 60), 120)
  assert.equal(computeWpm('one two three four five', 10), 30)
  assert.equal(computeWpm('one two three four five', 7), 43)
})

test('countFillers is case-insensitive and punctuation-tolerant', () => {
  const result = countFillers('Um, UH... like, You know? Basically actually so.')
  assert.equal(result.total, 7)
  assert.equal(result.byWord.um, 1)
  assert.equal(result.byWord.uh, 1)
  assert.equal(result.byWord.like, 1)
  assert.equal(result.byWord['you know'], 1)
  assert.equal(result.byWord.basically, 1)
  assert.equal(result.byWord.actually, 1)
  assert.equal(result.byWord.so, 1)
})

test('countFillers matches repeated and elongated fillers', () => {
  const result = countFillers('Ummm, uh, um, um, you   know, sort of, kind of, I mean.')
  assert.equal(result.byWord.um, 3)
  assert.equal(result.byWord.uh, 1)
  assert.equal(result.byWord['you know'], 1)
  assert.equal(result.byWord['sort of'], 1)
  assert.equal(result.byWord['kind of'], 1)
  assert.equal(result.byWord['i mean'], 1)
})

test('countFillers does not match inside other words', () => {
  const result = countFillers('sofa likely kindness something also')
  assert.equal(result.total, 0)
})

test('countFillers returns a sorted list', () => {
  const result = countFillers('like like um like um so')
  assert.deepEqual(result.list.map(item => item.word), ['like', 'um', 'so'])
  assert.equal(result.list[0].count, 3)
})

test('analyzeTranscript combines words, duration, pace, and fillers', () => {
  const result = analyzeTranscript('Um, I think like this is fine.', 6)
  assert.equal(result.words, 7)
  assert.equal(result.durationSec, 6)
  assert.equal(result.wpm, 70)
  assert.equal(result.fillerCount, 2)
  assert.deepEqual(result.fillerWords.map(item => item.word), ['like', 'um'])
})

test('analyzeTranscript rounds duration and clamps negative duration', () => {
  assert.equal(analyzeTranscript('hello', 4.6).durationSec, 5)
  assert.equal(analyzeTranscript('hello', -2).durationSec, 0)
  assert.equal(analyzeTranscript('hello', -2).wpm, 0)
})

test('wpmStatus labels the comfortable range', () => {
  assert.equal(wpmStatus(0).tone, 'neutral')
  assert.equal(wpmStatus(COMFORTABLE_WPM_MIN).tone, 'lime')
  assert.equal(wpmStatus(COMFORTABLE_WPM_MAX).tone, 'lime')
  assert.equal(wpmStatus(COMFORTABLE_WPM_MIN - 1).tone, 'cyan')
  assert.equal(wpmStatus(COMFORTABLE_WPM_MAX + 1).tone, 'amber')
  assert.equal(wpmStatus('nope').tone, 'neutral')
})
