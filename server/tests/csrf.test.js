import test from 'node:test'
import assert from 'node:assert/strict'
import { createCsrfProtection } from '../middleware/csrf.js'

const makeReq = (method, headers = {}, protocol = 'https') => ({
  method,
  protocol,
  headers: Object.fromEntries(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value])),
  get(name) { return this.headers[String(name).toLowerCase()] },
})

const run = (middleware, req) => {
  const result = { status: null, body: null, nextCalled: false }
  const res = {
    status(code) { result.status = code; return this },
    json(body) { result.body = body; return this },
  }
  middleware(req, res, () => { result.nextCalled = true })
  return result
}

const productionMiddleware = () => createCsrfProtection({
  allowedOrigins: ['https://app.example.com'],
  production: true,
})

test('safe methods are always allowed', () => {
  for (const method of ['GET', 'HEAD', 'OPTIONS']) {
    const result = run(productionMiddleware(), makeReq(method, { origin: 'https://evil.example' }))
    assert.equal(result.nextCalled, true)
    assert.equal(result.status, null)
  }
})

test('state-changing requests from an allowlisted origin are allowed', () => {
  const result = run(
    productionMiddleware(),
    makeReq('POST', { origin: 'https://app.example.com', host: 'api.example.com' }),
  )
  assert.equal(result.nextCalled, true)
})

test('same-origin state-changing requests are allowed', () => {
  const result = run(
    productionMiddleware(),
    makeReq('DELETE', { origin: 'https://api.example.com', host: 'api.example.com' }),
  )
  assert.equal(result.nextCalled, true)
})

test('requests without browser origin metadata are allowed', () => {
  const result = run(productionMiddleware(), makeReq('POST', { host: 'api.example.com' }))
  assert.equal(result.nextCalled, true)
})

test('cross-site and mismatched origins are rejected', () => {
  for (const headers of [
    { origin: 'https://evil.example', host: 'api.example.com' },
    { origin: 'null', host: 'api.example.com' },
    { referer: 'https://evil.example/page', host: 'api.example.com' },
    { 'sec-fetch-site': 'cross-site', host: 'api.example.com' },
  ]) {
    const result = run(productionMiddleware(), makeReq('POST', headers))
    assert.equal(result.nextCalled, false, JSON.stringify(headers))
    assert.equal(result.status, 403)
    assert.equal(result.body.code, 'CSRF_BLOCKED')
  }
})

test('localhost is only allowed outside production', () => {
  const production = run(
    productionMiddleware(),
    makeReq('POST', { origin: 'http://localhost:5173', host: 'localhost:5001' }),
  )
  assert.equal(production.status, 403)

  const dev = run(
    createCsrfProtection({ allowedOrigins: [], production: false }),
    makeReq('POST', { origin: 'http://localhost:5173', host: 'localhost:5001' }, 'http'),
  )
  assert.equal(dev.nextCalled, true)
})
