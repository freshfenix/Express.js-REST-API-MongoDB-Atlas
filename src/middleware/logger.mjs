export const requestLogger = (req, res, next) => {
  const startedAt = process.hrtime.bigint()
  const { method, path } = req
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6
    console.log(`${method} ${path} ${res.statusCode} ${durationMs.toFixed(1)}ms`)
  })
  next()
}
