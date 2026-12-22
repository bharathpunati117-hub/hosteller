import nodemailer from 'nodemailer'
import AppError from '../utils/AppError.js'

let lastTestMessage

const createVerificationMessage = (from, to, otp) => ({
  from,
  to,
  subject: 'HOSTELLER - Email Verification OTP',
  text: `Your OTP is ${otp}. It expires in 10 minutes.`,
  html: `<p>Your HOSTELLER verification code is <strong>${otp}</strong>.</p><p>It expires in 10 minutes. If you did not request this, you can ignore this email.</p>`,
})

const validateRecipientEmail = (email) => {
  if (
    typeof email !== 'string' ||
    email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    throw new AppError('A valid recipient email address is required', 400)
  }

  return email.trim().toLowerCase()
}

export const getTestVerificationCode = (recipientEmail) => {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Test verification codes are available only in the test environment')
  }

  return lastTestMessage?.message.to === recipientEmail ? lastTestMessage.otp : undefined
}

export const getTestVerificationRecipient = () => {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Test verification recipients are available only in the test environment')
  }

  return lastTestMessage?.message.to
}

export const getTestVerificationMessage = () => {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('Test verification messages are available only in the test environment')
  }

  return lastTestMessage?.message
}

export const sendVerificationEmail = async ({ recipientEmail, otp }) => {
  const to = validateRecipientEmail(recipientEmail)

  if (process.env.NODE_ENV === 'test') {
    lastTestMessage = {
      message: createVerificationMessage(
        process.env.EMAIL_FROM || 'hosteller-test@example.invalid',
        to,
        otp,
      ),
      otp,
    }
    return
  }

  const user = process.env.EMAIL_USER
  const password = process.env.EMAIL_PASS
  const from = process.env.EMAIL_FROM
  const host = process.env.SMTP_HOST || 'smtp.gmail.com'
  const port = Number(process.env.SMTP_PORT || 587)

  if (!user || !password || !from || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new AppError('Email verification is not configured', 503)
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass: password },
  })

  await transporter.sendMail(createVerificationMessage(from, to, otp))
}
