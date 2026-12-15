import test from 'node:test'
import assert from 'node:assert/strict'
import {
  modelCandidates,
  normalizeAudioType,
  transcribeVoiceAnswer,
} from '../controllers/voiceController.js'

const run = async (req) => {
  let captured = null
  const next = (error) => { captured = error }
  const res = { json: () => { captured = new Error('Unexpected success response') } }
  await transcribeVoiceAnswer(req, res, next)
  return captured
}

test('rejects a request without audio', async () => {
  const error = await run({ file: null, body: {} })
  assert.equal(error.status, 400)
  assert.match(error.message, /No audio recording/i)
})

test('rejects oversized recordings before calling the model', async () => {
  const error = await run({
    file: { buffer: Buffer.alloc(1), size: 12 * 1024 * 1024 + 1, mimetype: 'audio/webm' },
    body: {},
  })
  assert.equal(error.status, 413)
  assert.match(error.message, /too large/i)
})

test('rejects non-audio uploads', async () => {
  const error = await run({
    file: { buffer: Buffer.from('fake'), size: 4, mimetype: 'application/pdf' },
    body: {},
  })
  assert.equal(error.status, 415)
})

test('normalizeAudioType strips codec parameters and rejects non-audio', () => {
  assert.equal(normalizeAudioType('audio/webm;codecs=opus'), 'audio/webm')
  assert.equal(normalizeAudioType('audio/mp4'), 'audio/mp4')
  assert.equal(normalizeAudioType('video/webm'), '')
  assert.equal(normalizeAudioType(''), '')
})

test('modelCandidates prefers the dedicated transcription model and de-duplicates', () => {
  const previous = {
    GEMINI_TRANSCRIBE_MODEL: process.env.GEMINI_TRANSCRIBE_MODEL,
    GEMINI_MODEL: process.env.GEMINI_MODEL,
  }
  process.env.GEMINI_TRANSCRIBE_MODEL = 'transcribe-model'
  process.env.GEMINI_MODEL = 'general-model'
  try {
    assert.deepEqual(modelCandidates(), ['transcribe-model', 'general-model', 'gemini-3.6-flash'])
    process.env.GEMINI_TRANSCRIBE_MODEL = 'general-model'
    assert.deepEqual(modelCandidates(), ['general-model', 'gemini-3.6-flash'])
    delete process.env.GEMINI_TRANSCRIBE_MODEL
    delete process.env.GEMINI_MODEL
    assert.deepEqual(modelCandidates(), ['gemini-3.6-flash'])
  } finally {
    if (previous.GEMINI_TRANSCRIBE_MODEL === undefined) delete process.env.GEMINI_TRANSCRIBE_MODEL
    else process.env.GEMINI_TRANSCRIBE_MODEL = previous.GEMINI_TRANSCRIBE_MODEL
    if (previous.GEMINI_MODEL === undefined) delete process.env.GEMINI_MODEL
    else process.env.GEMINI_MODEL = previous.GEMINI_MODEL
  }
})
