import express from 'express'
import multer from 'multer'
import path from 'path'
import { requireAuth } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'
import { aiUserRateLimit, aiQuota } from '../middleware/aiGuards.js'
import { checkResume, listReports, getReport, deleteReport, generateDraft, updateDraftText, updateDraftChange, recheckDraft } from '../controllers/atsController.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_, file, cb) => {
    const allowed = ['.pdf', '.docx']
    const ext = path.extname(file.originalname || '').toLowerCase()
    if (allowed.includes(ext)) return cb(null, true)
    const error = new Error('Only PDF and DOCX files are supported')
    error.status = 400
    cb(error)
  },
})

const uploadSingle = (req, res, next) => {
  upload.single('resume')(req, res, (err) => {
    if (!err) return next()
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'File must be under 5MB'
      : err.message || 'Upload failed'
    return res.status(400).json({ success: false, message })
  })
}

const checkLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 15, message: 'Too many ATS checks. Please wait a few minutes and try again.' })
const checkQuota = aiQuota(1)
const draftQuota = aiQuota(2)
const recheckQuota = aiQuota(1)

const router = express.Router()
router.use(requireAuth)

router.post('/check', checkLimiter, uploadSingle, aiUserRateLimit, checkQuota, checkResume)
router.get('/reports', listReports)
router.get('/reports/:id', getReport)
router.delete('/reports/:id', deleteReport)
router.post('/reports/:id/draft', aiUserRateLimit, draftQuota, generateDraft)
router.patch('/reports/:id/draft', updateDraftText)
router.patch('/reports/:id/draft/changes/:changeId', updateDraftChange)
router.post('/reports/:id/recheck', aiUserRateLimit, recheckQuota, recheckDraft)

export default router
