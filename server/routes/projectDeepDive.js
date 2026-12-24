import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { aiUserRateLimit, aiQuota } from '../middleware/aiGuards.js'
import {
  generateFollowUps,
  generateDeepDiveReport,
  listDeepDiveReports,
} from '../controllers/projectDeepDiveController.js'

const router = express.Router()
router.use(requireAuth)

const followUpsQuota = aiQuota(1)
const reportQuota = aiQuota(2)

router.get('/reports', listDeepDiveReports)
router.post('/followups', aiUserRateLimit, followUpsQuota, generateFollowUps)
router.post('/report', aiUserRateLimit, reportQuota, generateDeepDiveReport)

export default router
