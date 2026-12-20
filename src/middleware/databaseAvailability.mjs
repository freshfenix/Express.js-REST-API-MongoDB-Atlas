import { sendText } from '../utils/sendText.mjs'
import {
  isMongoConnected,
  shouldUseMongoStorage
} from '../models/database.mjs'

export const requireMongoStorage = (req, res, next) => {
  if (shouldUseMongoStorage() && !isMongoConnected()) {
    return sendText(res, 503, 'Service Unavailable')
  }
  next()
}
