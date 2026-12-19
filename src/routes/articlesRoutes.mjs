import { Router } from 'express'
import {
  getArticles, createArticle, getArticle, updateArticle, deleteArticle
} from '../controllers/articlesController.mjs'
import { articlesAccess } from '../middleware/articlesAccess.mjs'
import { validateField } from '../middleware/validation.mjs'
import { resourceExists } from '../middleware/resourceExists.mjs'
import { articles } from '../models/articles.mjs'
import { MongoArticle } from '../models/mongoArticles.mjs'

const router = Router()

router.get('/', articlesAccess, getArticles)
router.post('/', articlesAccess, validateField('title'), createArticle)
router.get('/:articleId', articlesAccess, getArticle)
router.put(
  '/:articleId',
  articlesAccess,
  resourceExists(articles, 'articleId', MongoArticle),
  validateField('title'),
  updateArticle
)
router.delete('/:articleId', articlesAccess, deleteArticle)

export default router
