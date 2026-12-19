export const sendText = (res, status, message) =>
  res.status(status).type('text/plain').send(message)
