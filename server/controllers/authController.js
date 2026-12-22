import bcrypt from 'bcryptjs'
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto'
import EmailVerification from '../models/EmailVerification.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { createAuthToken } from '../utils/authToken.js'
import serializeUser from '../utils/serializeUser.js'
import { sendVerificationEmail } from '../services/emailService.js'
import {
  validateEmailRole,
  validateEmailVerification,
  validateLogin,
  validateRegistration,
} from '../validators/authValidators.js'

const OTP_LIFETIME_MS = 10 * 60 * 1000
const OTP_RESEND_COOLDOWN_MS = 60 * 1000
const OTP_MAX_ATTEMPTS = 5

const generateOtp = () => randomInt(0, 1_000_000).toString().padStart(6, '0')

const hashOtp = (email, role, code) => {
  const secret = process.env.JWT_SECRET
  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new AppError('Authentication is not configured', 500)
  }

  return createHmac('sha256', secret).update(`${email}:${role}:${code}`).digest('hex')
}

const startRegistration = (role) => async (request, response) => {
  const input = validateRegistration(request.body)
  if (await User.exists({ email: input.email })) {
    throw new AppError('An account with this email already exists', 409)
  }

  const existing = await EmailVerification.findOne({ email: input.email })
  if (existing && existing.role !== role) {
    throw new AppError('A registration is already pending for this email', 409)
  }
  if (existing && Date.now() - existing.lastSentAt.getTime() < OTP_RESEND_COOLDOWN_MS) {
    throw new AppError('Please wait before requesting another verification code', 429)
  }

  const code = generateOtp()
  const now = new Date()
  const passwordHash = await bcrypt.hash(input.password, 12)
  const verification = existing || new EmailVerification({ email: input.email })
  verification.name = input.name
  verification.email = input.email
  verification.phone = input.phone
  verification.passwordHash = passwordHash
  verification.role = role
  verification.otpHash = hashOtp(input.email, role, code)
  verification.attempts = 0
  verification.expiresAt = new Date(now.getTime() + OTP_LIFETIME_MS)
  verification.lastSentAt = now
  await verification.save()

  try {
    await sendVerificationEmail({ recipientEmail: input.email, otp: code })
  } catch (error) {
    await EmailVerification.deleteOne({ email: input.email })
    throw error
  }

  response.status(202).json({
    success: true,
    message: 'A verification code has been sent to your email address',
    data: {
      email: input.email,
      role,
      expiresInSeconds: OTP_LIFETIME_MS / 1000,
      resendAfterSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
    },
  })
}

export const registerStudent = startRegistration('STUDENT')
export const registerOwner = startRegistration('HOSTEL_OWNER')

export const verifyEmail = async (request, response) => {
  const { email, role, code } = validateEmailVerification(request.body)
  const verification = await EmailVerification.findOne({ email, role }).select(
    '+passwordHash +otpHash',
  )

  if (!verification || verification.expiresAt.getTime() <= Date.now()) {
    if (verification) await verification.deleteOne()
    throw new AppError('Verification code is invalid or expired', 400)
  }
  if (verification.attempts >= OTP_MAX_ATTEMPTS) {
    throw new AppError('Too many incorrect codes. Request a new code.', 429)
  }

  const expectedHash = Buffer.from(verification.otpHash, 'hex')
  const suppliedHash = Buffer.from(hashOtp(email, role, code), 'hex')
  if (!timingSafeEqual(expectedHash, suppliedHash)) {
    verification.attempts += 1
    await verification.save()
    throw new AppError(
      verification.attempts >= OTP_MAX_ATTEMPTS
        ? 'Too many incorrect codes. Request a new code.'
        : 'Verification code is invalid or expired',
      verification.attempts >= OTP_MAX_ATTEMPTS ? 429 : 400,
    )
  }

  let user
  try {
    user = await User.createWithPasswordHash(
      {
        name: verification.name,
        email: verification.email,
        phone: verification.phone,
        role: verification.role,
        ownerApprovalStatus: role === 'HOSTEL_OWNER' ? 'PENDING' : 'NOT_APPLICABLE',
      },
      verification.passwordHash,
    )
  } catch (error) {
    if (error.code === 11000) {
      await verification.deleteOne()
      throw new AppError('An account with this email already exists', 409)
    }
    throw error
  }

  await verification.deleteOne()
  response.status(201).json({
    success: true,
    message: 'Email verified and registration successful',
    data: {
      user: serializeUser(user),
      token: createAuthToken(user._id),
    },
  })
}

export const resendEmailVerification = async (request, response) => {
  const { email, role } = validateEmailRole(request.body)
  const verification = await EmailVerification.findOne({ email, role }).select('+otpHash')
  if (!verification || verification.expiresAt.getTime() <= Date.now()) {
    if (verification) await verification.deleteOne()
    throw new AppError('No active verification request was found', 404)
  }

  const resendAfter = OTP_RESEND_COOLDOWN_MS - (Date.now() - verification.lastSentAt.getTime())
  if (resendAfter > 0) {
    throw new AppError('Please wait before requesting another verification code', 429)
  }

  const code = generateOtp()
  verification.otpHash = hashOtp(email, role, code)
  verification.attempts = 0
  verification.expiresAt = new Date(Date.now() + OTP_LIFETIME_MS)
  verification.lastSentAt = new Date()
  await verification.save()

  try {
    await sendVerificationEmail({ recipientEmail: email, otp: code })
  } catch (error) {
    await verification.deleteOne()
    throw error
  }

  response.json({
    success: true,
    message: 'A new verification code has been sent',
    data: { email, expiresInSeconds: OTP_LIFETIME_MS / 1000 },
  })
}

export const login = async (request, response) => {
  const { email, password } = validateLogin(request.body)
  const user = await User.findOne({ email }).select('+password')

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401)
  }

  if (!user.isActive) {
    throw new AppError('Account is unavailable', 403)
  }

  response.json({
    success: true,
    message: 'Login successful',
    data: {
      user: serializeUser(user),
      token: createAuthToken(user._id),
    },
  })
}

export const getCurrentUser = async (request, response) => {
  response.json({
    success: true,
    data: {
      user: serializeUser(request.user),
    },
  })
}
