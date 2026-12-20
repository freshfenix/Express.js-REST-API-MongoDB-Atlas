import 'dotenv/config'
import mongoose from 'mongoose'

export const getMongoUri = () =>
  process.env.MONGODB_URI || process.env.MONGO_URI || ''

export const isMongoConnected = () =>
  mongoose.connection.readyState === 1

export const getStorageMode = () => {
  const configured = process.env.STORAGE_MODE?.trim().toLowerCase()
  if (configured === 'memory') return 'memory'
  if (configured === 'mongo') return 'mongo'
  return getMongoUri() ? 'mongo' : 'memory'
}

export const shouldUseMongoStorage = () =>
  getStorageMode() === 'mongo'

export const isMongoStorageAvailable = () =>
  shouldUseMongoStorage() && isMongoConnected()

export const connectDatabase = async () => {
  const uri = getMongoUri()

  if (!uri) {
    return null
  }

  if (isMongoConnected()) {
    return mongoose.connection
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000
  })

  return mongoose.connection
}

export const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}

export const connectDB = connectDatabase
