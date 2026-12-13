"""Маршруты REST API задач."""
from flask import Blueprint, jsonify, request

from database import query
from validators import PRIORITY, ValidationError, check_task

api = Blueprint("api", __name__, url_prefix="/api")

PRIORITY_NAME = {v: k for k, v in PRIORITY.items()}

TASK_SQL = """
    SELECT t.id, t.title, t.description, t.priority, t.deadline, t.created_at,
           t.category_id, c.title AS category, s.code AS status, s.title AS status_title
      FROM tasks t
      JOIN categories c ON c.id = t.category_id
      JOIN statuses s ON s.id = t.status_id
"""


def to_json(task):
    task = dict(task)
    task["priority"] = PRIORITY_NAME[task["priority"]]
    return task


def find_task(task_id):
    task = query(TASK_SQL + " WHERE t.id = %s", (task_id,), one=True)
    return to_json(task) if task else None


def status_id(code):
    row = query("SELECT id FROM statuses WHERE code = %s", (code,), one=True)
    if row is None:
        codes = [r["code"] for r in query("SELECT code FROM statuses ORDER BY id")]
        raise ValidationError({"status": f"Неизвестный статус. Допустимо: {', '.join(codes)}"})
    return row["id"]


def body():
    data = request.get_json(silent=True)
    if data is None:
        raise ValidationError({"body": "Тело запроса должно быть корректным JSON"})
    return data


@api.get("/tasks")
def list_tasks():
    """Список задач; ?status=done — фильтр по статусу, ?category_id=1 — по категории."""
    sql, params, where = TASK_SQL, [], []
    status = request.args.get("status")
    if status:
        status_id(status)  # 400, если статуса нет
        where.append("s.code = %s")
        params.append(status)
    category = request.args.get("category_id", type=int)
    if category:
        where.append("t.category_id = %s")
        params.append(category)
    if where:
        sql += " WHERE " + " AND ".join(where)
    tasks = [to_json(t) for t in query(sql + " ORDER BY t.deadline NULLS LAST, t.id", params)]
    return jsonify(total=len(tasks), tasks=tasks)


@api.get("/tasks/<int:task_id>")
def get_task(task_id):
    task = find_task(task_id)
    if task is None:
        return jsonify(error=f"Задача {task_id} не найдена"), 404
    return jsonify(task)


@api.post("/tasks")
def create_task():
    data = check_task(body())
    data["status_id"] = status_id(data.pop("status"))
    row = query(
        """INSERT INTO tasks (title, description, priority, deadline, category_id, status_id)
           VALUES (%(title)s, %(description)s, %(priority)s, %(deadline)s, %(category_id)s, %(status_id)s)
           RETURNING id""",
        data, one=True,
    )
    return jsonify(find_task(row["id"])), 201


@api.put("/tasks/<int:task_id>")
def update_task(task_id):
    if find_task(task_id) is None:
        return jsonify(error=f"Задача {task_id} не найдена"), 404
    data = check_task(body())
    data["status_id"] = status_id(data.pop("status"))
    query(
        """UPDATE tasks SET title = %(title)s, description = %(description)s, priority = %(priority)s,
                  deadline = %(deadline)s, category_id = %(category_id)s, status_id = %(status_id)s
            WHERE id = %(id)s""",
        {**data, "id": task_id},
    )
    return jsonify(find_task(task_id))


@api.delete("/tasks/<int:task_id>")
def delete_task(task_id):
    if query("DELETE FROM tasks WHERE id = %s", (task_id,)) == 0:
        return jsonify(error=f"Задача {task_id} не найдена"), 404
    return "", 204


@api.get("/categories")
def list_categories():
    rows = query("""
        SELECT c.id, c.title, COUNT(t.id) AS tasks
          FROM categories c LEFT JOIN tasks t ON t.category_id = c.id
         GROUP BY c.id ORDER BY c.id""")
    return jsonify(rows)


@api.get("/statuses")
def list_statuses():
    return jsonify(query("SELECT code, title FROM statuses ORDER BY id"))
