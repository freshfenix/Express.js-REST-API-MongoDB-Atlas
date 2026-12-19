import { sendText } from '../utils/sendText.mjs'

export const articlesAccess = (req, res, next) => {
  const role = req.get('x-user-role')

  if (role && !['admin', 'editor', 'viewer'].includes(role.toLowerCase())) {
    return sendText(res, 403, 'Forbidden')
  }

  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
      role && !['admin', 'editor'].includes(role.toLowerCase())) {
    return sendText(res, 403, 'Forbidden')
  }

  next()
}
