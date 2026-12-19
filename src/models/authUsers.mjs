import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify(scryptCallback)
const passwordLength = 64
const authUsers = new Map()

export const createAuthUser = async ({ email, name, password }) => {
  const normalizedEmail = email.toLowerCase()
  if (authUsers.has(normalizedEmail)) return null

  const salt = randomBytes(16)
  const passwordHash = await scrypt(password, salt, passwordLength)
  if (authUsers.has(normalizedEmail)) return null

  const user = {
    id: randomUUID(),
    email: normalizedEmail,
    name,
    salt: salt.toString('hex'),
    passwordHash
  }
  authUsers.set(normalizedEmail, user)
  return user
}

export const authenticateAuthUser = async (email, password) => {
  const user = authUsers.get(email.toLowerCase())
  const salt = user ? Buffer.from(user.salt, 'hex') : randomBytes(16)
  const passwordHash = await scrypt(password, salt, passwordLength)

  if (!user || !timingSafeEqual(passwordHash, user.passwordHash)) return null
  return user
}

export const getAuthUserById = (id) =>
  Array.from(authUsers.values()).find((user) => user.id === id) ?? null

export const getAuthUserByEmail = (email) =>
  authUsers.get(email.toLowerCase()) ?? null

export const publicAuthUser = ({ id, email, name }) => ({ id, email, name })
