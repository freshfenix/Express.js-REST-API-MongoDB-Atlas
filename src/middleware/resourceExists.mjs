import { sendText } from '../utils/sendText.mjs'
import { shouldUseMongoStorage } from '../models/database.mjs'

export const resourceExists = (collection, parameter, mongoModel) =>
  async (req, res, next) => {
    try {
      if (shouldUseMongoStorage() && mongoModel) {
        const exists = await mongoModel.exists({ _id: req.params[parameter] })
        if (!exists) return sendText(res, 404, 'Not Found')
      } else if (!collection.has(req.params[parameter])) {
        return sendText(res, 404, 'Not Found')
      }
      next()
    } catch (error) {
      next(error)
    }
  }
