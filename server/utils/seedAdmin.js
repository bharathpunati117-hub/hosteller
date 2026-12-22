import 'dotenv/config'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/database.js'
import User from '../models/User.js'

const seedAdmin = async () => {
  const name = process.env.ADMIN_NAME
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const phone = process.env.ADMIN_PHONE
  const password = process.env.ADMIN_PASSWORD

  if (!name || !email || !phone || !password) {
    throw new Error(
      'ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE and ADMIN_PASSWORD are required',
    )
  }

  if (password.length < 12) {
    throw new Error('ADMIN_PASSWORD must be at least 12 characters')
  }

  await connectDatabase()

  const existingUser = await User.findOne({ email })

  if (existingUser) {
    if (existingUser.role !== 'ADMIN') {
      throw new Error('ADMIN_EMAIL is already used by a non-admin account')
    }

    console.log('Initial admin account already exists')
    return
  }

  await User.create({
    name,
    email,
    phone,
    password,
    role: 'ADMIN',
    ownerApprovalStatus: 'NOT_APPLICABLE',
  })

  console.log(`Initial admin account created for ${email}`)
}

seedAdmin()
  .catch((error) => {
    console.error('Admin seed failed:', error.message)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect()
  })
