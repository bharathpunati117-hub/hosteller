import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import {
  getCurrentUser,
  login,
  resendEmailVerification,
  registerOwner,
  registerStudent,
  verifyEmail,
} from '../controllers/authController.js'
import { requireAuthentication } from '../middleware/authMiddleware.js'

const router = Router()
const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many verification requests. Try again later.' },
})
const otpVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: { success: false, message: 'Too many verification attempts. Try again later.' },
})

router.post('/register/student', otpRequestLimiter, registerStudent)
router.post('/register/owner', otpRequestLimiter, registerOwner)
router.post('/verify-email', otpVerificationLimiter, verifyEmail)
router.post('/resend-email-otp', otpRequestLimiter, resendEmailVerification)
router.post('/login', login)
router.get('/me', requireAuthentication, getCurrentUser)

export default router
