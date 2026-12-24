import test from 'node:test'
import assert from 'node:assert/strict'
import { isAnswerCorrect, isShortAnswerCorrect } from '../controllers/practiceController.js'

test('short answers accept normalized exact matches and harmless filler words', () => {
  assert.equal(isShortAnswerCorrect('closure', 'closure'), true)
  assert.equal(isShortAnswerCorrect('A closure', 'closure'), true)
  assert.equal(isShortAnswerCorrect('the event loop', 'event loop'), true)
  assert.equal(isShortAnswerCorrect('Node.js', 'node.js'), true)
})

test('short answers reject substring false positives and negations', () => {
  assert.equal(isShortAnswerCorrect('category', 'cat'), false)
  assert.equal(isShortAnswerCorrect('interest', 'rest'), false)
  assert.equal(isShortAnswerCorrect('not closure', 'closure'), false)
  assert.equal(isShortAnswerCorrect('event', 'event loop'), false)
})

test('short answers still allow a complete key answer inside a full sentence', () => {
  assert.equal(isShortAnswerCorrect('The event loop handles async callbacks', 'event loop'), true)
})

test('mcq, true/false and fill-blank grading keep their expected behavior', () => {
  assert.equal(isAnswerCorrect({ type: 'mcq', correctAnswer: 'B) 42' }, 'B'), true)
  assert.equal(isAnswerCorrect({ type: 'mcq', correctAnswer: 'B) 42' }, 'C'), false)
  assert.equal(isAnswerCorrect({ type: 'true_false', correctAnswer: 'true' }, 'true'), true)
  assert.equal(isAnswerCorrect({ type: 'fill_blank', correctAnswer: '`map`' }, 'map'), true)
})
