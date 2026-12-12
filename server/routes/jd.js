import express from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { requireAuth } from '../middleware/auth.js'
import { analyzeJobDescription, generateJDTest } from '../controllers/jdController.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const uploadDir = path.join(__dirname, '..', 'uploads')
fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDir),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase()
    cb(null, `jd-${Date.now()}-${Math.random().toString(16).slice(2)}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase()
    if (!['.pdf', '.docx'].includes(ext)) return cb(new Error('Only PDF and DOCX files are supported.'))
    cb(null, true)
  },
})

const router = express.Router()
router.use(requireAuth)

router.post('/analyze', upload.single('resume'), analyzeJobDescription)
router.post('/generate-test', express.json({ limit: '1mb' }), generateJDTest)

export default router
