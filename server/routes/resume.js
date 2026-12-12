import express from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { parseResume } from '../controllers/resumeController.js'
import { requireAuth } from '../middleware/auth.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const uploadDir = path.join(__dirname, '../uploads')
fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_, file, cb) => {
    const safeName = path.basename(file.originalname).replace(/[^\w.\-]+/g, '_')
    cb(null, `${Date.now()}-${safeName}`)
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

router.post('/parse', requireAuth, uploadSingle, parseResume)

export default router
