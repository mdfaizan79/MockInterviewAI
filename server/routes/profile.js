import express from 'express'
import { getProfile, updateProfileDetails, saveResume, deleteSavedResume, deleteAccount } from '../controllers/profileController.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()
router.use(requireAuth)
router.get('/', getProfile)
router.patch('/', updateProfileDetails)
router.put('/resume', saveResume)
router.delete('/resume', deleteSavedResume)
router.delete('/', deleteAccount)

export default router
