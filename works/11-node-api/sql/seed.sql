-- Начальные данные. Сроки задач считаются от текущей даты,
-- поэтому в базе всегда есть и активные, и просроченные задачи.

INSERT INTO statuses (id, code, name) VALUES
    (1, 'new', 'Новая'),
    (2, 'in_progress', 'В работе'),
    (3, 'done', 'Выполнена');

INSERT INTO categories (name, color) VALUES
    ('Учёба', '#3b82f6'),
    ('Проект', '#16a34a'),
    ('Личное', '#9333ea'),
    ('Разработка', '#ea580c');

INSERT INTO tasks (title, description, priority, due_date, category_id, status_id, created_at, completed_at) VALUES
    ('Подготовить презентацию',          'Тема: React-компоненты',                   'high',   CURRENT_DATE,      1, 2, NOW() - INTERVAL '6 days', NULL),
    ('Изучить хуки useState и useEffect', 'Практическая работа №10',                  'medium', CURRENT_DATE,      1, 3, NOW() - INTERVAL '9 days', NOW() - INTERVAL '1 day'),
    ('Созвон с командой проекта',        'Распределить задачи на неделю',            'medium', CURRENT_DATE + 1,  2, 1, NOW() - INTERVAL '2 days', NULL),
    ('Практическая работа №11',          'REST API на Node.js и PostgreSQL',         'high',   CURRENT_DATE + 3,  2, 2, NOW() - INTERVAL '3 days', NULL),
    ('Прочитать документацию Express',   'Разделы про маршруты и middleware',        'low',    CURRENT_DATE + 5,  3, 1, NOW() - INTERVAL '1 day',  NULL),
    ('Сверстать страницу настроек',      'Адаптив под телефон',                      'medium', CURRENT_DATE + 7,  4, 1, NOW() - INTERVAL '1 day',  NULL),
    ('Отправить отчёт по практике',      'Формат PDF',                               'high',   CURRENT_DATE - 1,  1, 3, NOW() - INTERVAL '8 days', NOW() - INTERVAL '2 days'),
    ('Подготовиться к экзамену',         'Повторить основные темы',                  'high',   CURRENT_DATE - 2,  1, 2, NOW() - INTERVAL '10 days', NULL),
    ('Записаться в спортзал',            'Абонемент на месяц',                       'low',    CURRENT_DATE - 4,  3, 1, NOW() - INTERVAL '12 days', NULL),
    ('Исправить ошибки в форме',         'Проверка email и телефона',                'medium', CURRENT_DATE - 3,  4, 3, NOW() - INTERVAL '7 days', NOW() - INTERVAL '3 days'),
    ('Собрать требования к API',         'Список эндпоинтов для бэкенда',            'medium', CURRENT_DATE - 6,  2, 3, NOW() - INTERVAL '14 days', NOW() - INTERVAL '6 days'),
    ('Купить подарок сестре',            NULL,                                       'low',    NULL,              3, 1, NOW() - INTERVAL '1 day',  NULL);
