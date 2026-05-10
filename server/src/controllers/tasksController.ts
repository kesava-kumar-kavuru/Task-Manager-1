import { Response } from 'express'
import { Task } from '../models/Task'
import type { AuthRequest } from '../middleware/authenticate'

const STATUS_ORDER: Record<'todo' | 'in_progress' | 'done', number> = {
  todo: 0,
  in_progress: 1,
  done: 2,
}

function canMoveForward(from: 'todo' | 'in_progress' | 'done', to: 'todo' | 'in_progress' | 'done') {
  return STATUS_ORDER[to] >= STATUS_ORDER[from]
}

function getOwnerId(req: AuthRequest, res: Response) {
  const userId = req.userId
  if (!userId) {
    res.status(401).json({ message: 'Not authenticated' })
    return null
  }

  return userId
}

export async function getTasks(req: AuthRequest, res: Response) {
  const ownerId = getOwnerId(req, res)
  if (!ownerId) return

  const { status, priority, search } = req.query as Record<string, string>

  const filter: Record<string, unknown> = { owner: ownerId }
  if (status)   filter.status   = status
  if (priority) filter.priority = priority
  if (search)   filter.title    = { $regex: search, $options: 'i' }

  const tasks = await Task.find(filter).sort({ order: 1, createdAt: -1 })
  res.json(tasks)
}

export async function createTask(req: AuthRequest, res: Response) {
  const ownerId = getOwnerId(req, res)
  if (!ownerId) return

  const count = await Task.countDocuments({ owner: ownerId })
  const task  = await Task.create({ ...req.body, owner: ownerId, order: count })
  res.status(201).json(task)
}

export async function updateTask(req: AuthRequest, res: Response) {
  const ownerId = getOwnerId(req, res)
  if (!ownerId) return

  const task = await Task.findOne({ _id: req.params.id, owner: ownerId })
  if (!task) return res.status(404).json({ message: 'Task not found' })

  if (typeof req.body.status === 'string' && req.body.status !== task.status) {
    const nextStatus = req.body.status as 'todo' | 'in_progress' | 'done'
    if (!canMoveForward(task.status, nextStatus)) {
      return res.status(400).json({ message: 'Task status can only move forward' })
    }
  }

  Object.assign(task, req.body)

  if (req.body.status === 'done' && !task.completedAt) {
    task.completedAt = new Date()
  }

  await task.save()

  res.json(task)
}

export async function deleteTask(req: AuthRequest, res: Response) {
  const ownerId = getOwnerId(req, res)
  if (!ownerId) return

  const task = await Task.findOneAndDelete({ _id: req.params.id, owner: ownerId })
  if (!task) return res.status(404).json({ message: 'Task not found' })
  res.json({ message: 'Task deleted' })
}

export async function reorderTasks(req: AuthRequest, res: Response) {
  const ownerId = getOwnerId(req, res)
  if (!ownerId) return

  const { ids } = req.body as { ids: string[] }
  await Promise.all(
    ids.map((id, order) =>
      Task.updateOne({ _id: id, owner: ownerId }, { order })
    )
  )
  res.json({ message: 'Reordered' })
}