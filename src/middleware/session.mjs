import session from 'express-session'

const configuredSecret = process.env.SESSION_SECRET
if (process.env.NODE_ENV === 'production' &&
    (!configuredSecret || Buffer.byteLength(configuredSecret) < 32)) {
  throw new Error('SESSION_SECRET must be at least 32 bytes in production')
}

export const sessionMiddleware = session({
  secret: configuredSecret || 'express-hw01-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 60 * 60 * 1000,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production'
  }
})
