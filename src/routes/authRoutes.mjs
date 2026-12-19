import { Router } from 'express'
import { getProfile, login, logout, register } from '../controllers/authController.mjs'
import { requireJwt } from '../middleware/jwtAuth.mjs'

const router = Router()

router.post('/register', register)
router.post('/login', login)
router.post('/logout', logout)
router.get('/me', requireJwt, getProfile)

export default router
