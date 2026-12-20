import passport from 'passport'
import { Strategy as LocalStrategy } from 'passport-local'
import {
  authenticateAuthUser,
  getAuthUserById
} from '../models/authUsers.mjs'
import { sendText } from '../utils/sendText.mjs'

passport.use(new LocalStrategy(
  { usernameField: 'email', passwordField: 'password' },
  async (email, password, done) => {
    try {
      const user = await authenticateAuthUser(email, password)
      if (!user) return done(null, false)
      return done(null, user)
    } catch (error) {
      return done(error)
    }
  }
))

passport.serializeUser((user, done) => done(null, user.id))

passport.deserializeUser((id, done) => {
  getAuthUserById(id)
    .then((user) => done(null, user))
    .catch(done)
})

export const passportInitialize = passport.initialize()
export const passportSession = passport.session()
export { passport }

export const requirePassportSession = (req, res, next) => {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return sendText(res, 401, 'Unauthorized')
  }
  next()
}
