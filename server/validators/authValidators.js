import AppError from '../utils/AppError.js'

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

const requiredString = (value, label) => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError(`${label} is required`, 400)
  }

  return value.trim()
}

const validateEmail = (value) => {
  const email = requiredString(value, 'Email').toLowerCase()

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError('Please enter a valid email address', 400)
  }

  return email
}

const validatePassword = (value) => {
  if (typeof value !== 'string' || value.length < 8) {
    throw new AppError('Password must be at least 8 characters', 400)
  }

  if (Buffer.byteLength(value, 'utf8') > 72) {
    throw new AppError('Password cannot exceed 72 bytes', 400)
  }

  return value
}

export const validateRegistration = (body) => {
  if (!isObject(body)) {
    throw new AppError('A JSON request body is required', 400)
  }

  const name = requiredString(body.name, 'Name')
  const phone = requiredString(body.phone, 'Phone number')

  if (name.length < 2 || name.length > 100) {
    throw new AppError('Name must be between 2 and 100 characters', 400)
  }

  if (phone.length > 20 || phone.replace(/\D/g, '').length < 7) {
    throw new AppError('Please enter a valid phone number', 400)
  }

  return {
    name,
    email: validateEmail(body.email),
    phone,
    password: validatePassword(body.password),
  }
}

export const validateLogin = (body) => {
  if (!isObject(body)) {
    throw new AppError('A JSON request body is required', 400)
  }

  if (typeof body.password !== 'string' || body.password.length === 0) {
    throw new AppError('Password is required', 400)
  }

  const password = body.password

  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new AppError('Invalid email or password', 401)
  }

  return {
    email: validateEmail(body.email),
    password,
  }
}

export const validateEmailVerification = (body) => {
  if (!isObject(body)) {
    throw new AppError('A JSON request body is required', 400)
  }

  const { email, role } = body
  if (!['STUDENT', 'HOSTEL_OWNER'].includes(role)) {
    throw new AppError('A valid account role is required', 400)
  }

  if (typeof body.code !== 'string' || !/^\d{6}$/.test(body.code)) {
    throw new AppError('Enter the six-digit verification code', 400)
  }

  return {
    email: validateEmail(email),
    role,
    code: body.code,
  }
}

export const validateEmailRole = (body) => {
  if (!isObject(body)) {
    throw new AppError('A JSON request body is required', 400)
  }

  const { role } = body
  if (!['STUDENT', 'HOSTEL_OWNER'].includes(role)) {
    throw new AppError('A valid account role is required', 400)
  }

  return { email: validateEmail(body.email), role }
}
