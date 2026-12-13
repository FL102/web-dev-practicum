-- TaskFlow (Flask): задачи, категории, статусы.

DROP TABLE IF EXISTS tasks;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS statuses;

CREATE TABLE statuses (
    id    SERIAL PRIMARY KEY,
    code  VARCHAR(20) NOT NULL UNIQUE,
    title VARCHAR(40) NOT NULL
);

CREATE TABLE categories (
    id    SERIAL PRIMARY KEY,
    title VARCHAR(60) NOT NULL UNIQUE
);

CREATE TABLE tasks (
    id          SERIAL PRIMARY KEY,
    title       VARCHAR(150) NOT NULL,
    description TEXT,
    priority    SMALLINT NOT NULL DEFAULT 2 CHECK (priority BETWEEN 1 AND 3),
    deadline    DATE,
    category_id INTEGER NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
    status_id   INTEGER NOT NULL REFERENCES statuses (id),
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
