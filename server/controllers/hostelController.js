import mongoose from 'mongoose'
import Hostel from '../models/Hostel.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { escapeRegex, parsePositiveInteger } from '../utils/queryHelpers.js'
import serializeHostel from '../utils/serializeHostel.js'

const hostelTypes = ['BOYS', 'GIRLS', 'CO_ED']

const parseRent = (value, label) => {
  if (value === undefined) {
    return undefined
  }

  const amount = Number(value)
  if (!Number.isFinite(amount) || amount < 0) {
    throw new AppError(`${label} must be a non-negative number`, 400)
  }

  return amount
}

const getPublicFilter = async (query) => {
  const ownerIds = await User.distinct('_id', {
    role: 'HOSTEL_OWNER',
    ownerApprovalStatus: 'APPROVED',
    isActive: true,
  })
  const filter = {
    ownerId: { $in: ownerIds },
    approvalStatus: 'APPROVED',
    isActive: true,
  }

  if (query.city !== undefined) {
    if (typeof query.city !== 'string' || query.city.trim().length > 100) {
      throw new AppError('City filter is invalid', 400)
    }
    if (query.city.trim()) {
      filter.city = new RegExp(`^${escapeRegex(query.city.trim())}$`, 'i')
    }
  }

  if (query.search !== undefined) {
    if (typeof query.search !== 'string' || query.search.trim().length > 100) {
      throw new AppError('Search must be 100 characters or fewer', 400)
    }
    if (query.search.trim()) {
      const expression = new RegExp(escapeRegex(query.search.trim()), 'i')
      filter.$or = [
        { hostelName: expression },
        { city: expression },
        { address: expression },
        { description: expression },
      ]
    }
  }

  if (query.hostelType !== undefined) {
    if (!hostelTypes.includes(query.hostelType)) {
      throw new AppError('Invalid hostel type filter', 400)
    }
    filter.hostelType = query.hostelType
  }

  const minimumRent = parseRent(query.minRent, 'Minimum rent')
  const maximumRent = parseRent(query.maxRent, 'Maximum rent')
  if (minimumRent !== undefined && maximumRent !== undefined && minimumRent > maximumRent) {
    throw new AppError('Minimum rent cannot exceed maximum rent', 400)
  }
  if (minimumRent !== undefined || maximumRent !== undefined) {
    filter.monthlyRent = {}
    if (minimumRent !== undefined) {
      filter.monthlyRent.$gte = minimumRent
    }
    if (maximumRent !== undefined) {
      filter.monthlyRent.$lte = maximumRent
    }
  }

  if (query.foodAvailable !== undefined) {
    if (!['true', 'false'].includes(query.foodAvailable)) {
      throw new AppError('Food availability filter must be true or false', 400)
    }
    filter.foodAvailable = query.foodAvailable === 'true'
  }

  if (query.amenities !== undefined) {
    if (typeof query.amenities !== 'string' || query.amenities.length > 1000) {
      throw new AppError('Amenities filter is invalid', 400)
    }
    const amenities = query.amenities
      .split(',')
      .map((amenity) => amenity.trim())
      .filter(Boolean)

    if (amenities.length > 30) {
      throw new AppError('You can filter by up to 30 amenities', 400)
    }
    if (amenities.length) {
      filter.amenities = { $all: amenities }
    }
  }

  return filter
}

export const getPublicHostels = async (request, response) => {
  const page = parsePositiveInteger(request.query.page, 1, 1000000)
  const limit = parsePositiveInteger(request.query.limit, 20, 100)
  const filter = await getPublicFilter(request.query)

  const [hostels, total] = await Promise.all([
    Hostel.find(filter)
      .populate('ownerId', 'name email phone')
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

export const getPublicHostel = async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    throw new AppError('Invalid hostel ID', 400)
  }

  const hostel = await Hostel.findOne({
    _id: request.params.id,
    approvalStatus: 'APPROVED',
    isActive: true,
  }).populate({
    path: 'ownerId',
    select: 'name email phone',
    match: {
      role: 'HOSTEL_OWNER',
      ownerApprovalStatus: 'APPROVED',
      isActive: true,
    },
  })

  if (!hostel || !hostel.ownerId) {
    throw new AppError('Hostel listing not found', 404)
  }

  response.json({
    success: true,
    data: {
      hostel: serializeHostel(hostel),
    },
  })
}
