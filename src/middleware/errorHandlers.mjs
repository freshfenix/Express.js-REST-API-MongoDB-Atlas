import { sendText } from '../utils/sendText.mjs'

export const notFoundHandler = (req, res) => {
  sendText(res, 404, 'Not Found')
}

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err)
  res.set('Cache-Control', 'no-store')

  if (err.type === 'entity.parse.failed') {
    return sendText(res, 400, 'Bad Request')
  }
  if (err.type === 'entity.too.large') {
    return sendText(res, 413, 'Payload Too Large')
  }
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return sendText(res, 400, 'Bad Request')
  }
  if (err.code === 11000) {
    return sendText(res, 409, 'Conflict')
  }

  console.error(err.stack)
  sendText(res, 500, 'Internal Server Error')
}
