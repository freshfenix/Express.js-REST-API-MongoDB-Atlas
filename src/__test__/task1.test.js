import { app, server } from '../server.mjs'
import { requestLogger } from '../middleware/logger.mjs'
import { describe, test, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest'
import request from 'supertest'

// Змінні для зберігання тестових ID
let testUserId
let testArticleId
let testUserName
let testArticleTitle
const NON_EXISTENT_ID = 'non-existent-id'

describe('Express REST API', () => {
  beforeAll(async () => {
    // Створюємо спай для запобігання виводу логів під час тестів
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})

    // Отримуємо існуючі дані через API
    const usersResp = await request(app).get('/users')
    if (usersResp.body.length > 0) {
      testUserId = usersResp.body[0].id
      testUserName = usersResp.body[0].name
    } else {
      const newUserResp = await request(app).post('/users').send({ name: 'Test User For ID' })
      testUserId = newUserResp.body.id
      testUserName = newUserResp.body.name
    }

    // Аналогічно для статей
    const articlesResp = await request(app).get('/articles')
    if (articlesResp.body.length > 0) {
      testArticleId = articlesResp.body[0].id
      testArticleTitle = articlesResp.body[0].title
    } else {
      const newArticleResp = await request(app).post('/articles').send({ title: 'Test Article For ID' })
      testArticleId = newArticleResp.body.id
      testArticleTitle = newArticleResp.body.title
    }
  })

  afterAll(() => {
    // Закриваємо сервер після тестів
    if (server && server.listening) {
      server.close()
    }
    vi.restoreAllMocks()
  })

  // Тестування маршруту "/"
  describe('Root Route', () => {
    test('GET / повинен повертати статус 200 та правильне повідомлення', async () => {
      const response = await request(app).get('/')

      expect(response.status).toBe(200)
      expect(response.text).toMatch(/Get root route/i)
    })
  })

  // Тестування маршрутів "/users"
  describe('Users Routes', () => {
    test('GET /users повинен повертати статус 200 та правильне повідомлення', async () => {
      const response = await request(app).get('/users')

      expect(response.status).toBe(200)
      expect(response.body).toBeInstanceOf(Array)
      expect(response.body.length).toBeGreaterThan(0)
      response.body.forEach((user) => {
        expect(user).toHaveProperty('id')
        expect(user).toHaveProperty('name')
      })
    })

    test('POST /users повинен повертати статус 201 та правильне повідомлення, і створювати користувача', async () => {
      const testName = 'New Test User ' + Date.now()
      const response = await request(app).post('/users').send({ name: testName })

      expect(response.status).toBe(201)
      expect(response.body).toHaveProperty('id')
      expect(response.body.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      )
      expect(response.body).toHaveProperty('name', testName)
      // Перевіряємо через GET /users/:id
      const getResp = await request(app).get(`/users/${response.body.id}`)
      expect(getResp.status).toBe(200)
      expect(getResp.body).toEqual({ id: response.body.id, name: testName })
    })

    test('POST /users повинен повертати статус 400 при некоректних даних', async () => {
      // Перевіряємо порожній рядок
      const response1 = await request(app).post('/users').send({ name: '' })
      expect(response1.status).toBe(400)
      expect(response1.text).toMatch(/Bad Request/i)

      // Перевіряємо відсутність поля
      const response2 = await request(app).post('/users').send({})
      expect(response2.status).toBe(400)
      expect(response2.text).toMatch(/Bad Request/i)
    })

    test('GET /users/:userId повинен повертати статус 200 та правильне повідомлення з ID', async () => {
      const response = await request(app).get(`/users/${testUserId}`)

      expect(response.status).toBe(200)
      expect(response.body).toEqual({
        id: testUserId,
        name: testUserName
      })
    })

    test('GET /users/:userId повинен повертати статус 404 для неіснуючого користувача', async () => {
      const response = await request(app).get(`/users/${NON_EXISTENT_ID}`)

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('PUT /users/:userId повертає 404 для неіснуючого користувача до валідації даних', async () => {
      const response = await request(app).put(`/users/${NON_EXISTENT_ID}`).send({})

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('PUT /users/:userId повинен повертати статус 200, правильне повідомлення та оновлювати користувача', async () => {
      const newName = 'Updated User ' + Date.now()
      const response = await request(app).put(`/users/${testUserId}`).send({ name: newName })

      expect(response.status).toBe(200)
      expect(response.body).toEqual({
        id: testUserId,
        name: newName
      })
      testUserName = newName

      // Перевіряємо через GET /users/:userId, що дані оновилися
      const getResp = await request(app).get(`/users/${testUserId}`)
      expect(getResp.status).toBe(200)
      expect(getResp.body).toEqual({ id: testUserId, name: newName })
    })

    test('PUT /users/:userId повинен повертати статус 400 при некоректних даних', async () => {
      // Перевіряємо порожній рядок
      const response1 = await request(app).put(`/users/${testUserId}`).send({ name: '' })
      expect(response1.status).toBe(400)
      expect(response1.text).toMatch(/Bad Request/i)

      // Перевіряємо відсутність поля
      const response2 = await request(app).put(`/users/${testUserId}`).send({})
      expect(response2.status).toBe(400)
      expect(response2.text).toMatch(/Bad Request/i)
    })

    test('PUT /users/:userId повинен повертати статус 404 для неіснуючого користувача', async () => {
      const response = await request(app).put(`/users/${NON_EXISTENT_ID}`).send({ name: 'Updated User' })

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('DELETE /users/:userId повинен повертати статус 204 без вмісту та видаляти користувача', async () => {
      // Створюємо тимчасового користувача для видалення через API
      const createResp = await request(app).post('/users').send({ name: 'Temporary User' })
      const tempUserId = createResp.body.id

      const deleteResp = await request(app).delete(`/users/${tempUserId}`)
      expect(deleteResp.status).toBe(204)
      expect(deleteResp.text).toBe('')

      // Перевіряємо через GET /users/:id, що користувача видалено
      const getAfter = await request(app).get(`/users/${tempUserId}`)
      expect(getAfter.status).toBe(404)
      expect(getAfter.text).toMatch(/Not Found/i)
    })

    test('DELETE /users/:userId повинен повертати статус 404 для неіснуючого користувача', async () => {
      const response = await request(app).delete(`/users/${NON_EXISTENT_ID}`)

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('GET /users підтримує проєкцію полів', async () => {
      const response = await request(app).get('/users?fields=name')

      expect(response.status).toBe(200)
      expect(response.body.length).toBeGreaterThan(0)
      response.body.forEach((user) => {
        expect(user).toHaveProperty('id')
        expect(user).toHaveProperty('name')
      })

      const invalid = await request(app).get('/users?fields=email')
      expect(invalid.status).toBe(400)
    })

    test('POST/PATCH/DELETE /users/bulk insertMany, updateMany та deleteMany', async () => {
      const initialName = `Bulk user ${Date.now()}`
      const updatedName = `${initialName} updated`

      const inserted = await request(app)
        .post('/users/bulk')
        .send({ documents: [{ name: initialName }, { name: initialName }] })
      expect(inserted.status).toBe(201)
      expect(inserted.body.insertedCount).toBe(2)
      expect(inserted.body.ids).toHaveLength(2)

      const invalidInsert = await request(app)
        .post('/users/bulk')
        .send({ documents: [{ name: 'x' }] })
      expect(invalidInsert.status).toBe(400)

      const updated = await request(app)
        .patch('/users/bulk')
        .send({ filter: { name: initialName }, update: { name: updatedName } })
      expect(updated.status).toBe(200)
      expect(updated.body).toEqual({ matchedCount: 2, modifiedCount: 2 })

      const invalidUpdate = await request(app)
        .patch('/users/bulk')
        .send({ filter: { name: initialName }, update: { name: 'x' } })
      expect(invalidUpdate.status).toBe(400)

      const deleted = await request(app)
        .delete('/users/bulk')
        .send({ filter: { name: updatedName } })
      expect(deleted.status).toBe(200)
      expect(deleted.body).toEqual({ deletedCount: 2 })
    })

    test('PATCH /users/:id updates one user and rejects an empty bulk filter', async () => {
      const created = await request(app).post('/users').send({ name: 'Patch candidate' })
      const updatedName = 'Patched user'
      const updated = await request(app)
        .patch(`/users/${created.body.id}`)
        .send({ name: updatedName })
      expect(updated.status).toBe(200)
      expect(updated.body).toEqual({ id: created.body.id, name: updatedName })

      const unsafeDelete = await request(app).delete('/users/bulk').send({ filter: {} })
      expect(unsafeDelete.status).toBe(400)

      await request(app).delete(`/users/${created.body.id}`)
    })

    test('GET /users/cursor streams paged NDJSON records', async () => {
      const firstPage = await request(app).get('/users/cursor?limit=1')
      expect(firstPage.status).toBe(200)
      expect(firstPage.headers['content-type']).toContain('application/x-ndjson')

      const firstLines = firstPage.text.trim().split('\n').map((line) => JSON.parse(line))
      expect(firstLines[0].type).toBe('item')
      expect(firstLines[0].data).toHaveProperty('id')
      expect(firstLines[0].data).toHaveProperty('name')
      expect(firstLines.at(-1)).toMatchObject({
        type: 'meta',
        count: 1,
        hasMore: true
      })

      const nextCursor = firstLines.at(-1).nextCursor
      const secondPage = await request(app)
        .get(`/users/cursor?limit=1&after=${encodeURIComponent(nextCursor)}`)
      const secondLines = secondPage.text.trim().split('\n').map((line) => JSON.parse(line))
      expect(secondPage.status).toBe(200)
      expect(secondLines[0].data.id).not.toBe(firstLines[0].data.id)

      const invalid = await request(app).get('/users/cursor?limit=1001')
      expect(invalid.status).toBe(400)
    })

    test('GET /users/stats returns document and distinct-name counts', async () => {
      const [usersResponse, statisticsResponse] = await Promise.all([
        request(app).get('/users'),
        request(app).get('/users/stats')
      ])
      const distinctNames = new Set(usersResponse.body.map((user) => user.name))

      expect(statisticsResponse.status).toBe(200)
      expect(statisticsResponse.body).toEqual({
        documentCount: usersResponse.body.length,
        distinctValueCount: distinctNames.size
      })
    })

    test('MongoDB mode returns 503 instead of falling back to Map when disconnected', async () => {
      const previousMode = process.env.STORAGE_MODE
      process.env.STORAGE_MODE = 'mongo'
      process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/test-unavailable'

      const response = await request(app).get('/users')

      expect(response.status).toBe(503)
      expect(response.text).toMatch(/Service Unavailable/i)

      process.env.STORAGE_MODE = previousMode || 'memory'
      delete process.env.MONGODB_URI

      const recoveredResponse = await request(app).get('/users')
      expect(recoveredResponse.status).toBe(200)
      expect(recoveredResponse.body).toBeInstanceOf(Array)
    })
  })

  // Тестування маршрутів "/articles"
  describe('Articles Routes', () => {
    test('GET /articles повинен повертати статус 200 та правильне повідомлення', async () => {
      const response = await request(app).get('/articles')

      expect(response.status).toBe(200)
      expect(response.body).toBeInstanceOf(Array)
      expect(response.body.length).toBeGreaterThan(0)
      response.body.forEach((article) => {
        expect(article).toHaveProperty('id')
        expect(article).toHaveProperty('title')
      })
    })

    test('GET /articles/cursor and /articles/stats expose cursor and aggregation results', async () => {
      const [articlesResponse, statisticsResponse, cursorResponse] = await Promise.all([
        request(app).get('/articles'),
        request(app).get('/articles/stats'),
        request(app).get('/articles/cursor?limit=1')
      ])
      const distinctTitles = new Set(articlesResponse.body.map((article) => article.title))
      const lines = cursorResponse.text.trim().split('\n').map((line) => JSON.parse(line))

      expect(statisticsResponse.body).toEqual({
        documentCount: articlesResponse.body.length,
        distinctValueCount: distinctTitles.size
      })
      expect(cursorResponse.headers['content-type']).toContain('application/x-ndjson')
      expect(lines[0].data).toHaveProperty('title')
      expect(lines.at(-1)).toMatchObject({ type: 'meta', count: 1 })
    })

    test('POST /articles повинен повертати статус 201 та правильне повідомлення, і створювати статтю', async () => {
      const testTitle = 'New Test Article ' + Date.now()
      const response = await request(app).post('/articles').send({ title: testTitle })

      expect(response.status).toBe(201)
      expect(response.body).toHaveProperty('id')
      expect(response.body.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      )
      expect(response.body).toHaveProperty('title', testTitle)
      // Перевіряємо через GET /articles/:id
      const getResp = await request(app).get(`/articles/${response.body.id}`)
      expect(getResp.status).toBe(200)
      expect(getResp.body).toEqual({ id: response.body.id, title: testTitle })
    })

    test('POST /articles повинен повертати статус 400 при некоректних даних', async () => {
      // Перевіряємо порожній рядок
      const response1 = await request(app).post('/articles').send({ title: '' })
      expect(response1.status).toBe(400)
      expect(response1.text).toMatch(/Bad Request/i)

      // Перевіряємо відсутність поля
      const response2 = await request(app).post('/articles').send({})
      expect(response2.status).toBe(400)
      expect(response2.text).toMatch(/Bad Request/i)
    })

    test('GET /articles/:articleId повинен повертати статус 200 та правильне повідомлення з ID', async () => {
      const response = await request(app).get(`/articles/${testArticleId}`)

      expect(response.status).toBe(200)
      expect(response.body).toEqual({
        id: testArticleId,
        title: testArticleTitle
      })
    })

    test('GET /articles/:articleId повинен повертати статус 404 для неіснуючої статті', async () => {
      const response = await request(app).get(`/articles/${NON_EXISTENT_ID}`)

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('PUT /articles/:articleId повертає 404 для неіснуючої статті до валідації даних', async () => {
      const response = await request(app).put(`/articles/${NON_EXISTENT_ID}`).send({})

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('PUT /articles/:articleId повинен повертати статус 200, правильне повідомлення та оновлювати статтю', async () => {
      const newTitle = 'Updated Article ' + Date.now()
      const response = await request(app).put(`/articles/${testArticleId}`).send({ title: newTitle })

      expect(response.status).toBe(200)
      expect(response.body).toEqual({
        id: testArticleId,
        title: newTitle
      })
      testArticleTitle = newTitle

      // Перевіряємо через GET /articles/:id, що дані оновилися
      const getResp = await request(app).get(`/articles/${testArticleId}`)
      expect(getResp.status).toBe(200)
      expect(getResp.body).toEqual({ id: testArticleId, title: newTitle })
    })

    test('PUT /articles/:articleId повинен повертати статус 400 при некоректних даних', async () => {
      // Перевіряємо порожній рядок
      const response1 = await request(app).put(`/articles/${testArticleId}`).send({ title: '' })
      expect(response1.status).toBe(400)
      expect(response1.text).toMatch(/Bad Request/i)

      // Перевіряємо відсутність поля
      const response2 = await request(app).put(`/articles/${testArticleId}`).send({})
      expect(response2.status).toBe(400)
      expect(response2.text).toMatch(/Bad Request/i)
    })

    test('PUT /articles/:articleId повинен повертати статус 404 для неіснуючої статті', async () => {
      const response = await request(app).put(`/articles/${NON_EXISTENT_ID}`).send({ title: 'Updated Article' })

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('DELETE /articles/:articleId повинен повертати статус 204 без вмісту та видаляти статтю', async () => {
      // Створюємо тимчасову статтю для видалення через API
      const createResp = await request(app).post('/articles').send({ title: 'Temporary Article' })
      const tempArticleId = createResp.body.id

      const deleteResp = await request(app).delete(`/articles/${tempArticleId}`)
      expect(deleteResp.status).toBe(204)
      expect(deleteResp.text).toBe('')

      // Перевіряємо через GET /articles/:id, що статтю видалено
      const getAfter = await request(app).get(`/articles/${tempArticleId}`)
      expect(getAfter.status).toBe(404)
      expect(getAfter.text).toMatch(/Not Found/i)
    })

    test('DELETE /articles/:articleId повинен повертати статус 404 для неіснуючої статті', async () => {
      const response = await request(app).delete(`/articles/${NON_EXISTENT_ID}`)

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })
  })

  describe('Template rendering', () => {
    test('GET /users renders the Pug users list for HTML clients', async () => {
      const response = await request(app).get('/users').set('Accept', 'text/html')

      expect(response.status).toBe(200)
      expect(response.type).toBe('text/html')
      expect(response.text).toContain(testUserName)
      expect(response.text).toContain(`/users/${testUserId}`)
    })

    test('GET /users/:userId renders the Pug user detail page', async () => {
      const currentUser = await request(app).get(`/users/${testUserId}`)
      const response = await request(app)
        .get(`/users/${testUserId}`)
        .set('Accept', 'text/html')

      expect(response.status).toBe(200)
      expect(response.type).toBe('text/html')
      expect(response.text).toContain(currentUser.body.name)
      expect(response.text).toContain(testUserId)
    })

    test('GET /articles renders the EJS articles list for HTML clients', async () => {
      const response = await request(app).get('/articles').set('Accept', 'text/html')

      expect(response.status).toBe(200)
      expect(response.type).toBe('text/html')
      expect(response.text).toContain(testArticleTitle)
      expect(response.text).toContain(`/articles/${testArticleId}`)
    })

    test('GET /articles/:articleId renders the EJS article detail page', async () => {
      const currentArticle = await request(app).get(`/articles/${testArticleId}`)
      const response = await request(app)
        .get(`/articles/${testArticleId}`)
        .set('Accept', 'text/html')

      expect(response.status).toBe(200)
      expect(response.type).toBe('text/html')
      expect(response.text).toContain(currentArticle.body.title)
      expect(response.text).toContain(testArticleId)
    })

    test('Pug and EJS escape resource text in HTML responses', async () => {
      const payload = '<script>alert(1)</script>'
      const user = await request(app).post('/users').send({ name: payload })
      const article = await request(app).post('/articles').send({ title: payload })
      const usersPage = await request(app).get('/users').set('Accept', 'text/html')
      const articlesPage = await request(app).get('/articles').set('Accept', 'text/html')

      expect(usersPage.text).not.toContain(payload)
      expect(usersPage.text).toContain('&lt;script&gt;')
      expect(articlesPage.text).not.toContain(payload)
      expect(articlesPage.text).toContain('&lt;script&gt;')

      await request(app).delete(`/users/${user.body.id}`)
      await request(app).delete(`/articles/${article.body.id}`)
    })

    test('Every Pug and EJS page includes the favicon link', async () => {
      const usersList = await request(app).get('/users').set('Accept', 'text/html')
      const userPage = await request(app)
        .get(`/users/${testUserId}`)
        .set('Accept', 'text/html')
      const articlesList = await request(app).get('/articles').set('Accept', 'text/html')
      const articlePage = await request(app)
        .get(`/articles/${testArticleId}`)
        .set('Accept', 'text/html')

      for (const page of [usersList, userPage, articlesList, articlePage]) {
        expect(page.text).toContain('<link rel="icon" href="/favicon.ico">')
      }
    })

    test('Stylesheet is served as a CSS asset', async () => {
      const response = await request(app).get('/styles/site.css')

      expect(response.status).toBe(200)
      expect(response.type).toBe('text/css')
      expect(response.headers['cache-control']).toBe('public, max-age=3600')
      expect(response.headers.etag).toBeTruthy()
      expect(response.headers['last-modified']).toBeTruthy()
      expect(response.headers['x-content-type-options']).toBe('nosniff')
      expect(response.text).toContain('.resource-card')

      const cachedResponse = await request(app)
        .get('/styles/site.css')
        .set('If-None-Match', response.headers.etag)
      expect(cachedResponse.status).toBe(304)
    })

    test('Static content is compressed for clients that support gzip', async () => {
      const response = await request(app)
        .get('/styles/site.css')
        .set('Accept-Encoding', 'gzip')

      expect(response.status).toBe(200)
      expect(response.headers['content-encoding']).toBe('gzip')
    })
  })

  describe('Cookies, JWT, and favicon', () => {
    const agent = request.agent(app)
    const email = `auth-${Date.now()}@example.com`
    const password = 'correct-horse-battery'
    let accessToken

    test('Passport session protects /protected and logout removes it', async () => {
      const passportAgent = request.agent(app)
      const passportEmail = `passport-${Date.now()}@example.com`

      const anonymous = await passportAgent.get('/protected')
      expect(anonymous.status).toBe(401)

      const registration = await passportAgent
        .post('/auth/register')
        .send({ email: passportEmail, password, name: 'Passport User' })
      expect(registration.status).toBe(201)
      expect(registration.headers['set-cookie'].some((cookie) =>
        /connect\.sid=.*HttpOnly/i.test(cookie)
      )).toBe(true)

      const protectedResponse = await passportAgent.get('/protected')
      expect(protectedResponse.status).toBe(200)
      expect(protectedResponse.body.user).toMatchObject({
        email: passportEmail,
        name: 'Passport User'
      })

      const sessionCookie = registration.headers['set-cookie']
        .find((cookie) => cookie.startsWith('connect.sid='))
        ?.split(';')[0]
      expect(sessionCookie).toBeTruthy()

      const sessionOnlyProfile = await request(app)
        .get('/auth/me')
        .set('Cookie', sessionCookie)
      expect(sessionOnlyProfile.status).toBe(401)

      const logout = await passportAgent.post('/auth/logout')
      expect(logout.status).toBe(204)

      const afterLogout = await passportAgent.get('/protected')
      expect(afterLogout.status).toBe(401)
    })

    test('Favicon is served from the public directory', async () => {
      const response = await request(app).get('/favicon.ico')

      expect(response.status).toBe(200)
      expect(response.headers['content-type']).toMatch(/^image\//)
      expect(response.body.length).toBeGreaterThan(0)
    })

    test('Registration and login set an HttpOnly JWT cookie', async () => {
      const registration = await agent
        .post('/auth/register')
        .send({ email, password, name: 'Cookie User' })

      expect(registration.status).toBe(201)
      expect(registration.body.user).toMatchObject({ email, name: 'Cookie User' })
      expect(registration.body.user).not.toHaveProperty('passwordHash')
      const registrationCookie = registration.headers['set-cookie'].find((cookie) =>
        /authToken=.*HttpOnly/i.test(cookie)
      )
      expect(registrationCookie).toBeTruthy()
      expect(registration.body).not.toHaveProperty('token')
      accessToken = registrationCookie.match(/authToken=([^;]+)/)[1]

      const duplicateRegistration = await request(app)
        .post('/auth/register')
        .send({ email, password })
      expect(duplicateRegistration.status).toBe(409)

      const weakPassword = await request(app)
        .post('/auth/register')
        .send({ email: `weak-${email}`, password: 'short' })
      expect(weakPassword.status).toBe(400)

      const shortName = await request(app)
        .post('/auth/register')
        .send({ email: `short-name-${email}`, password, name: 'x' })
      expect(shortName.status).toBe(400)

      const longName = await request(app)
        .post('/auth/register')
        .send({ email: `long-name-${email}`, password, name: 'x'.repeat(101) })
      expect(longName.status).toBe(400)

      const profile = await agent.get('/auth/me')
      expect(profile.status).toBe(200)
      expect(profile.body.user).toMatchObject({ email, name: 'Cookie User' })

      const cookieAuthenticatedUsers = await agent.get('/users')
      expect(cookieAuthenticatedUsers.status).toBe(200)
      expect(cookieAuthenticatedUsers.body).toBeInstanceOf(Array)

      const invalidLogin = await agent
        .post('/auth/login')
        .send({ email, password: 'incorrect-password' })
      expect(invalidLogin.status).toBe(401)

      const unknownLogin = await request(app)
        .post('/auth/login')
        .send({ email: `unknown-${email}`, password })
      expect(unknownLogin.status).toBe(401)

      const login = await agent.post('/auth/login').send({ email, password })
      expect(login.status).toBe(200)
      expect(login.headers['set-cookie'].some((cookie) =>
        /authToken=.*HttpOnly/i.test(cookie)
      )).toBe(true)
      expect(login.body).not.toHaveProperty('token')
    })

    test('Protected profile rejects missing or invalid JWTs', async () => {
      const missingToken = await request(app).get('/auth/me')
      expect(missingToken.status).toBe(401)

      const invalidToken = await request(app)
        .get('/auth/me')
        .set('Authorization', 'Bearer invalid-token')
      expect(invalidToken.status).toBe(401)

      const bearerToken = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
      expect(bearerToken.status).toBe(200)

      const invalidUsersToken = await request(app)
        .get('/users')
        .set('Authorization', 'Bearer not-a-signed-jwt')
      expect(invalidUsersToken.status).toBe(401)

      const validUsersToken = await request(app)
        .get('/users')
        .set('Authorization', `Bearer ${accessToken}`)
      expect(validUsersToken.status).toBe(200)
    })

    test('Theme preference persists in a cookie and is applied to rendered pages', async () => {
      const saveTheme = await agent.post('/preferences/theme').send({ theme: 'dark' })
      expect(saveTheme.status).toBe(200)
      expect(saveTheme.body).toEqual({ theme: 'dark' })
      expect(saveTheme.headers['set-cookie'].some((cookie) =>
        /siteTheme=dark/.test(cookie)
      )).toBe(true)

      const savedTheme = await agent.get('/preferences/theme')
      expect(savedTheme.body).toEqual({ theme: 'dark' })

      const usersPage = await agent.get('/users').set('Accept', 'text/html')
      expect(usersPage.text).toContain('class="theme-dark"')
      const articlesPage = await agent.get('/articles').set('Accept', 'text/html')
      expect(articlesPage.text).toContain('class="theme-dark"')

      const invalidTheme = await agent.post('/preferences/theme').send({ theme: 'custom' })
      expect(invalidTheme.status).toBe(400)

      const logout = await agent.post('/auth/logout')
      expect(logout.status).toBe(204)
      expect(logout.headers['set-cookie'].some((cookie) => /authToken=;/.test(cookie))).toBe(true)
    })
  })

  describe('HTTP request handling', () => {
    test('CORS allows the configured React origin and API preflight headers', async () => {
      const previousOrigin = process.env.FRONTEND_ORIGIN
      process.env.FRONTEND_ORIGIN = 'http://localhost:5173'

      const preflight = await request(app)
        .options('/auth/login')
        .set('Origin', 'http://localhost:5173')
        .set('Access-Control-Request-Method', 'POST')
        .set('Access-Control-Request-Headers', 'authorization,content-type')

      expect(preflight.status).toBe(204)
      expect(preflight.headers['access-control-allow-origin']).toBe('http://localhost:5173')
      expect(preflight.headers['access-control-allow-credentials']).toBe('true')
      expect(preflight.headers['access-control-allow-methods']).toContain('POST')
      expect(preflight.headers['access-control-allow-headers']).toContain('Authorization')

      const disallowedOrigin = await request(app)
        .get('/')
        .set('Origin', 'https://unknown.example')
      expect(disallowedOrigin.headers['access-control-allow-origin']).toBeUndefined()

      if (previousOrigin === undefined) delete process.env.FRONTEND_ORIGIN
      else process.env.FRONTEND_ORIGIN = previousOrigin
    })

    test('Dynamic API responses are not cached', async () => {
      const response = await request(app).get('/users').set('Accept', 'application/json')

      expect(response.status).toBe(200)
      expect(response.type).toBe('application/json')
      expect(response.headers['cache-control']).toBe('no-store')
    })

    test('Malformed JSON returns a text/plain 400 response', async () => {
      const response = await request(app)
        .post('/users')
        .set('Content-Type', 'application/json')
        .send('{"name":')

      expect(response.status).toBe(400)
      expect(response.type).toBe('text/plain')
      expect(response.text).toBe('Bad Request')
    })

    test('Request logger records method, path, status, and duration', async () => {
      const logSpy = vi.spyOn(console, 'log')
      logSpy.mockClear()
      let finishResponse
      const next = vi.fn()

      requestLogger(
        { method: 'GET', path: '/users' },
        {
          statusCode: 200,
          on: (event, callback) => {
            if (event === 'finish') finishResponse = callback
          }
        },
        next
      )
      finishResponse()

      expect(next).toHaveBeenCalledOnce()
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringMatching(/^GET \/users 200 \d+\.\dms$/)
      )
    })
  })

  // Тестування обробки помилок
  describe('Error Handling', () => {
    test('Запит до неіснуючого маршруту повинен повертати статус 404', async () => {
      const response = await request(app).get('/nonexistent-route')

      expect(response.status).toBe(404)
      expect(response.text).toMatch(/Not Found/i)
    })

    test('Глобальна обробка помилок повинна повертати статус 500', async () => {
      const response = await request(app).get('/error-test')

      expect(response.status).toBe(500)
      expect(response.text).toMatch(/Internal Server Error/i)

      vi.restoreAllMocks()
    })
  })
})
