import express from 'express'
import { generateTest, getSession, submitTest, getStatus } from '../controllers/testController.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()
router.use(requireAuth)

router.post('/generate',              generateTest)

router.get('/:sessionId/status',      getStatus)
router.get('/:sessionId',             getSession)
router.post('/:sessionId/submit',     submitTest)

export default router
