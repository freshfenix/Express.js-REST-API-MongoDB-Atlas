import { randomUUID } from 'node:crypto'
import { users } from '../models/users.mjs'
import { sendResource } from '../utils/resourceResponse.mjs'
import { sendText } from '../utils/sendText.mjs'
import { shouldUseMongoStorage } from '../models/database.mjs'
import { MongoUser } from '../models/mongoUsers.mjs'
import { createCollectionOperations } from './collectionOperations.mjs'
import { getProjectedFields, toMongoProjection } from '../utils/projection.mjs'

export const userCollectionOperations = createCollectionOperations({
  field: 'name',
  map: users,
  model: MongoUser
})

export const getUsers = async (req, res, next) => {
  let result
  const fields = getProjectedFields(req.query.fields, ['id', 'name'])
  if (!fields) return sendText(res, 400, 'Bad Request')

  try {
    if (shouldUseMongoStorage()) {
      const records = await MongoUser.find({}, toMongoProjection(fields)).lean()
      result = records.map(({ _id, name }) => ({
        id: _id,
        ...(fields.includes('name') ? { name } : {})
      }))
    } else {
      result = Array.from(users, ([id, user]) => ({ id, name: user.name }))
      result = result.map((user) =>
        Object.fromEntries(Object.entries(user).filter(([key]) => fields.includes(key)))
      )
    }
  } catch (error) {
    return next(error)
  }

  sendResource(req, res, 200, result, {
    view: 'users/index.pug',
    locals: { users: result }
  })
}

export const createUser = async (req, res, next) => {
  const id = randomUUID()
  const name = req.validatedFields.name

  try {
    if (shouldUseMongoStorage()) {
      await MongoUser.collection.insertOne({ _id: id, name })
    } else {
      users.set(id, { name })
    }
  } catch (error) {
    return next(error)
  }

  sendResource(req, res, 201, { id, name })
}

export const getUser = async (req, res, next) => {
  const id = req.params.userId
  let user

  try {
    user = shouldUseMongoStorage()
      ? await MongoUser.findById(id).lean()
      : users.get(id)
  } catch (error) {
    if (error.name === 'CastError') return sendText(res, 404, 'Not Found')
    return next(error)
  }

  if (!user) return sendText(res, 404, 'Not Found')
  const result = { id, name: user.name }
  sendResource(req, res, 200, result, {
    view: 'users/show.pug',
    locals: { user: result }
  })
}

export const updateUser = async (req, res, next) => {
  const id = req.params.userId
  const name = req.validatedFields.name

  try {
    if (shouldUseMongoStorage()) {
      const result = await MongoUser.replaceOne(
        { _id: id },
        { _id: id, name },
        { runValidators: true }
      )
      if (result.matchedCount === 0) return sendText(res, 404, 'Not Found')
    } else {
      if (!users.has(id)) return sendText(res, 404, 'Not Found')
      users.set(id, { name })
    }
  } catch (error) {
    if (error.name === 'CastError') return sendText(res, 404, 'Not Found')
    return next(error)
  }

  sendResource(req, res, 200, { id, name })
}

export const updateUserOne = userCollectionOperations.updateOne
export const updateUsersMany = userCollectionOperations.updateMany
export const insertUsersMany = userCollectionOperations.insertMany
export const deleteUsersMany = userCollectionOperations.deleteMany

export const deleteUser = async (req, res, next) => {
  const id = req.params.userId

  try {
    if (shouldUseMongoStorage()) {
      const deleted = await MongoUser.deleteOne({ _id: id })
      if (deleted.deletedCount === 0) return sendText(res, 404, 'Not Found')
    } else {
      if (!users.has(id)) return sendText(res, 404, 'Not Found')
      users.delete(id)
    }
  } catch (error) {
    if (error.name === 'CastError') return sendText(res, 404, 'Not Found')
    return next(error)
  }

  res.status(204).send()
}
