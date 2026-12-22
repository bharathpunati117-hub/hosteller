import mongoose from 'mongoose'
import Favourite from '../models/Favourite.js'
import Hostel from '../models/Hostel.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { parsePositiveInteger } from '../utils/queryHelpers.js'
import serializeHostel from '../utils/serializeHostel.js'
import serializeUser from '../utils/serializeUser.js'
import { validateProfileUpdate } from '../validators/profileValidators.js'

const getAvailableOwnerIds = () =>
  User.distinct('_id', {
    role: 'HOSTEL_OWNER',
    ownerApprovalStatus: 'APPROVED',
    isActive: true,
  })

export const getStudentDashboard = async (request, response) => {
  const ownerIds = await getAvailableOwnerIds()
  const [favourites, availableHostels] = await Promise.all([
    Favourite.countDocuments({ studentId: request.user._id }),
    Hostel.countDocuments({
      ownerId: { $in: ownerIds },
      approvalStatus: 'APPROVED',
      isActive: true,
    }),
  ])

  response.json({
    success: true,
    data: {
      student: serializeUser(request.user),
      statistics: {
        favourites,
        availableHostels,
      },
    },
  })
}

export const getStudentProfile = async (request, response) => {
  response.json({
    success: true,
    data: {
      student: serializeUser(request.user),
    },
  })
}

export const updateStudentProfile = async (request, response) => {
  const changes = validateProfileUpdate(request.body)
  const student = await User.findOneAndUpdate(
    { _id: request.user._id, role: 'STUDENT' },
    { $set: changes },
    { returnDocument: 'after', runValidators: true },
  )

  if (!student) {
    throw new AppError('Student account not found', 404)
  }

  response.json({
    success: true,
    message: 'Profile updated',
    data: {
      student: serializeUser(student),
    },
  })
}

export const getStudentFavourites = async (request, response) => {
  const page = parsePositiveInteger(request.query.page, 1, 1000000)
  const limit = parsePositiveInteger(request.query.limit, 20, 100)
  const ownerIds = await getAvailableOwnerIds()
  const hostelIds = await Hostel.distinct('_id', {
    ownerId: { $in: ownerIds },
    approvalStatus: 'APPROVED',
    isActive: true,
  })
  const filter = {
    studentId: request.user._id,
    hostelId: { $in: hostelIds },
  }
  const [favourites, total] = await Promise.all([
    Favourite.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate({
        path: 'hostelId',
        populate: { path: 'ownerId', select: 'name email phone' },
      }),
    Favourite.countDocuments(filter),
  ])

  response.json({
    success: true,
    data: {
      favourites: favourites.map((favourite) => serializeHostel(favourite.hostelId)),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  })
}

export const addStudentFavourite = async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.hostelId)) {
    throw new AppError('Invalid hostel ID', 400)
  }

  const ownerIds = await getAvailableOwnerIds()
  const hostel = await Hostel.findOne({
    _id: request.params.hostelId,
    ownerId: { $in: ownerIds },
    approvalStatus: 'APPROVED',
    isActive: true,
  })

  if (!hostel) {
    throw new AppError('Hostel listing not found', 404)
  }

  try {
    const favourite = await Favourite.create({
      studentId: request.user._id,
      hostelId: hostel._id,
    })

    response.status(201).json({
      success: true,
      message: 'Hostel added to favourites',
      data: { favouriteId: favourite._id.toString() },
    })
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Hostel is already in favourites', 409)
    }
    throw error
  }
}

export const removeStudentFavourite = async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.hostelId)) {
    throw new AppError('Invalid hostel ID', 400)
  }

  const favourite = await Favourite.findOneAndDelete({
    studentId: request.user._id,
    hostelId: request.params.hostelId,
  })

  if (!favourite) {
    throw new AppError('Favourite not found', 404)
  }

  response.json({
    success: true,
    message: 'Hostel removed from favourites',
  })
}
