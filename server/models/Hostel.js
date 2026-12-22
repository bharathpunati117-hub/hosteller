import mongoose from 'mongoose'

const roomTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    rent: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false },
)

const hostelSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    hostelName: {
      type: String,
      required: [true, 'Hostel name is required'],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 2000,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      maxlength: 100,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
      maxlength: 500,
    },
    locationUrl: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    hostelType: {
      type: String,
      enum: ['BOYS', 'GIRLS', 'CO_ED'],
      required: true,
    },
    monthlyRent: {
      type: Number,
      required: [true, 'Monthly rent is required'],
      min: 0,
    },
    roomTypes: {
      type: [roomTypeSchema],
      default: [],
    },
    availableBeds: {
      type: Number,
      required: [true, 'Available beds is required'],
      min: 0,
    },
    amenities: {
      type: [String],
      default: [],
    },
    foodAvailable: {
      type: Boolean,
      default: false,
    },
    contactNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
      maxlength: 20,
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (images) => images.length <= 10,
        message: 'A hostel can have at most 10 images',
      },
    },
    approvalStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      index: true,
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
      index: true,
    },
  },
  { timestamps: true },
)

hostelSchema.index({ city: 1, approvalStatus: 1, isActive: 1 })
hostelSchema.index({ monthlyRent: 1, hostelType: 1 })
hostelSchema.index({ hostelName: 'text', city: 'text', address: 'text' })

const Hostel = mongoose.model('Hostel', hostelSchema)

export default Hostel
