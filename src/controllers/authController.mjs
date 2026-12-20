import {
  createAuthUser,
  getAuthUserById,
  publicAuthUser
} from '../models/authUsers.mjs'
import { passport } from '../middleware/passport.mjs'
import {
  ACCESS_TOKEN_TTL_SECONDS,
  AUTH_COOKIE_NAME,
  authCookieOptions,
  createAccessToken
} from '../utils/jwt.mjs'
import { sendText } from '../utils/sendText.mjs'

const isEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
const setAuthCookie = (res, token) => {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...authCookieOptions,
    maxAge: ACCESS_TOKEN_TTL_SECONDS * 1000
  })
}

export const register = async (req, res) => {
  const { email, password, name } = req.body ?? {}
  if (typeof email !== 'string' || !isEmail(email) ||
      typeof password !== 'string' || password.length < 8 ||
      (name !== undefined && (typeof name !== 'string' || !name.trim()))) {
    return sendText(res, 400, 'Bad Request')
  }

  const user = await createAuthUser({
    email,
    name: name?.trim() || email,
    password
  })
  if (!user) return sendText(res, 409, 'Conflict')

  req.logIn(user, (loginError) => {
    if (loginError) return res.status(500).send('Internal Server Error')
    const token = createAccessToken(user)
    setAuthCookie(res, token)
    res.status(201).json({ user: publicAuthUser(user) })
  })
}

export const login = async (req, res) => {
  const { email, password } = req.body ?? {}
  if (typeof email !== 'string' || !isEmail(email) ||
      typeof password !== 'string' || !password) {
    return sendText(res, 400, 'Bad Request')
  }

  passport.authenticate('local', (error, user) => {
    if (error) return res.status(500).send('Internal Server Error')
    if (!user) return sendText(res, 401, 'Unauthorized')

    req.logIn(user, (loginError) => {
      if (loginError) return res.status(500).send('Internal Server Error')
      const token = createAccessToken(user)
      setAuthCookie(res, token)
      res.status(200).json({ user: publicAuthUser(user) })
    })
  })(req, res)
}

export const getProfile = async (req, res) => {
  const id = req.authenticatedUser?.id
  const user = id ? await getAuthUserById(id) : null
  if (!user) return sendText(res, 401, 'Unauthorized')
  res.status(200).json({ user: publicAuthUser(user) })
}

export const logout = (req, res) => {
  req.logout((logoutError) => {
    if (logoutError) return res.status(500).send('Internal Server Error')
    req.session.destroy((sessionError) => {
      if (sessionError) return res.status(500).send('Internal Server Error')
      res.clearCookie(AUTH_COOKIE_NAME, authCookieOptions)
      res.clearCookie('connect.sid', { path: '/' })
      res.status(204).send()
    })
  })
}
