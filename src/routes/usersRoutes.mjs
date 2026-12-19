import { Router } from 'express'
import {
  getUsers, createUser, getUser, updateUser, deleteUser
} from '../controllers/usersController.mjs'
import { authentication } from '../middleware/auth.mjs'
import { validateField } from '../middleware/validation.mjs'
import { resourceExists } from '../middleware/resourceExists.mjs'
import { users } from '../models/users.mjs'
import { MongoUser } from '../models/mongoUsers.mjs'

const router = Router()

router.get('/', authentication, getUsers)
router.post('/', authentication, validateField('name'), createUser)
router.get('/:userId', authentication, getUser)
router.put(
  '/:userId',
  authentication,
  resourceExists(users, 'userId', MongoUser),
  validateField('name'),
  updateUser
)
router.delete('/:userId', authentication, deleteUser)

export default router
