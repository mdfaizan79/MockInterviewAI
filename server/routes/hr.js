import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { aiUserRateLimit, aiQuota } from '../middleware/aiGuards.js'
import { evaluateHRAnswer } from '../controllers/hrController.js'

const router = express.Router()
router.use(requireAuth)

const evaluateQuota = aiQuota(1)

router.post('/evaluate', aiUserRateLimit, evaluateQuota, evaluateHRAnswer)

export default router
