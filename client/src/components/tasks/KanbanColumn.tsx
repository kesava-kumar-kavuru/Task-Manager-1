import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { Task } from '../../api/tasks'
import { KanbanCard } from './KanbanCard'

interface Props {
  id:    Task['status']
  title: string
  tasks: Task[]
  color: string
}

export function KanbanColumn({ id, title, tasks, color }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id })

  return (
    <div className="flex-1 min-w-0">
      {/* Column header */}
      <div className="flex items-center gap-2 mb-3">
        <div className={`w-2 h-2 rounded-full ${color}`} />
        <h3 className="text-sm font-medium text-gray-700">{title}</h3>
        <span className="ml-auto text-xs text-gray-400 bg-gray-100 rounded-full px-2 py-0.5">
          {tasks.length}
        </span>
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={`min-h-32 rounded-xl p-2 transition-colors space-y-2 ${
          isOver ? 'bg-indigo-50 border-2 border-dashed border-indigo-300' : 'bg-gray-100'
        }`}
      >
        <SortableContext
          items={tasks.map((t) => t._id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.map((task) => (
            <KanbanCard key={task._id} task={task} />
          ))}
        </SortableContext>

        {tasks.length === 0 && (
          <p className="text-xs text-gray-400 text-center py-6">
            Drop tasks here
          </p>
        )}
      </div>
    </div>
  )
}