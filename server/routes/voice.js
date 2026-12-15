import express from 'express'
import multer from 'multer'
import { requireAuth } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'
import { aiDailyLimit } from '../middleware/aiLimit.js'
import { transcribeVoiceAnswer } from '../controllers/voiceController.js'

const router = express.Router()
router.use(requireAuth)

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024, files: 1 },
})

const transcribeLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: Math.max(1, Number(process.env.VOICE_TRANSCRIBE_RATE_LIMIT) || 30),
  keyGenerator: (req) => `user:${req.user?._id || req.ip || 'unknown'}`,
  message: 'Too many voice transcription requests. Please wait a few minutes and try again.',
})

// Multer reports an oversized upload with a generic 5 MB message. This route
// allows 12 MB, so translate the error before the global handler sees it.
const uploadError = (error, req, res, next) => {
  if (error?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      message: 'That recording is too large. Keep answers under 2 minutes.',
    })
  }
  return next(error)
}

router.post(
  '/transcribe',
  transcribeLimiter,
  // Parse first so invalid or oversized uploads do not consume AI quota.
  upload.single('audio'),
  uploadError,
  aiDailyLimit,
  transcribeVoiceAnswer,
)

export default router
