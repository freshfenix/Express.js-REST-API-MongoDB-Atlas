import { sendText } from '../utils/sendText.mjs'
import { verifyAccessToken } from '../utils/jwt.mjs'

export const authentication = (req, res, next) => {
  const apiKey = req.get('x-api-key')
  const authorization = req.get('authorization')

  if (apiKey && apiKey !== 'test-api-key') {
    return sendText(res, 401, 'Unauthorized')
  }

  if (authorization) {
    const match = authorization.match(/^Bearer\s+(.+)$/i)
    if (!match || !match[1].trim()) {
      return sendText(res, 401, 'Unauthorized')
    }

    let payload
    try {
      payload = verifyAccessToken(match[1])
    } catch {
      return sendText(res, 401, 'Unauthorized')
    }

    if (typeof payload === 'string' || typeof payload.sub !== 'string' ||
        typeof payload.email !== 'string') {
      return sendText(res, 401, 'Unauthorized')
    }

    req.auth = {
      authenticated: true,
      type: 'jwt',
      userId: payload.sub,
      email: payload.email
    }
    return next()
  }

  req.auth = apiKey ? { authenticated: true, type: 'api-key' } : { authenticated: false }
  next()
}
