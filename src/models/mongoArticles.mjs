import mongoose from 'mongoose'

const articleSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  title: { type: String, required: true, trim: true }
}, {
  collection: 'articles',
  versionKey: false
})

export const MongoArticle = mongoose.models.Article ||
  mongoose.model('Article', articleSchema)
