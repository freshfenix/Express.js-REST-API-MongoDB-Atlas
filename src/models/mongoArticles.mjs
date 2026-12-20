import mongoose from 'mongoose'

const articleSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    minlength: [2, 'Title must contain at least 2 characters'],
    maxlength: [200, 'Title must contain at most 200 characters']
  }
}, {
  collection: 'articles',
  versionKey: false,
  timestamps: true
})

articleSchema.index({ title: 1 })

export const MongoArticle = mongoose.models.Article ||
  mongoose.model('Article', articleSchema)
