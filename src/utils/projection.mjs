export const getProjectedFields = (value, allowedFields) => {
  if (value === undefined) return [...allowedFields]
  if (typeof value !== 'string' || value.trim() === '') return null

  const requested = value.split(',').map((field) => field.trim())
  if (requested.some((field) => !allowedFields.includes(field))) return null

  return [...new Set(['id', ...requested])]
}

export const toMongoProjection = (fields) => ({
  _id: 1,
  ...Object.fromEntries(fields.filter((field) => field !== 'id').map((field) => [field, 1]))
})
