# Практическая работа № 11. Разработка backend-приложения на Node.js с использованием PostgreSQL

- **Студентка:** Ковалева Анастасия Андреевна
- **Группа:** ИСТ-35
- **Вариант:** 1. Список задач
- **Репозиторий:** https://github.com/FL102/web-dev-practicum/tree/main/works/11-node-api

## Описание

TaskFlow API — сервер для управления личными задачами. Задачи хранятся в PostgreSQL вместе с
категориями и справочником статусов. API позволяет создавать, читать, заменять и удалять задачи,
менять их статус (в том числе возвращать выполненную задачу в работу), искать и фильтровать
задачи, сортировать их и получать статистику. Ответы в JSON, ошибки с понятным текстом и
правильным HTTP-статусом.

## Технологии

Node.js 20+, Express 5, PostgreSQL 17, `pg`, `dotenv`, `cors`. Тесты: `node:test` + `supertest`.

## Схема базы данных

```
categories (id, name, color)          statuses (id, code, name)
      1                                      1
      │                                      │
      └──────────< tasks >───────────────────┘
   id, title, description, priority, due_date,
   category_id, status_id, created_at, updated_at, completed_at
```

- `statuses`: `new` — «Новая», `in_progress` — «В работе», `done` — «Выполнена».
- `tasks.priority`: `low`, `medium`, `high` (ограничение CHECK).
- Название задачи не короче 3 символов (CHECK), цвет категории в формате `#RRGGBB`.
- Категорию, в которой есть задачи, удалить нельзя (`ON DELETE RESTRICT`).
- В `seed.sql` сроки задач задаются от `CURRENT_DATE`, поэтому в базе всегда есть просроченные
  и предстоящие задачи.

## Запуск

```bash
createdb -U postgres taskflow
cp .env.example .env      # указать пароль
npm install
npm run db:init
npm run dev               # http://localhost:4000/api
```

Тесты работают на отдельной базе `taskflow_test`:

```bash
createdb -U postgres taskflow_test
npm test
```

## Эндпоинты

| Метод | Адрес | Описание |
|---|---|---|
| GET | `/api/tasks` | список задач. Параметры: `search`, `category_id`, `status`, `priority`, `overdue=true`, `sort` (`created_at`, `due_date`, `priority`), `order` (`asc`, `desc`) |
| GET | `/api/tasks/stats` | всего, выполнено, активных, в работе, просрочено, процент выполнения, разбивка по категориям |
| GET | `/api/tasks/:id` | одна задача |
| POST | `/api/tasks` | создать задачу |
| PUT | `/api/tasks/:id` | заменить задачу целиком |
| PATCH | `/api/tasks/:id/status` | сменить статус: `{ "status": "done" }` |
| DELETE | `/api/tasks/:id` | удалить задачу |
| GET / POST | `/api/categories` | список категорий с числом задач, новая категория |
| PUT / DELETE | `/api/categories/:id` | изменить, удалить категорию |
| GET | `/api/statuses` | справочник статусов |

Тело запроса на создание:

```json
{
  "title": "Сдать практическую работу №11",
  "description": "REST API + PostgreSQL",
  "priority": "high",
  "due_date": "2026-12-20",
  "category_id": 1
}
```

Все запросы для проверки собраны в `requests.http`.

## Обработка ошибок

| Когда | Код | Пример ответа |
|---|---|---|
| неверные поля задачи | 400 | `{ "error": "Данные задачи заполнены неверно", "fields": { "title": "..." } }` |
| id не число, неверный фильтр, битый JSON | 400 | `{ "error": "id должен быть целым положительным числом" }` |
| задача или категория не найдена | 404 | `{ "error": "Задача с id=50 не найдена" }` |
| несуществующая категория, дубликат, удаление используемой категории | 409 | `{ "error": "Категорию нельзя удалить: в ней 4 задач(и)" }` |
| PostgreSQL недоступен | 503 | `{ "error": "Сервис базы данных временно недоступен" }` |

## Структура

```
11-node-api/
├── src/
│   ├── routes/         tasks.js, categories.js
│   ├── controllers/    разбор запроса и ответ
│   ├── services/       SQL-запросы
│   ├── validators/     правила проверки задач и категорий
│   ├── middleware/     ApiError и обработчик ошибок
│   ├── db/index.js     пул соединений, настройки из .env
│   ├── app.js
│   └── server.js
├── sql/schema.sql, sql/seed.sql
├── scripts/initDb.js
├── tests/tasks.test.js
├── requests.http
└── .env.example
```

`.env` с паролем закрыт от публикации в `.gitignore`.
