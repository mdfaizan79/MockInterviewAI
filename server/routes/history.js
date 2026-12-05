import express from 'express'
import { getHistory } from '../controllers/historyController.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()
router.get('/', requireAuth, getHistory)

export default router
