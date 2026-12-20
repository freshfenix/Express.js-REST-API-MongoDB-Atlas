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

  console.error(err.stack)
  sendText(res, 500, 'Internal Server Error')
}
