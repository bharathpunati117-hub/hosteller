import mongoose from 'mongoose'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { verifyAuthToken } from '../utils/authToken.js'

export const requireAuthentication = async (request, _response, next) => {
  const authorization = request.get('authorization') || ''
  const [scheme, token, ...extraParts] = authorization.split(' ')

  if (scheme !== 'Bearer' || !token || extraParts.length > 0) {
    return next(new AppError('Authentication is required', 401))
  }

  try {
    const payload = verifyAuthToken(token)

    if (typeof payload.sub !== 'string' || !mongoose.isValidObjectId(payload.sub)) {
      return next(new AppError('Invalid or expired authentication token', 401))
    }

    const user = await User.findById(payload.sub)

    if (!user || !user.isActive) {
      return next(new AppError('Account is unavailable', 401))
    }

    request.user = user
    return next()
  } catch (error) {
    return next(error)
  }
}
