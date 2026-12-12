import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { generateFollowUps, generateDeepDiveReport } from '../controllers/projectDeepDiveController.js'

const router = express.Router()
router.use(requireAuth)

router.post('/followups', generateFollowUps)
router.post('/report', generateDeepDiveReport)

export default router
