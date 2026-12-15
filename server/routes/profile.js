import express from 'express'
import { getProfile, updateProfileDetails, saveResume, updateSavedProjects, deleteSavedResume, deleteAccount } from '../controllers/profileController.js'
import { requireAuth } from '../middleware/auth.js'

const router = express.Router()
router.use(requireAuth)
router.get('/', getProfile)
router.patch('/', updateProfileDetails)
router.put('/resume', saveResume)
router.patch('/projects', updateSavedProjects)
router.delete('/resume', deleteSavedResume)
router.delete('/', deleteAccount)

export default router
