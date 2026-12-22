import AppError from '../utils/AppError.js'

export const requireApprovedOwner = (request, _response, next) => {
  if (
    request.user?.role !== 'HOSTEL_OWNER' ||
    request.user.ownerApprovalStatus !== 'APPROVED'
  ) {
    return next(new AppError('An approved owner account is required', 403))
  }

  return next()
}
