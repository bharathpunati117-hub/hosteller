import mongoose from 'mongoose'
import Hostel from '../models/Hostel.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { escapeRegex, parsePositiveInteger } from '../utils/queryHelpers.js'
import serializeHostel from '../utils/serializeHostel.js'
import { validateRejectionReason } from '../validators/ownerValidators.js'

const validStatuses = ['PENDING', 'APPROVED', 'REJECTED']

const validateHostelId = (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid hostel ID', 400)
  }
}

const listHostels = async (request, response, forcedStatus) => {
  const page = parsePositiveInteger(request.query.page, 1, 1000000)
  const limit = parsePositiveInteger(request.query.limit, 20, 100)
  const status = forcedStatus || request.query.status
  const search = typeof request.query.search === 'string' ? request.query.search.trim() : ''

  if (status !== undefined && !validStatuses.includes(status)) {
    throw new AppError('Invalid hostel approval status', 400)
  }
  if (search.length > 100) {
    throw new AppError('Search must be 100 characters or fewer', 400)
  }

  const filter = {}
  if (status) {
    filter.approvalStatus = status
  }
  if (request.query.active !== undefined) {
    if (!['true', 'false'].includes(request.query.active)) {
      throw new AppError('Active filter must be true or false', 400)
    }
    filter.isActive = request.query.active === 'true'
  }
  if (search) {
    const expression = new RegExp(escapeRegex(search), 'i')
    const matchingOwners = await User.find({
      role: 'HOSTEL_OWNER',
      $or: [{ name: expression }, { email: expression }, { phone: expression }],
    }).distinct('_id')
    filter.$or = [
      { hostelName: expression },
      { city: expression },
      { address: expression },
      { ownerId: { $in: matchingOwners } },
    ]
  }

  const [hostels, total] = await Promise.all([
    Hostel.find(filter)
      .populate('ownerId', 'name email phone ownerApprovalStatus isActive')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Hostel.countDocuments(filter),
  ])

  response.json({
    success: true,
    data: {
      hostels: hostels.map(serializeHostel),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  })
}

export const getAdminHostels = (request, response) => listHostels(request, response)
export const getPendingHostels = (request, response) =>
  listHostels(request, response, 'PENDING')

export const getAdminHostel = async (request, response) => {
  validateHostelId(request.params.id)
  const hostel = await Hostel.findById(request.params.id).populate(
    'ownerId',
    'name email phone ownerApprovalStatus isActive',
  )

  if (!hostel) {
    throw new AppError('Hostel listing not found', 404)
  }

  response.json({
    success: true,
    data: {
      hostel: serializeHostel(hostel),
    },
  })
}

const reviewHostel = (status) => async (request, response) => {
  validateHostelId(request.params.id)
  const rejectionReason =
    status === 'REJECTED' ? validateRejectionReason(request.body) : null
  const hostel = await Hostel.findOneAndUpdate(
    {
      _id: request.params.id,
      approvalStatus: 'PENDING',
    },
    {
      $set: {
        approvalStatus: status,
        rejectionReason,
        isActive: true,
      },
    },
    { returnDocument: 'after', runValidators: true },
  ).populate('ownerId', 'name email phone ownerApprovalStatus isActive')

  if (!hostel) {
    const exists = await Hostel.exists({ _id: request.params.id })
    if (!exists) {
      throw new AppError('Hostel listing not found', 404)
    }
    throw new AppError('Only pending listings can be reviewed', 409)
  }

  response.json({
    success: true,
    message: status === 'APPROVED' ? 'Hostel listing approved' : 'Hostel listing rejected',
    data: {
      hostel: serializeHostel(hostel),
    },
  })
}

export const approveHostel = reviewHostel('APPROVED')
export const rejectHostel = reviewHostel('REJECTED')

export const deactivateHostel = async (request, response) => {
  validateHostelId(request.params.id)
  const hostel = await Hostel.findOneAndUpdate(
    { _id: request.params.id, isActive: true },
    { $set: { isActive: false } },
    { returnDocument: 'after', runValidators: true },
  ).populate('ownerId', 'name email phone ownerApprovalStatus isActive')

  if (!hostel) {
    const existing = await Hostel.exists({ _id: request.params.id })
    if (!existing) {
      throw new AppError('Hostel listing not found', 404)
    }
    throw new AppError('Hostel listing is already inactive', 409)
  }

  response.json({
    success: true,
    message: 'Hostel listing deactivated',
    data: { hostel: serializeHostel(hostel) },
  })
}

export const activateHostel = async (request, response) => {
  validateHostelId(request.params.id)
  const hostel = await Hostel.findOneAndUpdate(
    {
      _id: request.params.id,
      approvalStatus: 'APPROVED',
      isActive: false,
    },
    { $set: { isActive: true } },
    { returnDocument: 'after', runValidators: true },
  ).populate('ownerId', 'name email phone ownerApprovalStatus isActive')

  if (!hostel) {
    const existing = await Hostel.exists({ _id: request.params.id })
    if (!existing) {
      throw new AppError('Hostel listing not found', 404)
    }
    throw new AppError('Only inactive approved listings can be activated', 409)
  }

  response.json({
    success: true,
    message: 'Hostel listing activated',
    data: { hostel: serializeHostel(hostel) },
  })
}

export const deleteAdminHostel = async (request, response) => {
  validateHostelId(request.params.id)
  const hostel = await Hostel.findByIdAndDelete(request.params.id)

  if (!hostel) {
    throw new AppError('Hostel listing not found', 404)
  }

  response.json({
    success: true,
    message: 'Hostel listing deleted',
  })
}
