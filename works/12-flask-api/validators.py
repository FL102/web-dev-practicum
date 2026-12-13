"""Проверка данных задачи."""
from datetime import date

PRIORITY = {"low": 1, "medium": 2, "high": 3}


class ValidationError(Exception):
    def __init__(self, errors):
        super().__init__("Ошибка в данных задачи")
        self.errors = errors


def check_task(data):
    """Возвращает словарь для SQL или выбрасывает ValidationError."""
    if not isinstance(data, dict):
        raise ValidationError({"body": "Нужен JSON-объект"})
    errors = {}

    title = data.get("title")
    if not isinstance(title, str) or len(title.strip()) < 3:
        errors["title"] = "Название не короче 3 символов"
    elif len(title) > 150:
        errors["title"] = "Название не длиннее 150 символов"

    description = data.get("description")
    if description is not None and not isinstance(description, str):
        errors["description"] = "Описание должно быть строкой"

    priority = data.get("priority", "medium")
    if priority not in PRIORITY:
        errors["priority"] = "Приоритет: low, medium или high"

    deadline = data.get("deadline")
    if deadline is not None:
        try:
            date.fromisoformat(deadline)
        except (TypeError, ValueError):
            errors["deadline"] = "Срок в формате ГГГГ-ММ-ДД"

    category_id = data.get("category_id")
    if not isinstance(category_id, int) or isinstance(category_id, bool) or category_id < 1:
        errors["category_id"] = "Укажите category_id — номер категории"

    status = data.get("status", "new")
    if not isinstance(status, str) or not status:
        errors["status"] = "Статус — код из /api/statuses"

    if errors:
        raise ValidationError(errors)
    return {
        "title": title.strip(),
        "description": description,
        "priority": PRIORITY[priority],
        "deadline": deadline,
        "category_id": category_id,
        "status": status,
    }
