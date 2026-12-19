import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveApiBaseUrl, resolveApiOrigin } from './apiConfig.js'

test('empty or missing VITE_API_BASE_URL uses same-origin /api', () => {
  assert.equal(resolveApiBaseUrl(''), '/api')
  assert.equal(resolveApiBaseUrl(undefined), '/api')
  assert.equal(resolveApiBaseUrl('   '), '/api')
  assert.equal(resolveApiBaseUrl('/api'), '/api')
})

test('absolute API origins get /api appended once, without trailing slash', () => {
  assert.equal(resolveApiBaseUrl('https://api.example.com'), 'https://api.example.com/api')
  assert.equal(resolveApiBaseUrl('https://api.example.com/'), 'https://api.example.com/api')
  assert.equal(resolveApiBaseUrl('https://api.example.com/api'), 'https://api.example.com/api')
  assert.equal(resolveApiBaseUrl('https://api.example.com/api/'), 'https://api.example.com/api')
})

test('relative prefixes and invalid values are handled', () => {
  assert.equal(resolveApiBaseUrl('/backend'), '/backend/api')
  assert.equal(resolveApiBaseUrl('/backend/api'), '/backend/api')
  assert.equal(resolveApiBaseUrl('not a url'), '/api')
  assert.equal(resolveApiBaseUrl('ftp://example.com'), '/api')
})

test('API origin is exposed only for absolute URLs', () => {
  assert.equal(resolveApiOrigin(''), '')
  assert.equal(resolveApiOrigin('/api'), '')
  assert.equal(resolveApiOrigin('https://api.example.com/api'), 'https://api.example.com')
})
