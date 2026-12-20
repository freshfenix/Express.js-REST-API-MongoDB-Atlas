import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must contain at least 2 characters'],
    maxlength: [100, 'Name must contain at most 100 characters']
  }
}, {
  collection: 'users',
  versionKey: false,
  timestamps: true
})

userSchema.index({ name: 1 })

export const MongoUser = mongoose.models.User ||
  mongoose.model('User', userSchema)
