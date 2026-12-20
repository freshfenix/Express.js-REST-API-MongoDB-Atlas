# Express.js REST API з MongoDB Atlas

RESTful-сервер на Node.js та Express.js з MVC-архітектурою, Passport-авторизацією та інтеграцією MongoDB Atlas.

## Встановлення

```bash
npm install
```

Або за допомогою Yarn:

```bash
yarn install
```

## Підключення до MongoDB Atlas

Скопіюйте `.env.example` в `.env` та задайте рядок підключення Atlas:

```bash
cp .env.example .env
```

У файлі `.env` замініть значення змінної `MONGODB_URI` на рядок підключення вашого кластера:

```text
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/<database>?retryWrites=true&w=majority
STORAGE_MODE=mongo
PORT=3000
```

Після запуску сервер підключається до MongoDB Atlas через Mongoose. Маршрути `/users` і `/articles` читають відповідні колекції `users` та `articles`, а також підтримують створення, оновлення і видалення записів у базі.

Режим сховища обирається явно змінною `STORAGE_MODE`:

- `STORAGE_MODE=mongo` — усі операції `/users` і `/articles` використовують MongoDB. Якщо підключення втрачено або Atlas недоступний, маршрут повертає `503 Service Unavailable`, а успішне збереження не імітується через перемикання на `Map`.
- `STORAGE_MODE=memory` — проєкт працює локально на об'єктах `Map`. Такий режим призначений для тестів та локальної демонстрації без бази.
- Якщо `STORAGE_MODE` не задано, MongoDB вибирається автоматично за наявності `MONGODB_URI`; інакше застосовується `memory`.

Для тестів автоматично встановлюється `STORAGE_MODE=memory`, а змінні MongoDB URI очищуються у `vitest.setup.js`. Це ізолює тестові дані від Atlas і запобігає змінам реальних документів під час прогону тестів.

## Моделі та схеми Mongoose

Підключення до MongoDB налаштовано через `mongoose.connect()` у `src/models/database.mjs`. Усі операції MongoDB виконуються через Mongoose-моделі, не через безпосередній MongoDB Driver API.

| Модель | Колекція | Схема | Валідація та індексація |
|---|---|---|---|
| `MongoUser` | `users` | `_id: String`, `name: String` | `_id` і `name` обов'язкові; `name` очищається від пробілів, має довжину `2–100`; індекс `name: 1` |
| `MongoArticle` | `articles` | `_id: String`, `title: String` | `_id` і `title` обов'язкові; `title` очищається від пробілів, має довжину `2–200`; індекс `title: 1` |
| `MongoAuthUser` | `auth_users` | `_id: String`, `email: String`, `name: String`, `salt: String`, `passwordHash: String` | Email має формат і унікальний індекс; ім'я валідоване за довжиною; сіль і хеш пароля обов'язкові |

Моделі визначені в `src/models/mongoUsers.mjs`, `src/models/mongoArticles.mjs` і `src/models/mongoAuthUsers.mjs`. Усі моделі мають вимкнений Mongoose `__v` і додають timestamps `createdAt`/`updatedAt`.

Для користувачів та статей контролери використовують `create()`, `find()`, `findById()`, `updateOne()`, `updateMany()`, `replaceOne()`, `deleteOne()` і `deleteMany()`. Агрегація виконується через `model.aggregate()`, а курсор — через Mongoose query cursor `find().cursor()`.

## Запуск

```bash
npm start
```

Сервер прослуховує порт `3000`. Порт можна змінити через змінну оточення `PORT`:

```bash
PORT=3001 npm start
```

## Маршрути

- `GET /` - кореневий маршрут.
- `GET /users` і `GET /articles` - отримати документи з відповідних колекцій; параметр `fields` задає проєкцію.
- `GET /users/cursor` і `GET /articles/cursor` - потоково прочитати обмежену сторінку документів через курсор.
- `GET /users/stats` і `GET /articles/stats` - агрегована статистика колекції.
- `POST /users` і `POST /articles` - створити один документ через Mongoose `create()`.
- `POST /users/bulk` і `POST /articles/bulk` - вставити масив документів (`insertMany`).
- `GET /users/:userId` і `GET /articles/:articleId` - отримати один документ.
- `PATCH /users/:id` і `PATCH /articles/:id` - оновити одне поле одного документа (`updateOne`).
- `PATCH /users/bulk` і `PATCH /articles/bulk` - оновити поле в документах, що відповідають фільтру (`updateMany`).
- `PUT /users/:userId` і `PUT /articles/:articleId` - замінити документ (`replaceOne`).
- `DELETE /users/:userId` і `DELETE /articles/:articleId` - видалити один документ (`deleteOne`).
- `DELETE /users/bulk` і `DELETE /articles/bulk` - видалити документи за фільтром (`deleteMany`).
- `POST /auth/register` - зареєструвати обліковий запис за `email`, `password` (щонайменше 8 символів) та необов'язковим `name`.
- `POST /auth/login` - увійти за `email` і `password`.
- `GET /auth/me` - отримати профіль з валідним JWT у cookie або заголовку Bearer.
- `POST /auth/logout` - видалити cookie авторизації.
- `GET /protected` - захищений маршрут для сесії, створеної Passport.
- `GET /preferences/theme` і `POST /preferences/theme` - отримати або зберегти тему `light` чи `dark` у cookie.

У MongoDB Atlas використовуються колекції `users` (поле `name`) і `articles` (поле `title`). Для обох ресурсів працюють однакові операції; нижче наведені приклади для користувачів. У прикладах відповідь показана як JSON. Ідентифікатори створюються сервером у форматі UUID.

### Читання та проєкція

Список читається методом MongoDB `find()`. Необов'язковий параметр `fields` передає проєкцію до запиту; `id` включається до відповіді завжди.

```bash
curl 'http://localhost:3000/users?fields=name'
```

```json
[
  { "id": "user-uuid", "name": "Олена" }
]
```

Для статей запит `GET /articles?fields=title` повертає масив `{ "id": "article-uuid", "title": "Новина" }`. Невідоме поле проєкції повертає `400 Bad Request`. HTML-подання списків також використовує результати цього запиту.

### Потокове читання через курсор

Маршрути `GET /users/cursor` та `GET /articles/cursor` повертають `application/x-ndjson`: кожен рядок є окремим JSON-об'єктом, тому клієнт може обробляти записи поступово. При підключеному Atlas сервер створює Mongoose query cursor через `model.find().select().sort().limit().batchSize().lean().cursor()`, задає проєкцію лише потрібних полів і перебирає курсор через `for await...of`. Документи не збираються в один великий масив, а запис у HTTP-відповідь враховує backpressure.

Параметр `limit` задає кількість записів на сторінку (за замовчуванням `100`, допустимий діапазон `1–1000`). Якщо `hasMore` дорівнює `true`, передайте `nextCursor` як параметр `after`, щоб отримати наступну сторінку. Порядок `_id` стабільний, а фільтр наступної сторінки використовує `_id > after`.

```bash
curl -N 'http://localhost:3000/users/cursor?limit=2'
```

```text
{"type":"item","data":{"id":"uuid-1","name":"Олена"}}
{"type":"item","data":{"id":"uuid-2","name":"Іван"}}
{"type":"meta","count":2,"hasMore":true,"nextCursor":"uuid-2"}
```

Отримання наступної сторінки:

```bash
curl -N 'http://localhost:3000/users/cursor?limit=2&after=uuid-2'
```

Для статей використовуйте `GET /articles/cursor?limit=2`; об'єкт `data` міститиме `id` та `title`. Порожній результат також завершується рядком `meta` з `count: 0`, `hasMore: false` і `nextCursor: null`. Некоректний `limit` або `after` повертає `400 Bad Request`.

### Агрегована статистика

`GET /users/stats` та `GET /articles/stats` виконують MongoDB aggregation pipeline. Етап `$facet` паралельно рахує кількість документів (`$count`) і кількість унікальних значень `name` або `title` (`$group` за полем і наступний `$count`). Підсумковий `$project` повертає стабільну відповідь, у тому числі для порожньої колекції.

```bash
curl http://localhost:3000/users/stats
curl http://localhost:3000/articles/stats
```

Приклад відповіді:

```json
{ "documentCount": 12, "distinctValueCount": 10 }
```

Без `MONGODB_URI` ті самі маршрути працюють із тестовими `Map` сховищами, щоб їх можна було перевіряти локально. Цей режим не використовує MongoDB-курсор або aggregation pipeline.

### Створення одного або багатьох документів

`POST /users` виконує `MongoUser.create()`; для статей відповідно викликається `MongoArticle.create()`.

```bash
curl -X POST http://localhost:3000/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"Олена"}'
```

```json
{ "id": "згенерований-uuid", "name": "Олена" }
```

`POST /users/bulk` виконує `insertMany()`. Тіло має містити непорожній масив `documents`; кожне поле `name` має містити 2–100 символів після обрізання пробілів. Для статей використовуйте `POST /articles/bulk` і поле `title` довжиною 2–200 символів.

```bash
curl -X POST http://localhost:3000/users/bulk \
  -H 'Content-Type: application/json' \
  -d '{"documents":[{"name":"Олена"},{"name":"Іван"}]}'
```

```json
{ "insertedCount": 2, "ids": ["uuid-1", "uuid-2"] }
```

Успішне створення повертає `201 Created`; некоректне тіло — `400 Bad Request`.

### Оновлення одного або багатьох документів

`PATCH /users/:id` викликає `updateOne()` з фільтром за `_id`. Для статей використовується `PATCH /articles/:id` з непорожнім полем `title`.

```bash
curl -X PATCH http://localhost:3000/users/uuid-1 \
  -H 'Content-Type: application/json' \
  -d '{"name":"Олена К."}'
```

```json
{ "id": "uuid-1", "name": "Олена К." }
```

`PATCH /users/bulk` викликає `updateMany()`. Фільтр є обов'язковим і може містити точне значення `name` або `_id`; `update` приймає нове значення `name`. Аналогічно `PATCH /articles/bulk` використовує `title`.

```bash
curl -X PATCH http://localhost:3000/users/bulk \
  -H 'Content-Type: application/json' \
  -d '{"filter":{"name":"Олена"},"update":{"name":"Олена К."}}'
```

```json
{ "matchedCount": 1, "modifiedCount": 1 }
```

### Заміна документа

`PUT /users/:userId` викликає `replaceOne()` за `_id` і замінює документ повністю. У поточній схемі документ користувача складається з `name` та серверного `_id`; для статей використовуйте `PUT /articles/:articleId` з полем `title`.

```bash
curl -X PUT http://localhost:3000/users/uuid-1 \
  -H 'Content-Type: application/json' \
  -d '{"name":"Нове ім’я"}'
```

```json
{ "id": "uuid-1", "name": "Нове ім’я" }
```

### Видалення одного або багатьох документів

`DELETE /users/:userId` виконує `deleteOne()` за `_id` і повертає `204 No Content` без тіла. Маршрут статей: `DELETE /articles/:articleId`.

`DELETE /users/bulk` виконує `deleteMany()` за точним фільтром `name` або `_id`; `DELETE /articles/bulk` фільтрує за `title` або `_id`. Порожній або некоректний фільтр відхиляється, щоб уникнути випадкового видалення всієї колекції.

```bash
curl -X DELETE http://localhost:3000/users/bulk \
  -H 'Content-Type: application/json' \
  -d '{"filter":{"name":"Олена К."}}'
```

```json
{ "deletedCount": 1 }
```

Відповіді помилок є текстовими: `Not Found`, `Bad Request`, `Unauthorized`, `Forbidden` або `Internal Server Error`. GET-маршрути користувачів віддають HTML-сторінки на Pug, а статей — на EJS, якщо клієнт передає `Accept: text/html`. Для API-відповідей передавайте `Accept: application/json` (JSON також використовується за замовчуванням); для текстового представлення JSON передайте `Accept: text/plain`.

## Шаблони та стилі

- `src/views/users/index.pug` і `src/views/users/show.pug` - список і деталі користувачів.
- `src/views/articles/index.ejs` і `src/views/articles/show.ejs` - список і деталі статей.
- `src/public/favicon.ico` - favicon, доступний за адресою `/favicon.ico`.
- `src/public/site.css` - спільні адаптивні стилі, доступні за адресою `/styles/site.css`; темна тема застосовується до HTML-сторінок за cookie.

## Інтеграція з React

API приймає JSON та доступне React-застосунку з іншого origin. За замовчуванням дозволено `http://localhost:5173` (Vite). Змініть `FRONTEND_ORIGIN` у `.env`, якщо frontend має іншу адресу. Для кількох origin перелічіть їх через кому. CORS дозволяє методи `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, заголовки `Content-Type` та `Authorization`, і credentials.

React може виконати вхід, а далі надсилати HttpOnly cookie разом із запитами:

```js
await fetch('http://localhost:3000/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  credentials: 'include',
  body: JSON.stringify({ email, password })
})

const response = await fetch('http://localhost:3000/users', {
  credentials: 'include'
})

if (!response.ok) throw new Error(`API request failed: ${response.status}`)
const users = await response.json()
```

`POST /auth/login` і `POST /auth/register` встановлюють HttpOnly cookie. Браузер керує cookie самостійно, а ресурсні маршрути приймають цю cookie або заголовок Bearer. Для localhost React і API достатньо `credentials: 'include'`; у production перевірте cookie `SameSite`/`Secure` налаштування відповідно до доменів розгортання.

Поточний репозиторій містить backend, але не сам React-клієнт. Перевірки покривають HTTP API, CORS preflight, авторизацію і відповіді, які використовує frontend; окрему взаємодію з React UI можна протестувати після підключення клієнтського репозиторію.

Приклад отримання HTML-сторінки:

```bash
curl -H "Accept: text/html" http://localhost:3000/users
```

## Мідлвари

- логування методу, шляху, HTTP-статусу й тривалості кожного запиту;
- сесії Express через `express-session`;
- локальна Passport Local Strategy з авторизацією за `email` і `password`; користувач серіалізується в сесії;
- захищений маршрут `GET /protected` доступний лише для автентифікованої Passport-сесії;
- middleware маршруту `/users` перевіряє передані `x-api-key` або JWT у Bearer-заголовку; анонімний доступ збережено для сумісності. `/auth/me` вимагає валідний JWT у cookie або Bearer-заголовку;
- перевірка прав доступу для `/articles` через заголовок `x-user-role`;
- спільне middleware валідації непорожніх рядків `name` і `title` для POST/PUT;
- UUID (`crypto.randomUUID()`) для ідентифікаторів нових користувачів і статей;
- обробники `404 Not Found` та `500 Internal Server Error`.

> **Навчальне обмеження:** перевірка ролі через `x-user-role` не є справжньою авторизацією: клієнт може змінити заголовок або передати його довільно. Для реального застосунку роль слід отримувати з перевіреного JWT або серверної сесії й перевіряти на сервері.

## HTTP-заголовки та продуктивність

- Статичні файли обслуговуються з `Content-Type`, `ETag` і `Last-Modified`; CSS кешується браузером на одну годину й підтримує умовні запити (`304 Not Modified`).
- Динамічні сторінки та API-відповіді надсилаються з `Cache-Control: no-store`.
- Відповіді стискаються gzip, коли клієнт це підтримує; Helmet додає стандартні захисні HTTP-заголовки.
- JSON-запити обмежені 100 КБ і перевіряються у strict-режимі. Некоректний JSON повертає `400 Bad Request`, надто великий запит — `413 Payload Too Large`.
- JSON, HTML, CSS і текстові помилки віддаються з відповідними MIME-типами.

## Cookies та JWT

- Реєстрація та вхід встановлюють cookie `authToken` з прапорцем `HttpOnly` і терміном дії 1 година; JWT не повертається в JSON.
- Для production обов'язково задайте стабільний `JWT_SECRET` щонайменше з 32 байтів. У режимі розробки без нього генерується тимчасовий секрет при запуску.
- Паролі зберігаються як scrypt-хеш із випадковою сіллю; облікові записи зберігаються в `auth_users` через Mongoose у Mongo режимі або в пам'яті в memory режимі.
- Тема записується в cookie `siteTheme` на один рік. Запит приймає JSON `{"theme":"dark"}` або `{"theme":"light"}`.

Приклади:

```bash
curl -i -c cookies.txt -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"correct-horse-battery","name":"User"}' \
  http://localhost:3000/auth/register

curl -b cookies.txt http://localhost:3000/auth/me

curl -i -H "Content-Type: application/json" \
  -d '{"theme":"dark"}' \
  http://localhost:3000/preferences/theme
```

Приклад аутентифікації API-ключем:

```bash
curl -H "x-api-key: test-api-key" http://localhost:3000/users
```

Приклад перевірки прав роллю:

```bash
curl -H "x-user-role: editor" \
  -H "Content-Type: application/json" \
  -d '{"title":"Нова стаття"}' \
  http://localhost:3000/articles
```

## Структура MVC

```text
src/
  controllers/  - обробники запитів
  middleware/   - логування, сесії, аутентифікація, валідація й помилки
  models/       - локальні сховища Map та Mongoose-моделі для MongoDB Atlas
  routes/       - маршрути Express
  views/        - Pug- та EJS-шаблони
  public/       - CSS-стилі
  server.mjs    - створення й запуск сервера
```

## Тестування

```bash
npm test
```

Або:

```bash
yarn test
```
