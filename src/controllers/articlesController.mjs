import { randomUUID } from 'node:crypto'
import { articles } from '../models/articles.mjs'
import { sendResource } from '../utils/resourceResponse.mjs'
import { sendText } from '../utils/sendText.mjs'
import { isMongoConnected } from '../models/database.mjs'
import { MongoArticle } from '../models/mongoArticles.mjs'

export const getArticles = async (req, res, next) => {
  let result

  try {
    if (isMongoConnected()) {
      const records = await MongoArticle.find({}).lean()
      result = records.map(({ _id, title }) => ({ id: _id, title }))
    } else {
      result = Array.from(articles, ([id, article]) => ({ id, title: article.title }))
    }
  } catch (error) {
    return next(error)
  }

  sendResource(req, res, 200, result, {
    view: 'articles/index.ejs',
    locals: { articles: result }
  })
}

export const createArticle = async (req, res, next) => {
  const id = randomUUID()
  const title = req.validatedFields.title

  try {
    if (isMongoConnected()) {
      await MongoArticle.create({ _id: id, title })
    } else {
      articles.set(id, { title })
    }
  } catch (error) {
    return next(error)
  }

  sendResource(req, res, 201, { id, title })
}

export const getArticle = async (req, res, next) => {
  const id = req.params.articleId
  let article

  try {
    article = isMongoConnected()
      ? await MongoArticle.findById(id).lean()
      : articles.get(id)
  } catch (error) {
    if (error.name === 'CastError') return sendText(res, 404, 'Not Found')
    return next(error)
  }

  if (!article) return sendText(res, 404, 'Not Found')
  const result = { id, title: article.title }
  sendResource(req, res, 200, result, {
    view: 'articles/show.ejs',
    locals: { article: result }
  })
}

export const updateArticle = async (req, res, next) => {
  const id = req.params.articleId
  const title = req.validatedFields.title

  try {
    if (isMongoConnected()) {
      const article = await MongoArticle.findByIdAndUpdate(
        id,
        { title },
        { new: true, runValidators: true }
      ).lean()
      if (!article) return sendText(res, 404, 'Not Found')
    } else {
      if (!articles.has(id)) return sendText(res, 404, 'Not Found')
      articles.set(id, { title })
    }
  } catch (error) {
    if (error.name === 'CastError') return sendText(res, 404, 'Not Found')
    return next(error)
  }

  sendResource(req, res, 200, { id, title })
}

export const deleteArticle = async (req, res, next) => {
  const id = req.params.articleId

  try {
    if (isMongoConnected()) {
      const deleted = await MongoArticle.findByIdAndDelete(id)
      if (!deleted) return sendText(res, 404, 'Not Found')
    } else {
      if (!articles.has(id)) return sendText(res, 404, 'Not Found')
      articles.delete(id)
    }
  } catch (error) {
    if (error.name === 'CastError') return sendText(res, 404, 'Not Found')
    return next(error)
  }

  res.status(204).send()
}
