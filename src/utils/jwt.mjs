import { randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'

const configuredSecret = process.env.JWT_SECRET
if (process.env.NODE_ENV === 'production' &&
    (!configuredSecret || Buffer.byteLength(configuredSecret) < 32)) {
  throw new Error('JWT_SECRET must be at least 32 bytes in production')
}

const jwtSecret = configuredSecret || randomBytes(32).toString('hex')
const issuer = 'express-hw01'

export const AUTH_COOKIE_NAME = 'authToken'
export const ACCESS_TOKEN_TTL_SECONDS = 60 * 60
export const authCookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/'
}

export const createAccessToken = (user) =>
  jwt.sign({ email: user.email }, jwtSecret, {
    algorithm: 'HS256',
    subject: user.id,
    issuer,
    expiresIn: ACCESS_TOKEN_TTL_SECONDS
  })

export const verifyAccessToken = (token) =>
  jwt.verify(token, jwtSecret, { algorithms: ['HS256'], issuer })
