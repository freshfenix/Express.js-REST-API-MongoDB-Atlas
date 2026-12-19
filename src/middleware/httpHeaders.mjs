export const preventDynamicResponseCaching = (req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
}
