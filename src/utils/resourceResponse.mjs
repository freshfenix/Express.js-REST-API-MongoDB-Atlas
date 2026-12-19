export const sendResource = (req, res, status, value, { view, locals } = {}) => {
  const accept = req.get('accept') || ''

  if (view && accept.includes('text/html')) {
    return res.status(status).render(view, locals)
  }
  if (accept.includes('text/plain') && !accept.includes('application/json')) {
    return res.status(status).type('text/plain').send(JSON.stringify(value))
  }
  return res.status(status).json(value)
}
