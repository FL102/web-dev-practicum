import { ApiError } from '../middleware/apiError.js'

export const PRIORITIES = ['low', 'medium', 'high']
export const STATUS_CODES = ['new', 'in_progress', 'done']
const DATE = /^\d{4}-\d{2}-\d{2}$/

// Declarative rules: every field has a check and a message.
const rules = {
  title: { required: true, test: (v) => typeof v === 'string' && v.trim().length >= 3 && v.trim().length <= 150, message: 'Название обязательно: от 3 до 150 символов' },
  description: { test: (v) => v === null || (typeof v === 'string' && v.length <= 2000), message: 'Описание — строка до 2000 символов' },
  priority: { test: (v) => PRIORITIES.includes(v), message: `Приоритет: ${PRIORITIES.join(', ')}` },
  due_date: { test: (v) => v === null || (DATE.test(v) && !Number.isNaN(Date.parse(v))), message: 'Срок — дата ГГГГ-ММ-ДД или null' },
  category_id: { test: (v) => v === null || (Number.isInteger(v) && v > 0), message: 'category_id — целое положительное число или null' },
  status: { test: (v) => STATUS_CODES.includes(v), message: `Статус: ${STATUS_CODES.join(', ')}` },
}

export function validateTask(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) throw ApiError.badRequest('Ожидается JSON-объект задачи')
  const fields = {}
  for (const [name, rule] of Object.entries(rules)) {
    const value = body[name]
    if (value === undefined) {
      if (rule.required) fields[name] = rule.message
    } else if (!rule.test(value)) fields[name] = rule.message
  }
  const unknown = Object.keys(body).filter((k) => !(k in rules))
  if (unknown.length) fields._unknown = `Неизвестные поля: ${unknown.join(', ')}`
  if (Object.keys(fields).length) throw ApiError.badRequest('Данные задачи заполнены неверно', fields)
  return {
    title: body.title.trim(),
    description: body.description ?? null,
    priority: body.priority ?? 'medium',
    due_date: body.due_date ?? null,
    category_id: body.category_id ?? null,
    status: body.status ?? 'new',
  }
}

export function validateCategory(body) {
  const fields = {}
  if (typeof body?.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 60) fields.name = 'Название категории: от 2 до 60 символов'
  if (body?.color !== undefined && !/^#[0-9a-fA-F]{6}$/.test(body.color)) fields.color = 'Цвет в формате #RRGGBB'
  if (Object.keys(fields).length) throw ApiError.badRequest('Данные категории заполнены неверно', fields)
  return { name: body.name.trim(), color: body.color ?? '#5b3fd9' }
}

export function positiveId(raw, name = 'id') {
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0) throw ApiError.badRequest(`${name} должен быть целым положительным числом`)
  return id
}
