import * as categories from '../services/categoryService.js'
import { positiveId, validateCategory } from '../validators/taskValidator.js'

export async function getCategories(req, res) {
  res.json(await categories.list())
}

export async function createCategory(req, res) {
  res.status(201).json(await categories.create(validateCategory(req.body)))
}

export async function updateCategory(req, res) {
  res.json(await categories.update(positiveId(req.params.id), validateCategory(req.body)))
}

export async function deleteCategory(req, res) {
  await categories.remove(positiveId(req.params.id))
  res.status(204).send()
}

export async function getStatuses(req, res) {
  res.json(await categories.statuses())
}
