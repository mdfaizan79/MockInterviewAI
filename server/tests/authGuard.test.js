import test from 'node:test'
import assert from 'node:assert/strict'
import { ownsSession, requireAuth } from '../middleware/auth.js'
import testRouter from '../routes/test.js'
import resultsRouter from '../routes/results.js'
import resumeRouter from '../routes/resume.js'

const guestRequest = () => ({ user: null, cookies: {} })

const runRequireAuth = (req) => {
  const result = { nextCalled: false, status: null, body: null }
  const res = {
    status(code) { result.status = code; return this },
    json(body) { result.body = body; return this },
  }
  requireAuth(req, res, () => { result.nextCalled = true })
  return result
}

const routePaths = (router) =>
  router.stack
    .filter(layer => layer.route)
    .flatMap(layer => {
      const methods = Object.keys(layer.route.methods).map(method => method.toUpperCase())
      return methods.map(method => `${method} ${layer.route.path}`)
    })

test('requireAuth rejects guests with 401 and lets authenticated users through', () => {
  const guest = runRequireAuth(guestRequest())
  assert.equal(guest.status, 401)
  assert.equal(guest.nextCalled, false)
  assert.equal(guest.body.success, false)
  assert.match(guest.body.message, /log in/i)

  const member = runRequireAuth({ user: { _id: 'user-a' } })
  assert.equal(member.nextCalled, true)
  assert.equal(member.status, null)
})

test('ownsSession never accepts a guest or a different user', () => {
  assert.equal(ownsSession({ user: 'user-a' }, null), false)
  assert.equal(ownsSession({ user: 'user-a' }, undefined), false)
  assert.equal(ownsSession({ user: 'user-a' }, { _id: 'user-b' }), false)
  assert.equal(ownsSession(null, { _id: 'user-a' }), false)
  assert.equal(ownsSession({ user: 'user-a' }, { _id: 'user-a' }), true)
  assert.equal(ownsSession({ user: 'user-a' }, { _id: { toString: () => 'user-a' } }), true)
})

test('every technical-test, results and resume-parse route requires auth', () => {
  assert.equal(testRouter.stack[0]?.name, 'requireAuth')
  assert.deepEqual(routePaths(testRouter), [
    'POST /generate',
    'GET /:sessionId/status',
    'GET /:sessionId',
    'POST /:sessionId/submit',
  ])

  assert.equal(resultsRouter.stack[0]?.name, 'requireAuth')
  assert.deepEqual(routePaths(resultsRouter), ['GET /:sessionId'])

  const parseLayer = resumeRouter.stack.find(layer => layer.route?.path === '/parse')
  assert.ok(parseLayer, 'resume parse route should exist')
  const handlers = parseLayer.route.stack.map(layer => layer.name)
  assert.ok(handlers.includes('requireAuth'), `resume parse handlers: ${handlers.join(', ')}`)
})
