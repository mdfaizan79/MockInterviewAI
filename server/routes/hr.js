import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { evaluateHRAnswer } from '../controllers/hrController.js'

const router = express.Router()
router.use(requireAuth)

router.post('/evaluate', evaluateHRAnswer)

export default router
