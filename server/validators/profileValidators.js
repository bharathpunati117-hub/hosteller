import AppError from '../utils/AppError.js'

export const validateProfileUpdate = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('A JSON request body is required', 400)
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const phone = typeof body.phone === 'string' ? body.phone.trim() : ''

  if (name.length < 2 || name.length > 100) {
    throw new AppError('Name must be between 2 and 100 characters', 400)
  }

  if (phone.length > 20 || phone.replace(/\D/g, '').length < 7) {
    throw new AppError('Please enter a valid phone number', 400)
  }

  return { name, phone }
}
