import { shouldUseMongoStorage } from '../models/database.mjs'
import { sendText } from '../utils/sendText.mjs'

const parseCursorOptions = (query) => {
  const rawLimit = query.limit ?? '100'
  if (typeof rawLimit !== 'string' || !/^\d+$/.test(rawLimit)) return null

  const limit = Number(rawLimit)
  if (limit < 1 || limit > 1000) return null

  const after = query.after
  if (after !== undefined &&
      (typeof after !== 'string' || after.length === 0 || after.length > 128)) {
    return null
  }

  return { limit, after }
}

const waitForDrain = (res) => {
  let cleanup
  const promise = new Promise((resolve, reject) => {
    const onDrain = () => {
      cleanup()
      resolve(true)
    }
    const onClose = () => {
      cleanup()
      resolve(false)
    }
    const onError = (error) => {
      cleanup()
      reject(error)
    }

    cleanup = () => {
      res.off('drain', onDrain)
      res.off('close', onClose)
      res.off('error', onError)
    }
    res.once('drain', onDrain)
    res.once('close', onClose)
    res.once('error', onError)
  })

  return { promise, cleanup: () => cleanup?.() }
}

const writeLine = async (res, value) => {
  if (res.destroyed) return false

  const drain = waitForDrain(res)
  if (res.write(`${JSON.stringify(value)}\n`)) {
    drain.cleanup()
    return true
  }
  return drain.promise
}

const createMapCursor = function * (map, after, maxDocuments) {
  let lastId = after

  for (let index = 0; index < maxDocuments; index += 1) {
    let nextId
    let nextDocument

    for (const [id, document] of map) {
      if ((!lastId || id > lastId) && (nextId === undefined || id < nextId)) {
        nextId = id
        nextDocument = document
      }
    }

    if (nextId === undefined) return
    yield { _id: nextId, ...nextDocument }
    lastId = nextId
  }
}

export const createCursorHandler = ({ field, map, model }) => async (req, res, next) => {
  const options = parseCursorOptions(req.query)
  if (!options) return sendText(res, 400, 'Bad Request')

  const { limit, after } = options
  let cursor

  try {
    let rows
    if (shouldUseMongoStorage()) {
      const filter = after ? { _id: { $gt: after } } : {}
      cursor = model.find(filter)
        .select({ _id: 1, [field]: 1 })
        .sort({ _id: 1 })
        .limit(limit + 1)
        .batchSize(Math.min(limit + 1, 100))
        .lean()
        .cursor()
      rows = cursor
    } else {
      rows = createMapCursor(map, after, limit + 1)
    }

    res.status(200).type('application/x-ndjson')
    let count = 0
    let lastId = null
    let hasMore = false

    for await (const document of rows) {
      if (count === limit) {
        hasMore = true
        break
      }

      const id = String(document._id)
      const item = { type: 'item', data: { id, [field]: document[field] } }
      if (!await writeLine(res, item)) return

      count += 1
      lastId = id
    }

    if (res.destroyed) return
    const metadata = {
      type: 'meta',
      count,
      hasMore,
      nextCursor: hasMore ? lastId : null
    }
    if (await writeLine(res, metadata)) res.end()
  } catch (error) {
    next(error)
  } finally {
    if (cursor) await cursor.close()
  }
}
