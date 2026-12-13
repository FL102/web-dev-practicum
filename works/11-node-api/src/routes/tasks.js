import { Router } from 'express'
import { changeStatus, createTask, deleteTask, getStats, getTask, getTasks, replaceTask } from '../controllers/taskController.js'

export const tasksRouter = Router()
  .get('/', getTasks)
  .get('/stats', getStats)
  .get('/:id', getTask)
  .post('/', createTask)
  .put('/:id', replaceTask)
  .patch('/:id/status', changeStatus)
  .delete('/:id', deleteTask)
