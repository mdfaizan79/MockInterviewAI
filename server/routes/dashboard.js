import express from 'express'
import { requireAuth } from '../middleware/auth.js'
import {
  discardActiveItem, getDashboard, getGoal, updateGoal,
} from '../controllers/dashboardController.js'

const router = express.Router()

router.use(requireAuth)

router.get('/', getDashboard)
router.get('/goal', getGoal)
router.put('/goal', updateGoal)
router.delete('/active/:kind/:id', discardActiveItem)

export default router
