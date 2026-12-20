import { shouldUseMongoStorage } from '../models/database.mjs'

export const createCollectionStatsHandler = ({ field, map, model }) =>
  async (req, res, next) => {
    try {
      let statistics
      if (shouldUseMongoStorage()) {
        const [result] = await model.aggregate([
          {
            $facet: {
              documents: [{ $count: 'documentCount' }],
              uniqueValues: [
                { $match: { [field]: { $type: 'string' } } },
                { $group: { _id: `$${field}` } },
                { $count: 'distinctValueCount' }
              ]
            }
          },
          {
            $project: {
              _id: 0,
              documentCount: {
                $ifNull: [{ $arrayElemAt: ['$documents.documentCount', 0] }, 0]
              },
              distinctValueCount: {
                $ifNull: [{ $arrayElemAt: ['$uniqueValues.distinctValueCount', 0] }, 0]
              }
            }
          }
        ]).exec()

        statistics = result || { documentCount: 0, distinctValueCount: 0 }
      } else {
        const uniqueValues = new Set(
          Array.from(map.values(), (document) => document[field])
            .filter((value) => typeof value === 'string')
        )
        statistics = {
          documentCount: map.size,
          distinctValueCount: uniqueValues.size
        }
      }

      res.status(200).json(statistics)
    } catch (error) {
      next(error)
    }
  }
