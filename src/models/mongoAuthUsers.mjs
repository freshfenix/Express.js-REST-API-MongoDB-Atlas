import mongoose from 'mongoose'

const authUserSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email format']
  },
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 100
  },
  salt: { type: String, required: true, minlength: 32, maxlength: 32 },
  passwordHash: { type: String, required: true }
}, {
  collection: 'auth_users',
  versionKey: false,
  timestamps: true
})

authUserSchema.index({ email: 1 }, { unique: true })

export const MongoAuthUser = mongoose.models.AuthUser ||
  mongoose.model('AuthUser', authUserSchema)
