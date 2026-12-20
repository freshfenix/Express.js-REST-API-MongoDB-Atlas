import { randomUUID } from 'node:crypto'
import { shouldUseMongoStorage } from '../models/database.mjs'
import { sendText } from '../utils/sendText.mjs'

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const isValidValue = (value, field) => {
  const maxLength = field === 'name' ? 100 : 200
  return typeof value === 'string' && value.trim().length >= 2 &&
    value.trim().length <= maxLength
}

const parseFilter = (value, field) => {
  if (!isPlainObject(value) || Object.keys(value).length !== 1) return null
  const [key] = Object.keys(value)
  if (!['_id', field].includes(key)) return null
  if (typeof value[key] !== 'string' || value[key].trim() === '') return null
  return { [key]: value[key].trim() }
}

export const createCollectionOperations = ({ field, map, model }) => ({
  insertMany: async (req, res, next) => {
    const documents = req.body?.documents
    if (!Array.isArray(documents) || documents.length === 0 ||
        documents.some((document) =>
          !isPlainObject(document) ||
          Object.keys(document).length !== 1 ||
          !isValidValue(document[field], field)
        )) {
      return sendText(res, 400, 'Bad Request')
    }

    const records = documents.map((document) => ({
      _id: randomUUID(),
      [field]: document[field].trim()
    }))

    try {
      let ids
      if (shouldUseMongoStorage()) {
        const inserted = await model.insertMany(records)
        ids = inserted.map(({ _id }) => String(_id))
      } else {
        records.forEach(({ _id, ...document }) => map.set(_id, document))
        ids = records.map(({ _id }) => _id)
      }

      res.status(201).json({ insertedCount: ids.length, ids })
    } catch (error) {
      next(error)
    }
  },

  updateOne: async (req, res, next) => {
    const value = req.body?.[field]
    if (!isValidValue(value, field) ||
        Object.keys(req.body || {}).length !== 1) {
      return sendText(res, 400, 'Bad Request')
    }

    const id = req.params.id
    const update = { [field]: value.trim() }

    try {
      if (shouldUseMongoStorage()) {
        const result = await model.updateOne(
          { _id: id },
          { $set: update },
          { runValidators: true }
        )
        if (result.matchedCount === 0) return sendText(res, 404, 'Not Found')
      } else {
        const current = map.get(id)
        if (!current) return sendText(res, 404, 'Not Found')
        map.set(id, { ...current, ...update })
      }
      res.status(200).json({ id, ...update })
    } catch (error) {
      next(error)
    }
  },

  updateMany: async (req, res, next) => {
    const filter = parseFilter(req.body?.filter, field)
    const value = req.body?.update?.[field]
    if (!filter || !isPlainObject(req.body?.update) ||
        Object.keys(req.body.update).length !== 1 ||
        !isValidValue(value, field)) {
      return sendText(res, 400, 'Bad Request')
    }

    const update = { [field]: value.trim() }
    try {
      let matchedCount = 0
      let modifiedCount = 0
      if (shouldUseMongoStorage()) {
        const result = await model.updateMany(
          filter,
          { $set: update },
          { runValidators: true }
        )
        matchedCount = result.matchedCount
        modifiedCount = result.modifiedCount
      } else {
        for (const [id, document] of map) {
          const filterValue = filter._id === undefined ? document[field] : id
          const expected = filter._id === undefined ? filter[field] : filter._id
          if (filterValue === expected) {
            matchedCount += 1
            if (document[field] !== update[field]) {
              map.set(id, { ...document, ...update })
              modifiedCount += 1
            }
          }
        }
      }
      res.status(200).json({ matchedCount, modifiedCount })
    } catch (error) {
      next(error)
    }
  },

  deleteMany: async (req, res, next) => {
    const filter = parseFilter(req.body?.filter, field)
    if (!filter || Object.keys(req.body || {}).length !== 1) {
      return sendText(res, 400, 'Bad Request')
    }

    try {
      let deletedCount = 0
      if (shouldUseMongoStorage()) {
        const result = await model.deleteMany(filter)
        deletedCount = result.deletedCount
      } else {
        for (const [id, document] of map) {
          const filterValue = filter._id === undefined ? document[field] : id
          const expected = filter._id === undefined ? filter[field] : filter._id
          if (filterValue === expected) {
            map.delete(id)
            deletedCount += 1
          }
        }
      }
      res.status(200).json({ deletedCount })
    } catch (error) {
      next(error)
    }
  }
})
