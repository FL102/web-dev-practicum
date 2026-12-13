import { db } from '../db/index.js'
import { ApiError } from '../middleware/apiError.js'

export async function list() {
  const { rows } = await db.query(`
    SELECT c.*, COUNT(t.id)::int AS tasks_count
      FROM categories c LEFT JOIN tasks t ON t.category_id = c.id
     GROUP BY c.id ORDER BY c.id`)
  return rows
}

export async function create({ name, color }) {
  const { rows } = await db.query('INSERT INTO categories (name, color) VALUES ($1, $2) RETURNING *', [name, color])
  return rows[0]
}

export async function update(id, { name, color }) {
  const { rows } = await db.query('UPDATE categories SET name = $2, color = $3 WHERE id = $1 RETURNING *', [id, name, color])
  if (!rows[0]) throw ApiError.notFound(`Категория с id=${id} не найдена`)
  return rows[0]
}

// A category with tasks cannot be removed (ON DELETE RESTRICT); the
// error is turned into a clear message here.
export async function remove(id) {
  const used = await db.query('SELECT COUNT(*)::int AS n FROM tasks WHERE category_id = $1', [id])
  if (used.rows[0].n > 0) throw ApiError.conflict(`Категорию нельзя удалить: в ней ${used.rows[0].n} задач(и)`)
  const { rowCount } = await db.query('DELETE FROM categories WHERE id = $1', [id])
  if (!rowCount) throw ApiError.notFound(`Категория с id=${id} не найдена`)
}

export async function statuses() {
  const { rows } = await db.query('SELECT code, name FROM statuses ORDER BY id')
  return rows
}
