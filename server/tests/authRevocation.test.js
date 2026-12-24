import test from 'node:test'
import assert from 'node:assert/strict'
import jwt from 'jsonwebtoken'
import User from '../models/User.js'
import { attachUser, signToken } from '../middleware/auth.js'
import { logout } from '../controllers/authController.js'

const runAttach = async (token, user) => {
  const previousFind = User.findById
  const state = { user: null, cookieCleared: false }
  const req = { cookies: { mockai_token: token } }
  const res = {
    clearCookie() { state.cookieCleared = true },
  }
  try {
    User.findById = () => ({ lean: async () => user })
    await new Promise((resolve, reject) => {
      attachUser(req, res, (error) => (error ? reject(error) : resolve()))
    })
    state.user = req.user
    return state
  } finally {
    User.findById = previousFind
  }
}

test('signToken embeds the user token version', () => {
  const previousSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = 'test-secret-for-unit-test'
  try {
    const token = signToken({ _id: 'user-a', tokenVersion: 3 })
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    assert.equal(payload.sub, 'user-a')
    assert.equal(payload.tv, 3)
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previousSecret
  }
})

test('attachUser accepts matching versions and rejects revoked or legacy tokens', async () => {
  const previousSecret = process.env.JWT_SECRET
  process.env.JWT_SECRET = 'test-secret-for-unit-test'
  try {
    const current = signToken({ _id: 'user-a', tokenVersion: 2 })
    const allowed = await runAttach(current, { _id: 'user-a', tokenVersion: 2 })
    assert.equal(allowed.user?._id, 'user-a')
    assert.equal(allowed.cookieCleared, false)

    const oldToken = signToken({ _id: 'user-a', tokenVersion: 1 })
    const revoked = await runAttach(oldToken, { _id: 'user-a', tokenVersion: 2 })
    assert.equal(revoked.user, null)
    assert.equal(revoked.cookieCleared, true)

    const legacy = jwt.sign({ sub: 'user-a' }, process.env.JWT_SECRET)
    const legacyRejected = await runAttach(legacy, { _id: 'user-a', tokenVersion: 1 })
    assert.equal(legacyRejected.user, null)
    assert.equal(legacyRejected.cookieCleared, true)

    const legacyAllowed = await runAttach(legacy, { _id: 'user-a', tokenVersion: 0 })
    assert.equal(legacyAllowed.user?._id, 'user-a')
  } finally {
    if (previousSecret === undefined) delete process.env.JWT_SECRET
    else process.env.JWT_SECRET = previousSecret
  }
})

test('logout increments tokenVersion and always clears the cookie', async () => {
  const previousUpdate = User.updateOne
  const calls = []
  try {
    User.updateOne = async (filter, update) => { calls.push({ filter, update }) }
    let cleared = 0
    const res = {
      clearCookie() { cleared += 1 },
      json(body) { this.body = body; return this },
    }
    await logout({ user: { _id: 'user-a' } }, res)
    assert.deepEqual(calls, [{ filter: { _id: 'user-a' }, update: { $inc: { tokenVersion: 1 } } }])
    assert.equal(cleared, 1)
    assert.equal(res.body.success, true)
  } finally {
    User.updateOne = previousUpdate
  }
})
