import AppError from '../utils/AppError.js'

const authorizeRoles = (...allowedRoles) => (request, _response, next) => {
  if (!request.user) {
    return next(new AppError('Authentication is required', 401))
  }

  if (!allowedRoles.includes(request.user.role)) {
    return next(new AppError('You are not authorized to access this resource', 403))
  }

  return next()
}

export default authorizeRoles
