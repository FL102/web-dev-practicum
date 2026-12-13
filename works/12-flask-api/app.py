"""TaskFlow API на Flask. Запуск: python app.py"""
import os

import psycopg
from flask import Flask, jsonify
from flask.json.provider import DefaultJSONProvider
from flask_cors import CORS
from werkzeug.exceptions import HTTPException

from database import init_db
from routes import api
from validators import ValidationError


class RussianJSON(DefaultJSONProvider):
    ensure_ascii = False

    @staticmethod
    def default(o):
        # date → "2026-12-14", datetime → "2026-12-10T15:30:00"
        return o.isoformat() if hasattr(o, "isoformat") else DefaultJSONProvider.default(o)


def create_app():
    app = Flask(__name__)
    app.json = RussianJSON(app)
    app.json.sort_keys = False
    CORS(app)
    app.register_blueprint(api)

    @app.errorhandler(ValidationError)
    def bad_data(err):
        return jsonify(error="Проверьте данные", details=err.errors), 400

    @app.errorhandler(psycopg.errors.ForeignKeyViolation)
    def bad_link(err):
        return jsonify(error="Категория с таким category_id не существует"), 409

    @app.errorhandler(psycopg.OperationalError)
    def db_down(err):
        return jsonify(error="База данных недоступна"), 503

    http_messages = {
        400: "Некорректный запрос",
        404: "Такого адреса в API нет",
        405: "Метод не поддерживается",
        415: "Нужен заголовок Content-Type: application/json",
    }

    @app.errorhandler(HTTPException)
    def http(err):
        return jsonify(error=http_messages.get(err.code, err.name)), err.code

    @app.errorhandler(Exception)
    def crash(err):
        app.logger.exception(err)
        return jsonify(error="Внутренняя ошибка сервера"), 500

    @app.cli.command("init-db")
    def init_db_command():
        """flask --app app init-db"""
        init_db()
        print("Таблицы созданы, данные загружены")

    return app


app = create_app()

if __name__ == "__main__":
    app.run(port=int(os.getenv("APP_PORT", "5001")))
