-- База данных планировщика задач TaskFlow.
-- categories 1—N tasks, statuses 1—N tasks.

DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS statuses;
DROP TABLE IF EXISTS categories;

CREATE TABLE categories (
    id     SERIAL PRIMARY KEY,
    name   VARCHAR(60) NOT NULL UNIQUE,
    color  CHAR(7) NOT NULL DEFAULT '#5b3fd9' CHECK (color ~ '^#[0-9a-fA-F]{6}$')
);

-- Справочник статусов: код используется в API, название — в интерфейсе.
CREATE TABLE statuses (
    id    SMALLINT PRIMARY KEY,
    code  VARCHAR(20) NOT NULL UNIQUE,
    name  VARCHAR(40) NOT NULL
);

CREATE TABLE tasks (
    id            SERIAL PRIMARY KEY,
    title         VARCHAR(150) NOT NULL CHECK (char_length(btrim(title)) >= 3),
    description   TEXT,
    priority      VARCHAR(10) NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
    due_date      DATE,
    category_id   INTEGER REFERENCES categories (id) ON DELETE RESTRICT,
    status_id     SMALLINT NOT NULL DEFAULT 1 REFERENCES statuses (id),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at  TIMESTAMPTZ
);

CREATE INDEX tasks_status_idx ON tasks (status_id);
CREATE INDEX tasks_category_idx ON tasks (category_id);
CREATE INDEX tasks_due_idx ON tasks (due_date);
