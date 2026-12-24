import express from 'express'
import { generateTest, getSession, submitTest, getStatus } from '../controllers/testController.js'
import { requireAuth } from '../middleware/auth.js'
import { aiUserRateLimit, aiQuota } from '../middleware/aiGuards.js'

const router = express.Router()
router.use(requireAuth)

// Generation can make several parallel Gemini calls (general + Resume Proof).
const generateQuota = aiQuota(5)

router.post('/generate',              aiUserRateLimit, generateQuota, generateTest)

router.get('/:sessionId/status',      getStatus)
router.get('/:sessionId',             getSession)
router.post('/:sessionId/submit',     submitTest)

export default router
