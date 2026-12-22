import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email address'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      maxlength: 20,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 8,
      select: false,
    },
    role: {
      type: String,
      enum: ['STUDENT', 'HOSTEL_OWNER', 'ADMIN'],
      required: true,
    },
    ownerApprovalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED', 'NOT_APPLICABLE'],
      default: 'NOT_APPLICABLE',
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
)

userSchema.index({ role: 1, ownerApprovalStatus: 1 })

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) {
    if (this.$locals.passwordAlreadyHashed) {
      this.$locals.passwordAlreadyHashed = false
      return
    }

    this.password = await bcrypt.hash(this.password, 12)
  }
})

userSchema.statics.createWithPasswordHash = async function createWithPasswordHash(
  userData,
  passwordHash,
) {
  const user = new this(userData)
  user.password = passwordHash
  user.$locals.passwordAlreadyHashed = true
  await user.save()
  return user
}

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password)
}

const User = mongoose.model('User', userSchema)

export default User
