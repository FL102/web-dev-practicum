import { db } from '../db/index.js'
import { ApiError } from '../middleware/apiError.js'

const VIEW = `
  SELECT t.id, t.title, t.description, t.priority, t.due_date,
         t.category_id, c.name AS category, c.color AS category_color,
         s.code AS status, s.name AS status_name,
         (t.due_date < CURRENT_DATE AND s.code <> 'done') AS is_overdue,
         t.created_at, t.updated_at, t.completed_at
    FROM tasks t
    JOIN statuses s ON s.id = t.status_id
    LEFT JOIN categories c ON c.id = t.category_id`

const ORDER = {
  created_at: 't.created_at',
  due_date: 't.due_date',
  priority: "CASE t.priority WHEN 'high' THEN 3 WHEN 'medium' THEN 2 ELSE 1 END",
}

export async function list({ search, categoryId, status, priority, overdue, sort = 'created_at', order = 'desc' }) {
  const conditions = []
  const values = []
  const param = (v) => {
    values.push(v)
    return `$${values.length}`
  }
  if (search) conditions.push(`(t.title ILIKE ${param(`%${search}%`)} OR t.description ILIKE $${values.length})`)
  if (categoryId) conditions.push(`t.category_id = ${param(categoryId)}`)
  if (status) conditions.push(`s.code = ${param(status)}`)
  if (priority) conditions.push(`t.priority = ${param(priority)}`)
  if (overdue) conditions.push(`t.due_date < CURRENT_DATE AND s.code <> 'done'`)
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
  const direction = order === 'asc' ? 'ASC' : 'DESC'
  const { rows } = await db.query(`${VIEW} ${where} ORDER BY ${ORDER[sort]} ${direction} NULLS LAST, t.id`, values)
  return rows
}

export async function getById(id) {
  const { rows } = await db.query(`${VIEW} WHERE t.id = $1`, [id])
  if (!rows[0]) throw ApiError.notFound(`Задача с id=${id} не найдена`)
  return rows[0]
}

async function statusId(code) {
  const { rows } = await db.query('SELECT id FROM statuses WHERE code = $1', [code])
  return rows[0].id
}

export async function create(task) {
  const { rows } = await db.query(
    `INSERT INTO tasks (title, description, priority, due_date, category_id, status_id, completed_at)
     VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $7 = 'done' THEN NOW() END)
     RETURNING id`,
    [task.title, task.description, task.priority, task.due_date, task.category_id, await statusId(task.status), task.status],
  )
  return getById(rows[0].id)
}

// PUT replaces all editable fields of the task.
export async function replace(id, task) {
  const { rowCount } = await db.query(
    `UPDATE tasks
        SET title = $2, description = $3, priority = $4, due_date = $5, category_id = $6, status_id = $7,
            completed_at = CASE WHEN $8 = 'done' THEN COALESCE(completed_at, NOW()) END,
            updated_at = NOW()
      WHERE id = $1`,
    [id, task.title, task.description, task.priority, task.due_date, task.category_id, await statusId(task.status), task.status],
  )
  if (!rowCount) throw ApiError.notFound(`Задача с id=${id} не найдена`)
  return getById(id)
}

// Status change: "done" stores the completion time, going back clears it.
export async function changeStatus(id, code) {
  const { rowCount } = await db.query(
    `UPDATE tasks
        SET status_id = (SELECT id FROM statuses WHERE code = $2),
            completed_at = CASE WHEN $2 = 'done' THEN NOW() END,
            updated_at = NOW()
      WHERE id = $1`,
    [id, code],
  )
  if (!rowCount) throw ApiError.notFound(`Задача с id=${id} не найдена`)
  return getById(id)
}

export async function remove(id) {
  const { rowCount } = await db.query('DELETE FROM tasks WHERE id = $1', [id])
  if (!rowCount) throw ApiError.notFound(`Задача с id=${id} не найдена`)
}

export async function stats() {
  const { rows } = await db.query(`
    SELECT COUNT(*)::int                                                           AS total,
           COUNT(*) FILTER (WHERE s.code = 'done')::int                             AS done,
           COUNT(*) FILTER (WHERE s.code <> 'done')::int                            AS active,
           COUNT(*) FILTER (WHERE s.code = 'in_progress')::int                      AS in_progress,
           COUNT(*) FILTER (WHERE t.due_date < CURRENT_DATE AND s.code <> 'done')::int AS overdue
      FROM tasks t JOIN statuses s ON s.id = t.status_id`)
  const byCategory = await db.query(`
    SELECT c.id, c.name, COUNT(t.id)::int AS total,
           COUNT(t.id) FILTER (WHERE t.status_id = 3)::int AS done
      FROM categories c LEFT JOIN tasks t ON t.category_id = c.id
     GROUP BY c.id ORDER BY c.id`)
  const s = rows[0]
  return { ...s, done_percent: s.total ? Math.round((s.done / s.total) * 100) : 0, by_category: byCategory.rows }
}
