import mongoose from 'mongoose'

const favouriteSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    hostelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hostel',
      required: true,
      index: true,
    },
  },
  { timestamps: true },
)

favouriteSchema.index({ studentId: 1, hostelId: 1 }, { unique: true })

const Favourite = mongoose.model('Favourite', favouriteSchema)

export default Favourite
