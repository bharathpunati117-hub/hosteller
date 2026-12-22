import Hostel from '../models/Hostel.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import serializeUser from '../utils/serializeUser.js'
import { validateOwnerReapplication } from '../validators/ownerValidators.js'

export const getApplicationStatus = async (request, response) => {
  response.json({
    success: true,
    data: {
      application: serializeUser(request.user),
    },
  })
}

export const getOwnerDashboard = async (request, response) => {
  const [totalHostels, pendingHostels, approvedHostels] = await Promise.all([
    Hostel.countDocuments({ ownerId: request.user._id }),
    Hostel.countDocuments({ ownerId: request.user._id, approvalStatus: 'PENDING' }),
    Hostel.countDocuments({ ownerId: request.user._id, approvalStatus: 'APPROVED' }),
  ])

  response.json({
    success: true,
    data: {
      application: serializeUser(request.user),
      statistics: {
        totalHostels,
        pendingHostels,
        approvedHostels,
      },
    },
  })
}

export const reapplyForOwnerApproval = async (request, response) => {
  const changes = validateOwnerReapplication(request.body)
  const owner = await User.findOneAndUpdate(
    {
      _id: request.user._id,
      role: 'HOSTEL_OWNER',
      ownerApprovalStatus: 'REJECTED',
    },
    {
      $set: {
        ...changes,
        ownerApprovalStatus: 'PENDING',
        rejectionReason: null,
      },
    },
    { returnDocument: 'after', runValidators: true },
  )

  if (!owner) {
    const existingOwner = await User.exists({
      _id: request.user._id,
      role: 'HOSTEL_OWNER',
    })

    if (!existingOwner) {
      throw new AppError('Owner account not found', 404)
    }

    throw new AppError('Only rejected applications can be resubmitted', 409)
  }

  response.json({
    success: true,
    message: 'Owner application resubmitted for review',
    data: {
      application: serializeUser(owner),
    },
  })
}
