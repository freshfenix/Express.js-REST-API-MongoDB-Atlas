import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { shouldUseMongoStorage } from './database.mjs'
import { MongoAuthUser } from './mongoAuthUsers.mjs'

const scrypt = promisify(scryptCallback)
const passwordLength = 64
const authUsers = new Map()

export const createAuthUser = async ({ email, name, password }) => {
  const normalizedEmail = email.toLowerCase()
  const salt = randomBytes(16)
  const passwordHash = await scrypt(password, salt, passwordLength)
  const user = {
    _id: randomUUID(),
    email: normalizedEmail,
    name,
    salt: salt.toString('hex'),
    passwordHash: passwordHash.toString('hex')
  }

  if (shouldUseMongoStorage()) {
    try {
      await MongoAuthUser.create(user)
      return normalizeAuthUser(user)
    } catch (error) {
      if (error.code === 11000) return null
      throw error
    }
  }

  if (authUsers.has(normalizedEmail)) return null
  const memoryUser = {
    ...user,
    id: user._id,
    passwordHash: Buffer.from(user.passwordHash, 'hex')
  }
  authUsers.set(normalizedEmail, memoryUser)
  return memoryUser
}

export const authenticateAuthUser = async (email, password) => {
  const normalizedEmail = email.toLowerCase()
  let user

  if (shouldUseMongoStorage()) {
    user = await MongoAuthUser.findOne({ email: normalizedEmail }).lean()
  } else {
    user = authUsers.get(normalizedEmail)
  }

  const salt = user ? Buffer.from(user.salt, 'hex') : randomBytes(16)
  const passwordHash = await scrypt(password, salt, passwordLength)
  if (!user) return null

  const storedPasswordHash = shouldUseMongoStorage()
    ? Buffer.from(user.passwordHash, 'hex')
    : user.passwordHash
  if (!timingSafeEqual(passwordHash, storedPasswordHash)) return null
  return normalizeAuthUser(user)
}

export const getAuthUserById = async (id) => {
  if (shouldUseMongoStorage()) {
    const user = await MongoAuthUser.findById(id).lean()
    return normalizeAuthUser(user)
  }

  const user = Array.from(authUsers.values()).find((item) => item.id === id)
  return user ?? null
}

export const getAuthUserByEmail = async (email) => {
  if (shouldUseMongoStorage()) {
    const user = await MongoAuthUser.findOne({ email: email.toLowerCase() }).lean()
    return normalizeAuthUser(user)
  }
  return authUsers.get(email.toLowerCase()) ?? null
}

const normalizeAuthUser = (user) => {
  if (!user) return null
  return {
    id: user.id ?? user._id,
    email: user.email,
    name: user.name,
    salt: user.salt,
    passwordHash: user.passwordHash
  }
}

export const publicAuthUser = ({ id, _id, email, name }) =>
  ({ id: id ?? _id, email, name })
