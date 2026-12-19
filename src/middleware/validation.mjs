import { sendText } from '../utils/sendText.mjs'

export const validateField = (field) => (req, res, next) => {
  const value = req.body?.[field]
  if (typeof value !== 'string' || value.trim().length === 0) {
    return sendText(res, 400, 'Bad Request')
  }
  req.validatedFields ??= {}
  req.validatedFields[field] = value.trim()
  next()
}
