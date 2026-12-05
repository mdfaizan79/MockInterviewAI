import express from 'express'
import {
  getMe,
  logout,
  requestOtp,
  updateProfile,
  verifyOtp,
} from '../controllers/authController.js'
import { requireAuth } from '../middleware/auth.js'
import { rateLimit } from '../middleware/rateLimit.js'

const router = express.Router()

const isProduction = process.env.NODE_ENV === 'production'
const requestLimit = Math.max(
  1,
  Number(process.env.AUTH_RATE_LIMIT_REQUESTS) || (isProduction ? 10 : 100),
)
const verifyLimit = Math.max(
  1,
  Number(process.env.AUTH_RATE_LIMIT_VERIFY) || (isProduction ? 30 : 300),
)

const otpRequestLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: requestLimit,
  message: 'Too many code requests. Please try again in a few minutes.',
})
const otpVerifyLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: verifyLimit,
  message: 'Too many verification attempts. Please try again in a few minutes.',
})

router.post('/request-otp', otpRequestLimiter, requestOtp)
router.post('/verify-otp', otpVerifyLimiter, verifyOtp)
router.get('/me', getMe)
router.post('/logout', logout)
router.patch('/profile', requireAuth, updateProfile)

export default router
