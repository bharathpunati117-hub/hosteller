import jwt from 'jsonwebtoken'
import AppError from './AppError.js'

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET

  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new AppError('Authentication is not configured', 500)
  }

  return secret
}

export const createAuthToken = (userId) =>
  jwt.sign({ sub: userId.toString() }, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })

export const verifyAuthToken = (token) => {
  try {
    return jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] })
  } catch (error) {
    if (error instanceof AppError) {
      throw error
    }

    throw new AppError('Invalid or expired authentication token', 401)
  }
}
