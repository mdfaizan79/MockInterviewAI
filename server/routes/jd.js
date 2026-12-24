import express from 'express'
import multer from 'multer'
import path from 'path'
import { requireAuth } from '../middleware/auth.js'
import { aiUserRateLimit, aiQuota } from '../middleware/aiGuards.js'
import { analyzeJobDescription, generateJDTest } from '../controllers/jdController.js'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase()
    if (!['.pdf', '.docx'].includes(ext)) return cb(new Error('Only PDF and DOCX files are supported.'))
    cb(null, true)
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

const router = express.Router()
router.use(requireAuth)

const analyzeQuota = aiQuota(2)
const generateTestQuota = aiQuota(4)

router.post('/analyze', uploadSingle, aiUserRateLimit, analyzeQuota, analyzeJobDescription)
router.post('/generate-test', express.json({ limit: '1mb' }), aiUserRateLimit, generateTestQuota, generateJDTest)

export default router
