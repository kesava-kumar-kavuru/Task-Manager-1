import { useState } from 'react'
import { useUpdateTask, useDeleteTask } from '../../hooks/useTasks'
import type { Task } from '../../api/tasks'

const priorityStyles = {
  low:    'bg-gray-100 text-gray-600',
  medium: 'bg-amber-100 text-amber-700',
  high:   'bg-red-100 text-red-600',
}

const statusOptions: Task['status'][] = ['todo', 'in_progress', 'done']
const statusLabels = {
  todo:        'To do',
  in_progress: 'In progress',
  done:        'Done',
}

interface Props {
  task: Task
}

export function TaskCard({ task }: Props) {
  const [showActions, setShowActions] = useState(false)
  const updateTask = useUpdateTask()
  const deleteTask = useDeleteTask()

  const handleStatusChange = (status: Task['status']) => {
    updateTask.mutate({ id: task._id, data: { status } })
  }

  const handleDelete = () => {
    if (confirm('Delete this task?')) {
      deleteTask.mutate(task._id)
    }
  }

  return (
    <div
      className="bg-white border border-gray-200 rounded-xl p-4 hover:border-gray-300 transition-colors group"
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <div className="flex items-start gap-3">

        {/* Completion checkbox */}
        <button
          onClick={() => handleStatusChange(task.status === 'done' ? 'todo' : 'done')}
          className={`mt-0.5 w-4 h-4 rounded-full border-2 flex-shrink-0 transition-colors ${
            task.status === 'done'
              ? 'bg-indigo-600 border-indigo-600'
              : 'border-gray-300 hover:border-indigo-400'
          }`}
        />

        <div className="flex-1 min-w-0">
          {/* Title */}
          <p className={`text-sm text-gray-900 ${task.status === 'done' ? 'line-through text-gray-400' : ''}`}>
            {task.title}
          </p>

          {/* Meta row */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityStyles[task.priority]}`}>
              {task.priority}
            </span>

            <select
              value={task.status}
              onChange={(e) => handleStatusChange(e.target.value as Task['status'])}
              onClick={(e) => e.stopPropagation()}
              className="text-xs border border-gray-200 rounded-lg px-2 py-0.5 text-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {statusOptions.map((s) => (
                <option key={s} value={s}>{statusLabels[s]}</option>
              ))}
            </select>

            {task.dueDate && (
              <span className="text-xs text-gray-400">
                Due {new Date(task.dueDate).toLocaleDateString()}
              </span>
            )}
          </div>

          {/* Subtasks progress */}
          {task.subtasks.length > 0 && (
            <div className="mt-2">
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-gray-100 rounded-full h-1">
                  <div
                    className="bg-indigo-500 h-1 rounded-full transition-all"
                    style={{
                      width: `${(task.subtasks.filter((s) => s.completed).length / task.subtasks.length) * 100}%`
                    }}
                  />
                </div>
                <span className="text-xs text-gray-400">
                  {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Delete button */}
        {showActions && (
          <button
            onClick={handleDelete}
            className="text-gray-300 hover:text-red-500 transition-colors text-lg leading-none flex-shrink-0"
          >
            ×
          </button>
        )}
      </div>
    </div>
  )
}