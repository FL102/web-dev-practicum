"""Работа с PostgreSQL: подключение и выполнение запросов."""
import os
from contextlib import contextmanager

import psycopg
from dotenv import load_dotenv
from psycopg.rows import dict_row

load_dotenv()


def conninfo():
    password = os.getenv("DB_PASSWORD")
    if not password:
        raise RuntimeError("В .env не указан DB_PASSWORD")
    return psycopg.conninfo.make_conninfo(
        host=os.getenv("DB_HOST", "localhost"),
        port=os.getenv("DB_PORT", "5432"),
        dbname=os.getenv("DB_NAME", "taskflow_flask"),
        user=os.getenv("DB_USER", "postgres"),
        password=password,
    )


@contextmanager
def cursor():
    """Открывает соединение, отдаёт курсор, фиксирует транзакцию или откатывает её при ошибке."""
    with psycopg.connect(conninfo(), row_factory=dict_row) as conn:
        with conn.cursor() as cur:
            yield cur


def query(sql, params=None, one=False):
    with cursor() as cur:
        cur.execute(sql, params)
        if cur.description is None:
            return cur.rowcount
        return cur.fetchone() if one else cur.fetchall()


def init_db():
    """Создаёт таблицы и заполняет их тестовыми данными."""
    here = os.path.dirname(os.path.abspath(__file__))
    with cursor() as cur:
        for name in ("schema.sql", "seed.sql"):
            with open(os.path.join(here, "sql", name), encoding="utf-8") as f:
                cur.execute(f.read())
