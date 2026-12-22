import mongoose from 'mongoose'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { escapeRegex, parsePositiveInteger } from '../utils/queryHelpers.js'
import serializeUser from '../utils/serializeUser.js'
import { validateRejectionReason } from '../validators/ownerValidators.js'

const listOwners = async (request, response, forcedStatus) => {
  const page = parsePositiveInteger(request.query.page, 1, 1000000)
  const limit = parsePositiveInteger(request.query.limit, 20, 100)
  const status = forcedStatus || request.query.status
  const search = typeof request.query.search === 'string' ? request.query.search.trim() : ''

  if (search.length > 100) {
    throw new AppError('Search must be 100 characters or fewer', 400)
  }

  if (
    status !== undefined &&
    !['PENDING', 'APPROVED', 'REJECTED'].includes(status)
  ) {
    throw new AppError('Invalid owner approval status', 400)
  }

  const filter = { role: 'HOSTEL_OWNER' }
  if (status) {
    filter.ownerApprovalStatus = status
  }
  if (search) {
    const expression = new RegExp(escapeRegex(search), 'i')
    filter.$or = [{ name: expression }, { email: expression }, { phone: expression }]
  }

  const [owners, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ])

  response.json({
    success: true,
    data: {
      owners: owners.map(serializeUser),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  })
}

export const getOwners = (request, response) => listOwners(request, response)
export const getPendingOwners = (request, response) =>
  listOwners(request, response, 'PENDING')

export const getOwnerById = async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    throw new AppError('Invalid owner ID', 400)
  }

  const owner = await User.findOne({
    _id: request.params.id,
    role: 'HOSTEL_OWNER',
  })

  if (!owner) {
    throw new AppError('Owner not found', 404)
  }

  response.json({
    success: true,
    data: {
      owner: serializeUser(owner),
    },
  })
}

const reviewOwner = (status) => async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    throw new AppError('Invalid owner ID', 400)
  }

  const rejectionReason =
    status === 'REJECTED' ? validateRejectionReason(request.body) : null
  const owner = await User.findOneAndUpdate(
    {
      _id: request.params.id,
      role: 'HOSTEL_OWNER',
      ownerApprovalStatus: 'PENDING',
    },
    {
      $set: {
        ownerApprovalStatus: status,
        rejectionReason,
      },
    },
    { returnDocument: 'after', runValidators: true },
  )

  if (!owner) {
    const existingOwner = await User.exists({
      _id: request.params.id,
      role: 'HOSTEL_OWNER',
    })

    if (!existingOwner) {
      throw new AppError('Owner not found', 404)
    }

    throw new AppError('Only pending applications can be reviewed', 409)
  }

  response.json({
    success: true,
    message: status === 'APPROVED' ? 'Owner approved' : 'Owner application rejected',
    data: {
      owner: serializeUser(owner),
    },
  })
}

export const approveOwner = reviewOwner('APPROVED')
export const rejectOwner = reviewOwner('REJECTED')
