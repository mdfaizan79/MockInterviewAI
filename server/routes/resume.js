import express from 'express'
import multer from 'multer'
import path from 'path'
import { parseResume } from '../controllers/resumeController.js'
import { requireAuth } from '../middleware/auth.js'
import { aiUserRateLimit, aiQuota } from '../middleware/aiGuards.js'

// Keep uploads in memory: no persistent disk is needed and nothing is left
// behind on ephemeral hosts.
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

const router = express.Router()

// Deliver multer errors as clean 4xx JSON responses instead of a generic 500.
const uploadSingle = (req, res, next) => {
  upload.single('resume')(req, res, (err) => {
    if (!err) return next()
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'File must be under 5MB'
      : err.message || 'Upload failed'
    return res.status(400).json({ success: false, message })
  })
}

const parseQuota = aiQuota(1)

router.post('/parse', requireAuth, uploadSingle, aiUserRateLimit, parseQuota, parseResume)

export default router
