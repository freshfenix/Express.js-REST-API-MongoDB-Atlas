import { randomUUID } from 'node:crypto'
import { articles } from '../models/articles.mjs'
import { sendResource } from '../utils/resourceResponse.mjs'
import { sendText } from '../utils/sendText.mjs'
import { shouldUseMongoStorage } from '../models/database.mjs'
import { MongoArticle } from '../models/mongoArticles.mjs'
import { createCollectionOperations } from './collectionOperations.mjs'
import { getProjectedFields, toMongoProjection } from '../utils/projection.mjs'

export const articleCollectionOperations = createCollectionOperations({
  field: 'title',
  map: articles,
  model: MongoArticle
})

export const getArticles = async (req, res, next) => {
  let result
  const fields = getProjectedFields(req.query.fields, ['id', 'title'])
  if (!fields) return sendText(res, 400, 'Bad Request')

  try {
    if (shouldUseMongoStorage()) {
      const records = await MongoArticle.find({}, toMongoProjection(fields)).lean()
      result = records.map(({ _id, title }) => ({
        id: _id,
        ...(fields.includes('title') ? { title } : {})
      }))
    } else {
      result = Array.from(articles, ([id, article]) => ({ id, title: article.title }))
      result = result.map((article) =>
        Object.fromEntries(Object.entries(article).filter(([key]) => fields.includes(key)))
      )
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
    if (shouldUseMongoStorage()) {
      await MongoArticle.collection.insertOne({ _id: id, title })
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
    article = shouldUseMongoStorage()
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
    if (shouldUseMongoStorage()) {
      const result = await MongoArticle.replaceOne(
        { _id: id },
        { _id: id, title },
        { runValidators: true }
      )
      if (result.matchedCount === 0) return sendText(res, 404, 'Not Found')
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

export const updateArticleOne = articleCollectionOperations.updateOne
export const updateArticlesMany = articleCollectionOperations.updateMany
export const insertArticlesMany = articleCollectionOperations.insertMany
export const deleteArticlesMany = articleCollectionOperations.deleteMany

export const deleteArticle = async (req, res, next) => {
  const id = req.params.articleId

  try {
    if (shouldUseMongoStorage()) {
      const deleted = await MongoArticle.deleteOne({ _id: id })
      if (deleted.deletedCount === 0) return sendText(res, 404, 'Not Found')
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
