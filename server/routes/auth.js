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

const otpRequestLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: 'Too many code requests. Please try again in a few minutes.',
})
const otpVerifyLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  message: 'Too many verification attempts. Please try again in a few minutes.',
})

router.post('/request-otp', otpRequestLimiter, requestOtp)
router.post('/verify-otp', otpVerifyLimiter, verifyOtp)
router.get('/me', getMe)
router.post('/logout', logout)
router.patch('/profile', requireAuth, updateProfile)

export default router
