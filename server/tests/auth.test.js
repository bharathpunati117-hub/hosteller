import 'dotenv/config'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, test } from 'node:test'
import request from 'supertest'
import mongoose from 'mongoose'
import app from '../app.js'
import { connectDatabase } from '../config/database.js'
import Hostel from '../models/Hostel.js'
import EmailVerification from '../models/EmailVerification.js'
import User from '../models/User.js'
import authorizeRoles from '../middleware/authorizeRoles.js'
import { createAuthToken, verifyAuthToken } from '../utils/authToken.js'
import {
  getTestVerificationCode,
  getTestVerificationMessage,
  getTestVerificationRecipient,
  sendVerificationEmail,
} from '../services/emailService.js'
import { validateRegistration } from '../validators/authValidators.js'

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'local-test-secret-with-at-least-32-characters'

const emailPrefix = `hosteller-test-${randomUUID()}`
const testEmails = [
  `${emailPrefix}-student@example.com`,
  `${emailPrefix}-owner@example.com`,
  `${emailPrefix}-admin@example.com`,
  `${emailPrefix}-pending-owner@example.com`,
  `${emailPrefix}-attempt-limit@example.com`,
  `${emailPrefix}-recipient-one@example.com`,
  `${emailPrefix}-recipient-two@example.com`,
]
const testHostelIds = []

before(async () => {
  await connectDatabase()
})

after(async () => {
  try {
    if (mongoose.connection.readyState === 1) {
      await Hostel.deleteMany({ _id: { $in: testHostelIds } })
      await User.deleteMany({ email: { $in: testEmails } })
      await EmailVerification.deleteMany({ email: { $in: testEmails } })
    }
  } finally {
    await mongoose.disconnect()
  }
})

test('student registration ignores requested role and supports login and /me', async () => {
  const email = testEmails[0]
  const registration = await request(app)
    .post('/api/auth/register/student')
    .send({
      name: 'Test Student',
      email,
      phone: '1234567890',
      password: 'student-test-password',
      role: 'ADMIN',
    })

  assert.equal(registration.status, 202)
  assert.equal(registration.body.data.email, email)
  assert.equal(registration.body.data.expiresInSeconds, 600)
  assert.equal(registration.body.data.code, undefined)
  assert.equal(await User.findOne({ email }), null)

  const code = getTestVerificationCode(email)
  assert.match(code, /^\d{6}$/)
  const invalidCode = code === '000000' ? '000001' : '000000'
  const invalidVerification = await request(app)
    .post('/api/auth/verify-email')
    .send({ email, role: 'STUDENT', code: invalidCode })
  assert.equal(invalidVerification.status, 400)

  const cooldown = await request(app)
    .post('/api/auth/resend-email-otp')
    .send({ email, role: 'STUDENT' })
  assert.equal(cooldown.status, 429)

  const verifiedRegistration = await request(app)
    .post('/api/auth/verify-email')
    .send({ email, role: 'STUDENT', code })
  assert.equal(verifiedRegistration.status, 201)
  assert.equal(verifiedRegistration.body.data.user.role, 'STUDENT')
  assert.equal(verifiedRegistration.body.data.user.ownerApprovalStatus, 'NOT_APPLICABLE')
  assert.equal('password' in verifiedRegistration.body.data.user, false)
  assert.equal(typeof verifiedRegistration.body.data.token, 'string')

  const storedUser = await User.findOne({ email }).select('+password')
  assert.notEqual(storedUser.password, 'student-test-password')
  assert.equal(await storedUser.comparePassword('student-test-password'), true)

  const profile = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${verifiedRegistration.body.data.token}`)
  assert.equal(profile.status, 200)
  assert.equal(profile.body.data.user.email, email)
  assert.equal('password' in profile.body.data.user, false)

  const login = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'student-test-password' })
  assert.equal(login.status, 200)

  const invalidLogin = await request(app)
    .post('/api/auth/login')
    .send({ email, password: 'incorrect-password' })
  assert.equal(invalidLogin.status, 401)

  const duplicate = await request(app)
    .post('/api/auth/register/student')
    .send({
      name: 'Test Student',
      email,
      phone: '1234567890',
      password: 'student-test-password',
    })
  assert.equal(duplicate.status, 409)
})

test('email OTP rejects verification after five incorrect attempts', async () => {
  const email = testEmails[4]
  const registration = await request(app)
    .post('/api/auth/register/student')
    .send({
      name: 'Attempt Limit Student',
      email,
      phone: '1234567890',
      password: 'student-test-password',
    })
  assert.equal(registration.status, 202)

  const correctCode = getTestVerificationCode(email)
  const incorrectCode = correctCode === '000000' ? '000001' : '000000'
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const response = await request(app)
      .post('/api/auth/verify-email')
      .send({ email, role: 'STUDENT', code: incorrectCode })
    assert.equal(response.status, attempt === 5 ? 429 : 400)
  }

  const correctAfterLimit = await request(app)
    .post('/api/auth/verify-email')
    .send({ email, role: 'STUDENT', code: correctCode })
  assert.equal(correctAfterLimit.status, 429)
})

test('registration sends each OTP to the email address submitted by that user', async () => {
  const registrations = [
    { email: testEmails[5], role: 'STUDENT', route: '/api/auth/register/student' },
    { email: testEmails[6], role: 'HOSTEL_OWNER', route: '/api/auth/register/owner' },
  ]
  const previousEmailUser = process.env.EMAIL_USER
  const previousEmailFrom = process.env.EMAIL_FROM
  process.env.EMAIL_USER = 'smtp-auth@example.invalid'
  process.env.EMAIL_FROM = 'hosteller-sender@example.invalid'

  try {
    for (const { email, route } of registrations) {
      const response = await request(app)
        .post(route)
        .send({
          name: 'Recipient Test User',
          email,
          phone: '1234567890',
          password: 'recipient-test-password',
        })

      assert.equal(response.status, 202)
      assert.equal(getTestVerificationRecipient(), email)
      assert.equal(getTestVerificationMessage().to, email)
      assert.equal(getTestVerificationMessage().from, 'hosteller-sender@example.invalid')
      assert.notEqual(getTestVerificationMessage().to, process.env.EMAIL_USER)
      assert.match(getTestVerificationCode(email), /^\d{6}$/)
      assert.equal(response.body.data.code, undefined)
    }
  } finally {
    if (previousEmailUser === undefined) delete process.env.EMAIL_USER
    else process.env.EMAIL_USER = previousEmailUser
    if (previousEmailFrom === undefined) delete process.env.EMAIL_FROM
    else process.env.EMAIL_FROM = previousEmailFrom
  }
})

test('email delivery rejects missing and invalid recipient addresses', async () => {
  await assert.rejects(
    sendVerificationEmail({ recipientEmail: '', otp: '123456' }),
    { statusCode: 400 },
  )
  await assert.rejects(
    sendVerificationEmail({ recipientEmail: 'not-an-email', otp: '123456' }),
    { statusCode: 400 },
  )
})

test('owner registration starts pending and public registration cannot set an admin role', async () => {
  const registration = await request(app)
    .post('/api/auth/register/owner')
    .send({
      name: 'Test Owner',
      email: testEmails[1],
      phone: '1234567890',
      password: 'owner-test-password',
      role: 'ADMIN',
    })

  assert.equal(registration.status, 202)
  assert.equal(await User.findOne({ email: testEmails[1] }), null)
  const verifiedRegistration = await request(app)
    .post('/api/auth/verify-email')
    .send({
      email: testEmails[1],
      role: 'HOSTEL_OWNER',
      code: getTestVerificationCode(testEmails[1]),
    })
  assert.equal(verifiedRegistration.status, 201)
  assert.equal(verifiedRegistration.body.data.user.role, 'HOSTEL_OWNER')
  assert.equal(verifiedRegistration.body.data.user.ownerApprovalStatus, 'PENDING')
  assert.equal('password' in verifiedRegistration.body.data.user, false)

  const ownerToken = verifiedRegistration.body.data.token
  const status = await request(app)
    .get('/api/owner/application-status')
    .set('Authorization', `Bearer ${ownerToken}`)
  assert.equal(status.status, 200)
  assert.equal(status.body.data.application.ownerApprovalStatus, 'PENDING')

  const admin = await User.create({
    name: 'Test Admin',
    email: testEmails[2],
    phone: '1234567890',
    password: 'test-admin-password',
    role: 'ADMIN',
  })
  const adminToken = createAuthToken(admin._id)

  const pendingOwners = await request(app)
    .get('/api/admin/owners/pending?limit=5')
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(pendingOwners.status, 200)
  assert.ok(pendingOwners.body.data.owners.some((owner) => owner.id === verifiedRegistration.body.data.user.id))

  const invalidRejection = await request(app)
    .patch(`/api/admin/owners/${verifiedRegistration.body.data.user.id}/reject`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ reason: 'No' })
  assert.equal(invalidRejection.status, 400)

  const rejected = await request(app)
    .patch(`/api/admin/owners/${verifiedRegistration.body.data.user.id}/reject`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ reason: 'Please provide proof of property ownership.' })
  assert.equal(rejected.status, 200)
  assert.equal(rejected.body.data.owner.ownerApprovalStatus, 'REJECTED')

  const rejectedStatus = await request(app)
    .get('/api/owner/application-status')
    .set('Authorization', `Bearer ${ownerToken}`)
  assert.equal(rejectedStatus.body.data.application.rejectionReason, 'Please provide proof of property ownership.')

  const pendingReapply = await request(app)
    .post('/api/owner/application/reapply')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ name: 'Updated Test Owner', phone: '0987654321' })
  assert.equal(pendingReapply.status, 200)
  assert.equal(pendingReapply.body.data.application.ownerApprovalStatus, 'PENDING')
  assert.equal(pendingReapply.body.data.application.rejectionReason, null)

  const adminWithoutApproval = await request(app)
    .get('/api/admin/owners')
    .set('Authorization', `Bearer ${ownerToken}`)
  assert.equal(adminWithoutApproval.status, 403)

  const approved = await request(app)
    .patch(`/api/admin/owners/${verifiedRegistration.body.data.user.id}/approve`)
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(approved.status, 200)
  assert.equal(approved.body.data.owner.ownerApprovalStatus, 'APPROVED')

  const ownerDashboard = await request(app)
    .get('/api/owner/dashboard')
    .set('Authorization', `Bearer ${ownerToken}`)
  assert.equal(ownerDashboard.status, 200)
  assert.equal(ownerDashboard.body.data.statistics.totalHostels, 0)

  const approvedOwners = await request(app)
    .get('/api/admin/owners?status=APPROVED&search=Updated%20Test%20Owner')
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(approvedOwners.status, 200)
  assert.equal(approvedOwners.body.data.pagination.total, 1)

  const invalidOwnerId = await request(app)
    .get('/api/admin/owners/not-an-id')
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(invalidOwnerId.status, 400)
})

test('authentication rejects missing or invalid tokens', async () => {
  const missing = await request(app).get('/api/auth/me')
  assert.equal(missing.status, 401)

  const invalid = await request(app)
    .get('/api/auth/me')
    .set('Authorization', 'Bearer invalid-token')
  assert.equal(invalid.status, 401)
})

test('hostel listings follow owner and admin approval rules before becoming public', async () => {
  const owner = await User.findOne({ email: testEmails[1] })
  const admin = await User.findOne({ email: testEmails[2] })
  assert.ok(owner)
  assert.ok(admin)
  const ownerToken = createAuthToken(owner._id)
  const adminToken = createAuthToken(admin._id)
  const hostelName = `Test Lodge ${randomUUID()}`
  const city = `Test City ${randomUUID()}`
  const payload = {
    hostelName,
    description: 'A test listing that is created and removed by the integration suite.',
    city,
    address: '1 Test Avenue',
    locationUrl: 'https://maps.google.com/?q=test',
    hostelType: 'CO_ED',
    monthlyRent: 1000,
    roomTypes: [{ name: 'Single', rent: 1200 }],
    availableBeds: 4,
    amenities: ['Wi-Fi', 'Laundry'],
    foodAvailable: true,
    contactNumber: '1234567890',
    images: ['https://images.example.com/test-hostel.jpg'],
    approvalStatus: 'APPROVED',
    isActive: false,
  }

  const pendingOwnerRegistration = await request(app)
    .post('/api/auth/register/owner')
    .send({
      name: 'Pending Listing Owner',
      email: testEmails[3],
      phone: '1234567890',
      password: 'pending-owner-password',
    })
  assert.equal(pendingOwnerRegistration.status, 202)
  const pendingOwnerVerified = await request(app)
    .post('/api/auth/verify-email')
    .send({
      email: testEmails[3],
      role: 'HOSTEL_OWNER',
      code: getTestVerificationCode(testEmails[3]),
    })
  assert.equal(pendingOwnerVerified.status, 201)

  const pendingOwnerListing = await Hostel.create({
    ...payload,
    hostelName: 'Another Owner Private Listing',
    city: 'Private Test City',
    ownerId: pendingOwnerVerified.body.data.user.id,
    approvalStatus: 'PENDING',
  })
  testHostelIds.push(pendingOwnerListing._id)

  const forbiddenCreate = await request(app)
    .post('/api/owner/hostels')
    .set('Authorization', `Bearer ${pendingOwnerVerified.body.data.token}`)
    .send(payload)
  assert.equal(forbiddenCreate.status, 403)

  const created = await request(app)
    .post('/api/owner/hostels')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send(payload)
  assert.equal(created.status, 201)
  assert.equal(created.body.data.hostel.approvalStatus, 'PENDING')
  assert.equal(created.body.data.hostel.isActive, true)
  assert.equal(created.body.data.hostel.ownerId, owner._id.toString())
  const hostelId = created.body.data.hostel.id
  testHostelIds.push(hostelId)

  const unapprovedPublicList = await request(app).get(
    `/api/hostels?search=${encodeURIComponent(hostelName)}`,
  )
  assert.equal(unapprovedPublicList.body.data.pagination.total, 0)
  const unapprovedPublicDetails = await request(app).get(`/api/hostels/${hostelId}`)
  assert.equal(unapprovedPublicDetails.status, 404)

  const otherOwnerListing = await request(app)
    .get(`/api/owner/hostels/${pendingOwnerListing._id}`)
    .set('Authorization', `Bearer ${ownerToken}`)
  assert.equal(otherOwnerListing.status, 404)

  const reject = await request(app)
    .patch(`/api/admin/hostels/${hostelId}/reject`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ reason: 'Please update the property address.' })
  assert.equal(reject.status, 200)
  assert.equal(reject.body.data.hostel.approvalStatus, 'REJECTED')

  const ownerListing = await request(app)
    .get('/api/owner/hostels?status=REJECTED')
    .set('Authorization', `Bearer ${ownerToken}`)
  assert.ok(ownerListing.body.data.hostels.some((hostel) => hostel.id === hostelId))

  const updated = await request(app)
    .put(`/api/owner/hostels/${hostelId}`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ ...payload, address: '2 Updated Test Avenue' })
  assert.equal(updated.status, 200)
  assert.equal(updated.body.data.hostel.approvalStatus, 'PENDING')
  assert.equal(updated.body.data.hostel.rejectionReason, null)

  const approve = await request(app)
    .patch(`/api/admin/hostels/${hostelId}/approve`)
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(approve.status, 200)
  assert.equal(approve.body.data.hostel.approvalStatus, 'APPROVED')

  const publicDetails = await request(app).get(`/api/hostels/${hostelId}`)
  assert.equal(publicDetails.status, 200)
  assert.equal(publicDetails.body.data.hostel.owner.email, owner.email)

  const filtered = await request(app).get(
    `/api/hostels?city=${encodeURIComponent(city)}&minRent=900&maxRent=1100&hostelType=CO_ED&foodAvailable=true&amenities=Wi-Fi,Laundry`,
  )
  assert.ok(filtered.body.data.hostels.some((hostel) => hostel.id === hostelId))

  const deactivated = await request(app)
    .patch(`/api/admin/hostels/${hostelId}/deactivate`)
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(deactivated.status, 200)
  assert.equal((await request(app).get(`/api/hostels/${hostelId}`)).status, 404)

  const activated = await request(app)
    .patch(`/api/admin/hostels/${hostelId}/activate`)
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(activated.status, 200)
  assert.equal((await request(app).get(`/api/hostels/${hostelId}`)).status, 200)

  const ownerDelete = await request(app)
    .delete(`/api/owner/hostels/${hostelId}`)
    .set('Authorization', `Bearer ${ownerToken}`)
  assert.equal(ownerDelete.status, 200)
  assert.equal((await request(app).get(`/api/hostels/${hostelId}`)).status, 404)
})

test('students can manage favourites and update only their own profile fields', async () => {
  const student = await User.findOne({ email: testEmails[0] })
  const owner = await User.findOne({ email: testEmails[1] })
  const pendingOwner = await User.findOne({ email: testEmails[3] })
  assert.ok(student)
  assert.ok(owner)
  assert.ok(pendingOwner)
  const studentToken = createAuthToken(student._id)
  const ownerToken = createAuthToken(owner._id)
  const hostel = await Hostel.create({
    ownerId: owner._id,
    hostelName: `Favourite Test ${randomUUID()}`,
    description: 'Approved listing used to test student favourites.',
    city: 'Favourite Test City',
    address: '4 Favourites Lane',
    hostelType: 'GIRLS',
    monthlyRent: 850,
    roomTypes: [{ name: 'Shared', rent: 850 }],
    availableBeds: 3,
    amenities: ['Wi-Fi'],
    foodAvailable: false,
    contactNumber: '1234567890',
    images: ['https://images.example.com/favourite-hostel.jpg'],
    approvalStatus: 'APPROVED',
    isActive: true,
  })
  testHostelIds.push(hostel._id)

  const added = await request(app)
    .post(`/api/student/favourites/${hostel._id}`)
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(added.status, 201)

  const duplicate = await request(app)
    .post(`/api/student/favourites/${hostel._id}`)
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(duplicate.status, 409)

  const favourites = await request(app)
    .get('/api/student/favourites?limit=5')
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(favourites.status, 200)
  assert.ok(favourites.body.data.favourites.some((item) => item.id === hostel._id.toString()))

  const dashboard = await request(app)
    .get('/api/student/dashboard')
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(dashboard.body.data.statistics.favourites, 1)

  const nonStudent = await request(app)
    .post(`/api/student/favourites/${hostel._id}`)
    .set('Authorization', `Bearer ${ownerToken}`)
  assert.equal(nonStudent.status, 403)

  const updatedProfile = await request(app)
    .put('/api/student/profile')
    .set('Authorization', `Bearer ${studentToken}`)
    .send({
      name: 'Updated Test Student',
      phone: '0987654321',
      role: 'ADMIN',
      email: 'attacker@example.com',
      isActive: false,
    })
  assert.equal(updatedProfile.status, 200)
  assert.equal(updatedProfile.body.data.student.role, 'STUDENT')
  assert.equal(updatedProfile.body.data.student.email, student.email)
  assert.equal(updatedProfile.body.data.student.isActive, true)

  const removed = await request(app)
    .delete(`/api/student/favourites/${hostel._id}`)
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(removed.status, 200)
  const duplicateRemoval = await request(app)
    .delete(`/api/student/favourites/${hostel._id}`)
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(duplicateRemoval.status, 404)

  const pendingHostel = await Hostel.create({
    ownerId: pendingOwner._id,
    hostelName: `Pending Favourite ${randomUUID()}`,
    description: 'Pending listing must not be favourited.',
    city: 'Favourite Test City',
    address: '5 Favourites Lane',
    hostelType: 'BOYS',
    monthlyRent: 700,
    roomTypes: [{ name: 'Shared', rent: 700 }],
    availableBeds: 2,
    contactNumber: '1234567890',
    approvalStatus: 'PENDING',
  })
  testHostelIds.push(pendingHostel._id)
  const pendingFavourite = await request(app)
    .post(`/api/student/favourites/${pendingHostel._id}`)
    .set('Authorization', `Bearer ${studentToken}`)
  assert.equal(pendingFavourite.status, 404)
})

test('admin dashboard and user management protect admin accounts', async () => {
  const admin = await User.findOne({ email: testEmails[2] })
  const student = await User.findOne({ email: testEmails[0] })
  assert.ok(admin)
  assert.ok(student)
  const adminToken = createAuthToken(admin._id)

  const dashboard = await request(app)
    .get('/api/admin/dashboard')
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(dashboard.status, 200)
  assert.ok('totalStudents' in dashboard.body.data.statistics)
  assert.ok('pendingHostels' in dashboard.body.data.statistics)

  const users = await request(app)
    .get('/api/admin/users?role=STUDENT&search=Updated%20Test%20Student')
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(users.status, 200)
  assert.ok(users.body.data.users.every((user) => user.role === 'STUDENT'))
  assert.equal('password' in users.body.data.users[0], false)

  const deleteAdmin = await request(app)
    .delete(`/api/admin/users/${admin._id}`)
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(deleteAdmin.status, 404)

  const deleteStudent = await request(app)
    .delete(`/api/admin/users/${student._id}`)
    .set('Authorization', `Bearer ${adminToken}`)
  assert.equal(deleteStudent.status, 200)
  assert.equal(await User.findById(student._id), null)
})

test('registration validation discards untrusted role input', () => {
  const input = validateRegistration({
    name: 'Student Example',
    email: ' Student@Example.com ',
    phone: '1234567890',
    password: 'valid-password',
    role: 'ADMIN',
  })

  assert.equal(input.email, 'student@example.com')
  assert.equal('role' in input, false)
})

test('role authorization returns 401 without a user and 403 for the wrong role', async () => {
  const invoke = async (user) => {
    let error
    await authorizeRoles('ADMIN')({ user }, {}, (nextError) => {
      error = nextError
    })
    return error
  }

  assert.equal((await invoke(undefined)).statusCode, 401)
  assert.equal((await invoke({ role: 'STUDENT' })).statusCode, 403)
  assert.equal(await invoke({ role: 'ADMIN' }), undefined)
})

test('JWT verification rejects tampered tokens', () => {
  assert.throws(() => verifyAuthToken('not-a-valid-token'), { statusCode: 401 })
})
