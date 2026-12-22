import AppError from '../utils/AppError.js'
import { validateProfileUpdate } from './profileValidators.js'

export const validateOwnerReapplication = validateProfileUpdate

export const validateRejectionReason = (body) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError('A JSON request body is required', 400)
  }

  const reason = typeof body.reason === 'string' ? body.reason.trim() : ''

  if (reason.length < 5 || reason.length > 500) {
    throw new AppError('Rejection reason must be between 5 and 500 characters', 400)
  }

  return reason
}
