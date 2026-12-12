import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  startFollowUpInterview,
  getFollowUpInterview,
  submitFollowUpAnswer,
  getFollowUpHint,
  endFollowUpInterview,
} from '../controllers/followUpInterviewController.js'

const router = express.Router()
router.use(requireAuth)

router.post('/start', startFollowUpInterview)
router.get('/:id', getFollowUpInterview)
router.post('/:id/answer', submitFollowUpAnswer)
router.post('/:id/hint', getFollowUpHint)
router.post('/:id/end', endFollowUpInterview)

export default router
