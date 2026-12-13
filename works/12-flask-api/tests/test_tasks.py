"""Тесты API. Используют отдельную базу taskflow_flask_test."""
import os
import sys

import pytest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ["DB_NAME"] = os.getenv("TEST_DB_NAME", "taskflow_flask_test")

from app import app as flask_app  # noqa: E402
from database import init_db  # noqa: E402

NEW_TASK = {"title": "Сдать ПР №12", "priority": "high", "deadline": "2026-12-25", "category_id": 2}


@pytest.fixture
def client():
    init_db()
    flask_app.config["TESTING"] = True
    return flask_app.test_client()


def test_list(client):
    res = client.get("/api/tasks")
    assert res.status_code == 200
    assert res.json["total"] == 7
    assert res.json["tasks"][0]["deadline"] == "2026-12-03"


def test_filter_by_status(client):
    res = client.get("/api/tasks?status=done")
    assert [t["title"] for t in res.json["tasks"]] == ["Исправить ошибки в форме", "Отправить отчёт по практике"]
    assert client.get("/api/tasks?status=archived").status_code == 400


def test_get_by_id(client):
    res = client.get("/api/tasks/2")
    assert res.json["category"] == "Проект"
    assert res.json["priority"] == "high"
    assert client.get("/api/tasks/100").status_code == 404


def test_create(client):
    res = client.post("/api/tasks", json=NEW_TASK)
    assert res.status_code == 201
    assert res.json["status"] == "new"
    assert client.get("/api/tasks").json["total"] == 8


def test_create_invalid(client):
    res = client.post("/api/tasks", json={"title": "ok", "priority": "urgent", "deadline": "завтра"})
    assert res.status_code == 400
    assert set(res.json["details"]) == {"title", "priority", "deadline", "category_id"}


def test_create_unknown_category(client):
    res = client.post("/api/tasks", json={**NEW_TASK, "category_id": 77})
    assert res.status_code == 409


def test_update(client):
    res = client.put("/api/tasks/3", json={**NEW_TASK, "title": "Прочитать документацию", "status": "done"})
    assert res.status_code == 200
    assert res.json["status"] == "done"
    assert client.put("/api/tasks/300", json=NEW_TASK).status_code == 404


def test_delete(client):
    assert client.delete("/api/tasks/7").status_code == 204
    assert client.get("/api/tasks/7").status_code == 404


def test_categories(client):
    res = client.get("/api/categories")
    assert [c["title"] for c in res.json] == ["Учёба", "Проект", "Личное", "Разработка"]
    assert res.json[0]["tasks"] == 2


def test_broken_json(client):
    res = client.post("/api/tasks", data="{oops", content_type="application/json")
    assert res.status_code == 400
