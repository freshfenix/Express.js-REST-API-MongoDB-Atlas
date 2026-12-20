const allowedMethods = 'GET,POST,PUT,PATCH,DELETE,OPTIONS'
const allowedHeaders = 'Authorization,Content-Type'

export const cors = (req, res, next) => {
  const configuredOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
  const origin = req.get('origin')

  if (origin && configuredOrigins.includes(origin)) {
    res.set('Access-Control-Allow-Origin', origin)
    res.set('Access-Control-Allow-Credentials', 'true')
    res.set('Access-Control-Allow-Methods', allowedMethods)
    res.set('Access-Control-Allow-Headers', allowedHeaders)
    res.vary('Origin')
  }

  if (req.method === 'OPTIONS') {
    return res.status(204).end()
  }

  next()
}
