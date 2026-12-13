import { Router } from 'express'
import { createCategory, deleteCategory, getCategories, updateCategory } from '../controllers/categoryController.js'

export const categoriesRouter = Router()
  .get('/', getCategories)
  .post('/', createCategory)
  .put('/:id', updateCategory)
  .delete('/:id', deleteCategory)
