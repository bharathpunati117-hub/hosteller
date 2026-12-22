import mongoose from 'mongoose'
import Hostel from '../models/Hostel.js'
import AppError from '../utils/AppError.js'
import { parsePositiveInteger } from '../utils/queryHelpers.js'
import serializeHostel from '../utils/serializeHostel.js'
import { validateHostelInput } from '../validators/hostelValidators.js'

const validateHostelId = (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('Invalid hostel ID', 400)
  }
}

export const getOwnerHostels = async (request, response) => {
  const page = parsePositiveInteger(request.query.page, 1, 1000000)
  const limit = parsePositiveInteger(request.query.limit, 20, 100)
  const status = request.query.status

  if (status !== undefined && !['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
    throw new AppError('Invalid hostel approval status', 400)
  }

  const filter = { ownerId: request.user._id }
  if (status) {
    filter.approvalStatus = status
  }

  const [hostels, total] = await Promise.all([
    Hostel.find(filter)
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

export const getOwnerHostel = async (request, response) => {
  validateHostelId(request.params.id)
  const hostel = await Hostel.findOne({
    _id: request.params.id,
    ownerId: request.user._id,
  })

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

export const createOwnerHostel = async (request, response) => {
  const input = validateHostelInput(request.body)
  const hostel = await Hostel.create({
    ...input,
    ownerId: request.user._id,
    approvalStatus: 'PENDING',
    isActive: true,
  })

  response.status(201).json({
    success: true,
    message: 'Hostel submitted for admin review',
    data: {
      hostel: serializeHostel(hostel),
    },
  })
}

export const updateOwnerHostel = async (request, response) => {
  validateHostelId(request.params.id)
  const input = validateHostelInput(request.body)
  const hostel = await Hostel.findOneAndUpdate(
    { _id: request.params.id, ownerId: request.user._id },
    {
      $set: {
        ...input,
        approvalStatus: 'PENDING',
        rejectionReason: null,
        isActive: true,
      },
    },
    { returnDocument: 'after', runValidators: true },
  )

  if (!hostel) {
    throw new AppError('Hostel listing not found', 404)
  }

  response.json({
    success: true,
    message: 'Hostel updated and resubmitted for admin review',
    data: {
      hostel: serializeHostel(hostel),
    },
  })
}

export const deleteOwnerHostel = async (request, response) => {
  validateHostelId(request.params.id)
  const hostel = await Hostel.findOneAndDelete({
    _id: request.params.id,
    ownerId: request.user._id,
  })

  if (!hostel) {
    throw new AppError('Hostel listing not found', 404)
  }

  response.json({
    success: true,
    message: 'Hostel listing deleted',
  })
}
