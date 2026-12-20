import { sendText } from '../utils/sendText.mjs'

export const validateField = (field) => (req, res, next) => {
  const value = req.body?.[field]
  const trimmed = typeof value === 'string' ? value.trim() : ''
  const maxLength = field === 'name' ? 100 : 200
  if (trimmed.length < 2 || trimmed.length > maxLength) {
    return sendText(res, 400, 'Bad Request')
  }
  req.validatedFields ??= {}
  req.validatedFields[field] = value.trim()
  next()
}
