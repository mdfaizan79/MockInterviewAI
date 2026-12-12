import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import { getPracticeItems, getPracticeItem, reviewPracticeItem } from '../controllers/practiceController.js'

const router = express.Router()
router.use(requireAuth)

router.get('/', getPracticeItems)
router.get('/:id', getPracticeItem)
router.post('/:id/review', reviewPracticeItem)

export default router
