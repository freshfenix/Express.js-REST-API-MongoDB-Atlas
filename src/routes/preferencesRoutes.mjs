import { Router } from 'express'
import { sendText } from '../utils/sendText.mjs'

const router = Router()
const themeCookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: 365 * 24 * 60 * 60 * 1000
}

router.get('/theme', (req, res) => {
  const theme = ['light', 'dark'].includes(req.cookies.siteTheme)
    ? req.cookies.siteTheme
    : 'light'
  res.status(200).json({ theme })
})

router.post('/theme', (req, res) => {
  const { theme } = req.body ?? {}
  if (!['light', 'dark'].includes(theme)) {
    return sendText(res, 400, 'Bad Request')
  }

  res.cookie('siteTheme', theme, themeCookieOptions)
  res.status(200).json({ theme })
})

export default router
