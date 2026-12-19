import { Router } from 'express'
import {
  getUsers, createUser, getUser, updateUser, updateUserOne, deleteUser,
  insertUsersMany, updateUsersMany, deleteUsersMany
} from '../controllers/usersController.mjs'
import { authentication } from '../middleware/auth.mjs'
import { validateField } from '../middleware/validation.mjs'
import { resourceExists } from '../middleware/resourceExists.mjs'
import { users } from '../models/users.mjs'
import { MongoUser } from '../models/mongoUsers.mjs'

const router = Router()

router.get('/', authentication, getUsers)
router.post('/bulk', authentication, insertUsersMany)
router.patch('/bulk', authentication, updateUsersMany)
router.delete('/bulk', authentication, deleteUsersMany)
router.post('/', authentication, validateField('name'), createUser)
router.get('/:userId', authentication, getUser)
router.patch('/:id', authentication, updateUserOne)
router.put(
  '/:userId',
  authentication,
  resourceExists(users, 'userId', MongoUser),
  validateField('name'),
  updateUser
)
router.delete('/:userId', authentication, deleteUser)

export default router
