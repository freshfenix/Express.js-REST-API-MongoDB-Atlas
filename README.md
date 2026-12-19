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
PORT=3000
```

Після запуску сервер підключається до MongoDB Atlas через Mongoose. Маршрути `/users` і `/articles` читають відповідні колекції `users` та `articles`, а також підтримують створення, оновлення і видалення записів у базі.

Якщо змінна `MONGODB_URI` не задана, проєкт працює в локальному резервному режимі: дані зберігаються в пам'яті в об'єктах `Map`. Це використовується для запуску без Atlas і тестового режиму.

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
- `GET /users` - отримати список користувачів.
- `POST /users` - створити користувача.
- `GET /users/:userId` - отримати користувача.
- `PUT /users/:userId` - оновити користувача.
- `DELETE /users/:userId` - видалити користувача.
- `GET /articles` - отримати список статей.
- `POST /articles` - створити статтю.
- `GET /articles/:articleId` - отримати статтю.
- `PUT /articles/:articleId` - оновити статтю.
- `DELETE /articles/:articleId` - видалити статтю.
- `POST /auth/register` - зареєструвати обліковий запис за `email`, `password` (щонайменше 8 символів) та необов'язковим `name`.
- `POST /auth/login` - увійти за `email` і `password`.
- `GET /auth/me` - отримати профіль з валідним JWT у cookie або заголовку Bearer.
- `POST /auth/logout` - видалити cookie авторизації.
- `GET /protected` - захищений маршрут для сесії, створеної Passport.
- `GET /preferences/theme` і `POST /preferences/theme` - отримати або зберегти тему `light` чи `dark` у cookie.

При роботі з MongoDB Atlas GET-маршрути повертають дані з колекцій бази. JSON-відповідь містить ідентифікатор у полі `id`, а HTML-відповідь відображає отримані записи через Pug або EJS.

Відповіді помилок є текстовими: `Not Found`, `Bad Request`, `Unauthorized`, `Forbidden` або `Internal Server Error`. GET-маршрути користувачів віддають HTML-сторінки на Pug, а статей — на EJS, якщо клієнт передає `Accept: text/html`. Для API-відповідей передавайте `Accept: application/json` (JSON також використовується за замовчуванням); для текстового представлення JSON передайте `Accept: text/plain`.

## Шаблони та стилі

- `src/views/users/index.pug` і `src/views/users/show.pug` - список і деталі користувачів.
- `src/views/articles/index.ejs` і `src/views/articles/show.ejs` - список і деталі статей.
- `src/public/favicon.ico` - favicon, доступний за адресою `/favicon.ico`.
- `src/public/site.css` - спільні адаптивні стилі, доступні за адресою `/styles/site.css`; темна тема застосовується до HTML-сторінок за cookie.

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
- Паролі зберігаються у вигляді хешу scrypt, а облікові записи в цьому навчальному проєкті зберігаються в пам'яті.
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
