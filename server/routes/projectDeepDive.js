import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  generateFollowUps,
  generateDeepDiveReport,
  listDeepDiveReports,
} from '../controllers/projectDeepDiveController.js'

const router = express.Router()
router.use(requireAuth)

router.get('/reports', listDeepDiveReports)
router.post('/followups', generateFollowUps)
router.post('/report', generateDeepDiveReport)

export default router
