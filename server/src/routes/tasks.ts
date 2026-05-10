import { Router } from 'express'
import { authenticate } from '../middleware/authenticate'
import {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  reorderTasks,
} from '../controllers/tasksController'

export const tasksRouter = Router()

tasksRouter.use(authenticate)

tasksRouter.get('/',          getTasks)
tasksRouter.post('/',         createTask)
tasksRouter.patch('/:id',     updateTask)
tasksRouter.delete('/:id',    deleteTask)
tasksRouter.post('/reorder',  reorderTasks)