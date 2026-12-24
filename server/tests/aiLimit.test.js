import test from 'node:test'
import assert from 'node:assert/strict'
import AiUsage from '../models/AiUsage.js'
import { createAiDailyLimit } from '../middleware/aiLimit.js'

const run = async (middleware, req) => {
  const result = { status: null, body: null, nextCalled: false, headers: {}, error: null }
  const res = {
    headers: result.headers,
    setHeader(name, value) { this.headers[name] = value },
    status(code) { result.status = code; return this },
    json(body) { result.body = body; return this },
  }
  await middleware(req, res, (error) => {
    if (error) result.error = error
    else result.nextCalled = true
  })
  return result
}

const req = (overrides = {}) => ({ user: { _id: 'user-a' }, ...overrides })

test('weighted quota increments by cost and reports remaining credits', async () => {
  const previousLimit = process.env.AI_DAILY_LIMIT
  const previousFind = AiUsage.findOneAndUpdate
  const previousUpdate = AiUsage.updateOne
  const calls = { find: null, update: null }
  process.env.AI_DAILY_LIMIT = '10'

  try {
    AiUsage.findOneAndUpdate = (filter, update) => {
      calls.find = { filter, update }
      return { lean: async () => ({ _id: 'usage-1', count: 5, limit: 10 }) }
    }
    AiUsage.updateOne = async () => ({})

    const result = await run(createAiDailyLimit({ cost: 5 }), req())
    assert.equal(result.nextCalled, true)
    assert.equal(result.headers['X-AI-Daily-Limit'], 10)
    assert.equal(result.headers['X-AI-Daily-Remaining'], 5)
    assert.equal(calls.find.update.$inc.count, 5)
  } finally {
    AiUsage.findOneAndUpdate = previousFind
    AiUsage.updateOne = previousUpdate
    if (previousLimit === undefined) delete process.env.AI_DAILY_LIMIT
    else process.env.AI_DAILY_LIMIT = previousLimit
  }
})

test('blocked weighted requests roll back their credits and return 429', async () => {
  const previousLimit = process.env.AI_DAILY_LIMIT
  const previousFind = AiUsage.findOneAndUpdate
  const previousUpdate = AiUsage.updateOne
  const rollbacks = []
  process.env.AI_DAILY_LIMIT = '10'

  try {
    AiUsage.findOneAndUpdate = () => ({
      lean: async () => ({ _id: 'usage-1', count: 12, limit: 10 }),
    })
    AiUsage.updateOne = async (filter, update) => { rollbacks.push({ filter, update }) }

    const result = await run(createAiDailyLimit({ cost: 5 }), req())
    assert.equal(result.nextCalled, false)
    assert.equal(result.status, 429)
    assert.equal(result.body.code, 'AI_DAILY_LIMIT')
    assert.equal(result.headers['X-AI-Daily-Remaining'], 0)
    assert.deepEqual(rollbacks, [{ filter: { _id: 'usage-1' }, update: { $inc: { count: -5 } } }])
  } finally {
    AiUsage.findOneAndUpdate = previousFind
    AiUsage.updateOne = previousUpdate
    if (previousLimit === undefined) delete process.env.AI_DAILY_LIMIT
    else process.env.AI_DAILY_LIMIT = previousLimit
  }
})

test('quota retries once on a first-request duplicate key race', async () => {
  const previousLimit = process.env.AI_DAILY_LIMIT
  const previousFind = AiUsage.findOneAndUpdate
  process.env.AI_DAILY_LIMIT = '10'
  let attempts = 0

  try {
    AiUsage.findOneAndUpdate = () => {
      attempts += 1
      if (attempts === 1) throw Object.assign(new Error('duplicate'), { code: 11000 })
      return { lean: async () => ({ _id: 'usage-1', count: 2, limit: 10 }) }
    }

    const result = await run(createAiDailyLimit({ cost: 2 }), req())
    assert.equal(attempts, 2)
    assert.equal(result.nextCalled, true)
    assert.equal(result.headers['X-AI-Daily-Remaining'], 8)
  } finally {
    AiUsage.findOneAndUpdate = previousFind
    if (previousLimit === undefined) delete process.env.AI_DAILY_LIMIT
    else process.env.AI_DAILY_LIMIT = previousLimit
  }
})

test('quota rejects unauthenticated requests', async () => {
  const result = await run(createAiDailyLimit({ cost: 1 }), req({ user: null }))
  assert.equal(result.status, 401)
  assert.equal(result.nextCalled, false)
})
