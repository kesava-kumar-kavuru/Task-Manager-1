import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useDeleteTask } from '../../hooks/useTasks'
import type { Task } from '../../api/tasks'
import { useState } from 'react'

const priorityStyles = {
  low:    'bg-gray-100 text-gray-500',
  medium: 'bg-amber-100 text-amber-700',
  high:   'bg-red-100 text-red-600',
}

interface Props {
  task: Task
}

export function KanbanCard({ task }: Props) {
  const [showDelete, setShowDelete] = useState(false)
  const deleteTask = useDeleteTask()

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task._id })

  const style = {
    transform:  CSS.Transform.toString(transform),
    transition,
    opacity:    isDragging ? 0.4 : 1,
    cursor:     isDragging ? 'grabbing' : 'grab',
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onMouseEnter={() => setShowDelete(true)}
      onMouseLeave={() => setShowDelete(false)}
      className="bg-white rounded-lg border border-gray-200 p-3 shadow-sm hover:shadow-md hover:border-gray-300 transition-all group"
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`text-sm text-gray-800 flex-1 ${task.status === 'done' ? 'line-through text-gray-400' : ''}`}>
          {task.title}
        </p>

        {showDelete && (
          <button
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              if (confirm('Delete this task?')) deleteTask.mutate(task._id)
            }}
            className="text-gray-300 hover:text-red-500 transition-colors text-lg leading-none flex-shrink-0"
          >
            ×
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 mt-2 flex-wrap">
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityStyles[task.priority]}`}>
          {task.priority}
        </span>

        {task.dueDate && (
          <span className="text-xs text-gray-400">
            {new Date(task.dueDate).toLocaleDateString()}
          </span>
        )}

        {task.subtasks.length > 0 && (
          <span className="text-xs text-gray-400 ml-auto">
            {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length} subtasks
          </span>
        )}
      </div>

      {task.subtasks.length > 0 && (
        <div className="mt-2 bg-gray-100 rounded-full h-1">
          <div
            className="bg-indigo-500 h-1 rounded-full transition-all"
            style={{
              width: `${(task.subtasks.filter((s) => s.completed).length / task.subtasks.length) * 100}%`
            }}
          />
        </div>
      )}
    </div>
  )
}