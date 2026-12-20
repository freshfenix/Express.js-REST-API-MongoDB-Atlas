import { Router } from 'express'
import {
  getArticles, createArticle, getArticle, updateArticle, updateArticleOne, deleteArticle,
  insertArticlesMany, updateArticlesMany, deleteArticlesMany
} from '../controllers/articlesController.mjs'
import { articlesAccess } from '../middleware/articlesAccess.mjs'
import { validateField } from '../middleware/validation.mjs'
import { resourceExists } from '../middleware/resourceExists.mjs'
import { articles } from '../models/articles.mjs'
import { MongoArticle } from '../models/mongoArticles.mjs'
import { createCursorHandler } from '../controllers/cursorController.mjs'
import { createCollectionStatsHandler } from '../controllers/statsController.mjs'

const router = Router()
const streamArticles = createCursorHandler({
  field: 'title',
  map: articles,
  model: MongoArticle
})
const getArticleStats = createCollectionStatsHandler({
  field: 'title',
  map: articles,
  model: MongoArticle
})

router.get('/', articlesAccess, getArticles)
router.get('/cursor', articlesAccess, streamArticles)
router.get('/stats', articlesAccess, getArticleStats)
router.post('/bulk', articlesAccess, insertArticlesMany)
router.patch('/bulk', articlesAccess, updateArticlesMany)
router.delete('/bulk', articlesAccess, deleteArticlesMany)
router.post('/', articlesAccess, validateField('title'), createArticle)
router.get('/:articleId', articlesAccess, getArticle)
router.patch('/:id', articlesAccess, updateArticleOne)
router.put(
  '/:articleId',
  articlesAccess,
  resourceExists(articles, 'articleId', MongoArticle),
  validateField('title'),
  updateArticle
)
router.delete('/:articleId', articlesAccess, deleteArticle)

export default router
