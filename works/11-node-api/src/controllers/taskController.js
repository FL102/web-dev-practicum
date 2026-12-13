import * as tasks from '../services/taskService.js'
import { ApiError } from '../middleware/apiError.js'
import { PRIORITIES, STATUS_CODES, positiveId, validateTask } from '../validators/taskValidator.js'

const SORTS = ['created_at', 'due_date', 'priority']

// GET /api/tasks?search=&category_id=&status=&priority=&overdue=true&sort=&order=
export async function getTasks(req, res) {
  const { search, category_id, status, priority, overdue, sort = 'created_at', order = 'desc' } = req.query
  if (status && !STATUS_CODES.includes(status)) throw ApiError.badRequest(`status: ${STATUS_CODES.join(', ')}`)
  if (priority && !PRIORITIES.includes(priority)) throw ApiError.badRequest(`priority: ${PRIORITIES.join(', ')}`)
  if (!SORTS.includes(sort)) throw ApiError.badRequest(`sort: ${SORTS.join(', ')}`)
  if (!['asc', 'desc'].includes(order)) throw ApiError.badRequest('order: asc или desc')
  const items = await tasks.list({
    search: search?.trim(),
    categoryId: category_id ? positiveId(category_id, 'category_id') : undefined,
    status,
    priority,
    overdue: overdue === 'true',
    sort,
    order,
  })
  res.json({ total: items.length, tasks: items })
}

export async function getTask(req, res) {
  res.json(await tasks.getById(positiveId(req.params.id)))
}

export async function createTask(req, res) {
  const task = await tasks.create(validateTask(req.body))
  res.status(201).json(task)
}

export async function replaceTask(req, res) {
  const id = positiveId(req.params.id)
  res.json(await tasks.replace(id, validateTask(req.body)))
}

// PATCH /api/tasks/:id/status  { "status": "done" }
export async function changeStatus(req, res) {
  const id = positiveId(req.params.id)
  const { status } = req.body ?? {}
  if (!STATUS_CODES.includes(status)) throw ApiError.badRequest('Неверный статус', { status: `Допустимо: ${STATUS_CODES.join(', ')}` })
  res.json(await tasks.changeStatus(id, status))
}

export async function deleteTask(req, res) {
  await tasks.remove(positiveId(req.params.id))
  res.status(204).send()
}

export async function getStats(req, res) {
  res.json(await tasks.stats())
}
