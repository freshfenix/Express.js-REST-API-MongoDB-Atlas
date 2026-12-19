import { AUTH_COOKIE_NAME, verifyAccessToken } from '../utils/jwt.mjs'
import { sendText } from '../utils/sendText.mjs'

export const requireJwt = (req, res, next) => {
  const authorization = req.get('authorization')
  const bearer = authorization?.match(/^Bearer\s+(.+)$/i)
  const token = authorization ? bearer?.[1] : req.cookies?.[AUTH_COOKIE_NAME]

  if (!token) return sendText(res, 401, 'Unauthorized')

  let payload
  try {
    payload = verifyAccessToken(token)
  } catch {
    return sendText(res, 401, 'Unauthorized')
  }

  if (typeof payload === 'string' || typeof payload.sub !== 'string' ||
      typeof payload.email !== 'string') {
    return sendText(res, 401, 'Unauthorized')
  }

  req.authenticatedUser = { id: payload.sub, email: payload.email }
  next()
}
