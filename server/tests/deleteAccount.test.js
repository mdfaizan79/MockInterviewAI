import test from 'node:test'
import assert from 'node:assert/strict'
import User from '../models/User.js'
import TestSession from '../models/TestSession.js'
import ProjectDeepDiveReport from '../models/ProjectDeepDiveReport.js'
import PracticeMistake from '../models/PracticeMistake.js'
import ATSReport from '../models/ATSReport.js'
import FollowUpInterview from '../models/FollowUpInterview.js'
import AiUsage from '../models/AiUsage.js'
import Otp from '../models/Otp.js'
import { deleteAccount } from '../controllers/profileController.js'

test('deleteAccount removes every user-owned collection, pending OTPs and clears the auth cookie', async () => {
  const userId = 'user-123'
  const ownedModels = [
    ['TestSession', TestSession],
    ['ProjectDeepDiveReport', ProjectDeepDiveReport],
    ['PracticeMistake', PracticeMistake],
    ['ATSReport', ATSReport],
    ['FollowUpInterview', FollowUpInterview],
    ['AiUsage', AiUsage],
  ]
  const calls = { deleteMany: {}, cookie: null, deletedUser: null, body: null }
  const originals = []
  const stub = (target, key, replacement) => {
    originals.push([target, key, target[key]])
    target[key] = replacement
  }

  try {
    stub(User, 'findById', () => ({
      lean: async () => ({ _id: userId, email: 'candidate@example.com', mobile: '+919876543210' }),
    }))
    stub(User, 'findByIdAndDelete', async (id) => { calls.deletedUser = id })
    for (const [name, model] of ownedModels) {
      stub(model, 'deleteMany', async (filter) => { calls.deleteMany[name] = filter })
    }
    stub(Otp, 'deleteMany', async (filter) => { calls.deleteMany.Otp = filter })

    const res = {
      clearCookie(name, options) { calls.cookie = { name, options } },
      json(body) { calls.body = body; return this },
    }

    let nextError = null
    await deleteAccount({ user: { _id: userId } }, res, (error) => { nextError = error })
    assert.equal(nextError, null)

    for (const [name] of ownedModels) {
      assert.deepEqual(calls.deleteMany[name], { user: userId }, `${name} must be scoped to the deleted user`)
    }
    assert.deepEqual(calls.deleteMany.Otp, {
      identifier: { $in: ['candidate@example.com', '+919876543210'] },
    })
    assert.equal(calls.deletedUser, userId)
    assert.ok(calls.cookie?.name, 'auth cookie must be cleared')
    assert.deepEqual(calls.body, { success: true, message: 'Your account and data were deleted.' })
  } finally {
    for (const [target, key, original] of originals.reverse()) target[key] = original
  }
})

test('deleteAccount skips OTP cleanup when the user record is already gone', async () => {
  const userId = 'user-missing'
  const originalFind = User.findById
  const originalDelete = User.findByIdAndDelete
  const originals = [
    [TestSession, 'deleteMany', TestSession.deleteMany],
    [ProjectDeepDiveReport, 'deleteMany', ProjectDeepDiveReport.deleteMany],
    [PracticeMistake, 'deleteMany', PracticeMistake.deleteMany],
    [ATSReport, 'deleteMany', ATSReport.deleteMany],
    [FollowUpInterview, 'deleteMany', FollowUpInterview.deleteMany],
    [AiUsage, 'deleteMany', AiUsage.deleteMany],
    [Otp, 'deleteMany', Otp.deleteMany],
  ]
  let otpDeleted = false
  try {
    User.findById = () => ({ lean: async () => null })
    User.findByIdAndDelete = async () => null
    for (const [model] of originals) model.deleteMany = async () => ({})
    Otp.deleteMany = async () => { otpDeleted = true; return {} }

    let nextError = null
    await deleteAccount({ user: { _id: userId } }, {
      clearCookie() {},
      json() { return this },
    }, (error) => { nextError = error })

    assert.equal(nextError, null)
    assert.equal(otpDeleted, false)
  } finally {
    User.findById = originalFind
    User.findByIdAndDelete = originalDelete
    for (const [model, key, original] of originals) model[key] = original
  }
})
