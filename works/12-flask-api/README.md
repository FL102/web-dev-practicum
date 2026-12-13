# Практическая работа № 12. Разработка backend-приложения на Python Flask с использованием PostgreSQL

- **Студентка:** Ковалева Анастасия Андреевна
- **Группа:** ИСТ-35
- **Вариант:** 1. Список задач
- **Репозиторий:** https://github.com/FL102/web-dev-practicum/tree/main/works/12-flask-api

## Описание

Flask API для управления задачами. Три таблицы PostgreSQL: задачи, категории и статусы. API
отдаёт список задач и одну задачу, создаёт, изменяет и удаляет задачи, фильтрует их по статусу и
категории, показывает список категорий и статусов. Данные принимаются и возвращаются в JSON.

Вариант небольшой, поэтому выбрана упрощённая структура проекта из методички: отдельные файлы
`app.py`, `database.py`, `routes.py`, `validators.py`.

## Технологии

Python 3.12+, Flask 3.1, psycopg 3, PostgreSQL 17, python-dotenv, flask-cors, pytest.

## Таблицы

| Таблица | Поля |
|---|---|
| `statuses` | id, code (UNIQUE), title — «Новая», «В работе», «Выполнена» |
| `categories` | id, title (UNIQUE) |
| `tasks` | id, title, description, priority (1–3, CHECK), deadline, category_id → categories, status_id → statuses, created_at |

Связи: у каждой задачи одна категория и один статус. Категорию с задачами удалить нельзя
(`ON DELETE RESTRICT`).

## Как запустить

```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env          # пароль PostgreSQL
createdb -U postgres taskflow_flask
flask --app app init-db
python app.py                   # http://localhost:5001/api/tasks
```

Тесты (база `taskflow_flask_test` пересоздаётся перед каждым тестом):

```bash
createdb -U postgres taskflow_flask_test
pytest -v
```

## API

| Метод | Путь | Назначение |
|---|---|---|
| GET | `/api/tasks` | список задач, сортировка по сроку |
| GET | `/api/tasks?status=done` | фильтр по статусу (`new`, `in_progress`, `done`) |
| GET | `/api/tasks?category_id=2` | фильтр по категории |
| GET | `/api/tasks/<id>` | задача по ID |
| POST | `/api/tasks` | создать задачу |
| PUT | `/api/tasks/<id>` | изменить задачу |
| DELETE | `/api/tasks/<id>` | удалить задачу |
| GET | `/api/categories` | категории с количеством задач |
| GET | `/api/statuses` | справочник статусов |

Тело POST и PUT:

```json
{
  "title": "Сдать ПР №12",
  "description": "Flask + PostgreSQL",
  "priority": "high",
  "deadline": "2026-12-25",
  "category_id": 2,
  "status": "new"
}
```

`priority` в API передаётся словами (`low`, `medium`, `high`), в базе хранится числом 1–3.

## Ошибки

| Ситуация | Код | Ответ |
|---|---|---|
| неверные поля, неизвестный статус, некорректный JSON | 400 | `{"error": "Проверьте данные", "details": {...}}` |
| задача не найдена | 404 | `{"error": "Задача 15 не найдена"}` |
| категории с таким ID нет | 409 | `{"error": "Категория с таким category_id не существует"}` |
| база данных недоступна | 503 | `{"error": "База данных недоступна"}` |

## Файлы

```
12-flask-api/
├── app.py            создание приложения, обработчики ошибок, команда init-db
├── database.py       подключение к PostgreSQL и выполнение SQL
├── routes.py         маршруты /api/...
├── validators.py     проверка данных задачи
├── sql/schema.sql, sql/seed.sql
├── tests/test_tasks.py
├── requirements.txt
└── .env.example
```
