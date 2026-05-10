import { apiClient } from './client'

export interface Task {
  _id: string
  title: string
  description?: string
  status: 'todo' | 'in_progress' | 'done'
  priority: 'low' | 'medium' | 'high'
  dueDate?: string
  labels: string[]
  subtasks: { _id: string; title: string; completed: boolean }[]
  order: number
  createdAt: string
}

export interface CreateTaskDto {
  title: string
  description?: string
  status?: Task['status']
  priority?: Task['priority']
  dueDate?: string
}

export const tasksApi = {
  getAll: (params?: Record<string, string>) =>
    apiClient.get<Task[]>('/tasks', { params }),

  create: (data: CreateTaskDto) =>
    apiClient.post<Task>('/tasks', data),

  update: (id: string, data: Partial<CreateTaskDto>) =>
    apiClient.patch<Task>(`/tasks/${id}`, data),

  remove: (id: string) =>
    apiClient.delete(`/tasks/${id}`),
}

export const aiApi = {
  generateSubtasks: (title: string, description?: string) =>
    apiClient.post<{ subtasks: string[] }>('/ai/subtasks', { title, description }),
}