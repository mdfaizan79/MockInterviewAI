import express from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { requireAuth } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'
import { checkResume, listReports, getReport, deleteReport, generateDraft, updateDraftText, updateDraftChange, recheckDraft } from '../controllers/atsController.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const uploadDir = path.join(__dirname, '../uploads')
fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_, file, cb) => {
    const safeName = path.basename(file.originalname).replace(/[^\w.\-]+/g, '_')
    cb(null, `ats-${Date.now()}-${safeName}`)
  },
})

const fileFilter = (_, file, cb) => {
  const allowed = ['.pdf', '.docx']
  const ext = path.extname(file.originalname).toLowerCase()
  if (allowed.includes(ext)) return cb(null, true)
  const error = new Error('Only PDF and DOCX files are supported')
  error.status = 400
  cb(error)
}

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } })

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
const aiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: 'Too many AI requests. Please wait a few minutes and try again.' })

const router = express.Router()
router.use(requireAuth)

router.post('/check', checkLimiter, uploadSingle, checkResume)
router.get('/reports', listReports)
router.get('/reports/:id', getReport)
router.delete('/reports/:id', deleteReport)
router.post('/reports/:id/draft', aiLimiter, generateDraft)
router.patch('/reports/:id/draft', updateDraftText)
router.patch('/reports/:id/draft/changes/:changeId', updateDraftChange)
router.post('/reports/:id/recheck', aiLimiter, recheckDraft)

export default router
