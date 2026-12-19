import { randomUUID } from 'node:crypto'
import { users } from '../models/users.mjs'
import { sendResource } from '../utils/resourceResponse.mjs'
import { sendText } from '../utils/sendText.mjs'
import { isMongoConnected } from '../models/database.mjs'
import { MongoUser } from '../models/mongoUsers.mjs'

export const getUsers = async (req, res, next) => {
  let result

  try {
    if (isMongoConnected()) {
      const records = await MongoUser.find({}).lean()
      result = records.map(({ _id, name }) => ({ id: _id, name }))
    } else {
      result = Array.from(users, ([id, user]) => ({ id, name: user.name }))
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
    if (isMongoConnected()) {
      await MongoUser.create({ _id: id, name })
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
    user = isMongoConnected()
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
    if (isMongoConnected()) {
      const user = await MongoUser.findByIdAndUpdate(
        id,
        { name },
        { new: true, runValidators: true }
      ).lean()
      if (!user) return sendText(res, 404, 'Not Found')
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

export const deleteUser = async (req, res, next) => {
  const id = req.params.userId

  try {
    if (isMongoConnected()) {
      const deleted = await MongoUser.findByIdAndDelete(id)
      if (!deleted) return sendText(res, 404, 'Not Found')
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
