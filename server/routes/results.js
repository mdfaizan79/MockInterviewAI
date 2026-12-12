import express from 'express'
import { getResults } from '../controllers/resultsController.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()
router.use(requireAuth)
router.get('/:sessionId', getResults)

export default router
