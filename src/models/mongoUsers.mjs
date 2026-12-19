import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  name: { type: String, required: true, trim: true }
}, {
  collection: 'users',
  versionKey: false
})

export const MongoUser = mongoose.models.User ||
  mongoose.model('User', userSchema)
