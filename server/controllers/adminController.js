import mongoose from 'mongoose'
import Favourite from '../models/Favourite.js'
import Hostel from '../models/Hostel.js'
import User from '../models/User.js'
import AppError from '../utils/AppError.js'
import { escapeRegex, parsePositiveInteger } from '../utils/queryHelpers.js'
import serializeUser from '../utils/serializeUser.js'

export const getAdminDashboard = async (_request, response) => {
  const [
    totalStudents,
    totalOwners,
    pendingOwners,
    approvedOwners,
    totalHostels,
    pendingHostels,
    approvedHostels,
    inactiveHostels,
  ] = await Promise.all([
    User.countDocuments({ role: 'STUDENT' }),
    User.countDocuments({ role: 'HOSTEL_OWNER' }),
    User.countDocuments({ role: 'HOSTEL_OWNER', ownerApprovalStatus: 'PENDING' }),
    User.countDocuments({ role: 'HOSTEL_OWNER', ownerApprovalStatus: 'APPROVED' }),
    Hostel.countDocuments(),
    Hostel.countDocuments({ approvalStatus: 'PENDING' }),
    Hostel.countDocuments({ approvalStatus: 'APPROVED' }),
    Hostel.countDocuments({ isActive: false }),
  ])

  response.json({
    success: true,
    data: {
      statistics: {
        totalStudents,
        totalOwners,
        pendingOwners,
        approvedOwners,
        totalHostels,
        pendingHostels,
        approvedHostels,
        inactiveHostels,
      },
    },
  })
}

export const getAdminUsers = async (request, response) => {
  const page = parsePositiveInteger(request.query.page, 1, 1000000)
  const limit = parsePositiveInteger(request.query.limit, 20, 100)
  const search = typeof request.query.search === 'string' ? request.query.search.trim() : ''
  const filter = {}

  if (search.length > 100) {
    throw new AppError('Search must be 100 characters or fewer', 400)
  }
  if (request.query.role !== undefined) {
    if (!['STUDENT', 'HOSTEL_OWNER', 'ADMIN'].includes(request.query.role)) {
      throw new AppError('Invalid user role filter', 400)
    }
    filter.role = request.query.role
  }
  if (request.query.active !== undefined) {
    if (!['true', 'false'].includes(request.query.active)) {
      throw new AppError('Active filter must be true or false', 400)
    }
    filter.isActive = request.query.active === 'true'
  }
  if (search) {
    const expression = new RegExp(escapeRegex(search), 'i')
    filter.$or = [{ name: expression }, { email: expression }, { phone: expression }]
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    User.countDocuments(filter),
  ])

  response.json({
    success: true,
    data: {
      users: users.map(serializeUser),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  })
}

export const deleteAdminUser = async (request, response) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    throw new AppError('Invalid user ID', 400)
  }

  const session = await mongoose.startSession()
  let deletedUser

  try {
    await session.withTransaction(async () => {
      const user = await User.findOne({
        _id: request.params.id,
        role: { $in: ['STUDENT', 'HOSTEL_OWNER'] },
      }).session(session)

      if (!user) {
        throw new AppError('User not found or cannot be deleted', 404)
      }

      if (user.role === 'STUDENT') {
        await Favourite.deleteMany({ studentId: user._id }, { session })
      } else {
        const hostels = await Hostel.find({ ownerId: user._id }).select('_id').session(session)
        const hostelIds = hostels.map((hostel) => hostel._id)
        await Favourite.deleteMany({ hostelId: { $in: hostelIds } }, { session })
        await Hostel.deleteMany({ ownerId: user._id }, { session })
      }

      await User.deleteOne({ _id: user._id }, { session })
      deletedUser = user
    })
  } finally {
    await session.endSession()
  }

  response.json({
    success: true,
    message: 'User and related records deleted',
    data: {
      user: serializeUser(deletedUser),
    },
  })
}
