import { describe, expect, test } from 'vitest'
import { MongoUser } from '../models/mongoUsers.mjs'
import { MongoArticle } from '../models/mongoArticles.mjs'
import { MongoAuthUser } from '../models/mongoAuthUsers.mjs'

describe('Mongoose schemas', () => {
  test('MongoUser defines name validation and index', () => {
    const name = MongoUser.schema.path('name')
    expect(name.isRequired).toBe(true)
    expect(name.options.minlength).toEqual([2, 'Name must contain at least 2 characters'])
    expect(name.options.maxlength).toEqual([100, 'Name must contain at most 100 characters'])
    expect(MongoUser.schema.indexes()).toContainEqual([{ name: 1 }, {}])
  })

  test('MongoArticle defines title validation and index', () => {
    const title = MongoArticle.schema.path('title')
    expect(title.isRequired).toBe(true)
    expect(title.options.minlength).toEqual([2, 'Title must contain at least 2 characters'])
    expect(title.options.maxlength).toEqual([200, 'Title must contain at most 200 characters'])
    expect(MongoArticle.schema.indexes()).toContainEqual([{ title: 1 }, {}])
  })

  test('MongoAuthUser defines unique email index', () => {
    const email = MongoAuthUser.schema.path('email')
    expect(email.isRequired).toBe(true)
    expect(MongoAuthUser.schema.indexes()).toContainEqual([
      { email: 1 },
      { unique: true }
    ])
  })
})
