import { useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from '@dnd-kit/core'
import type { DragEndEvent, DragOverEvent, DragStartEvent } from '@dnd-kit/core'
import { useTasks, useUpdateTask } from '../../hooks/useTasks'
import { KanbanColumn } from './KanbanColumn'
import { KanbanCard } from './KanbanCard'
import type { Task } from '../../api/tasks'
import toast from 'react-hot-toast'

const COLUMNS: { id: Task['status']; title: string; color: string }[] = [
  { id: 'todo',        title: 'To do',       color: 'bg-gray-400'   },
  { id: 'in_progress', title: 'In progress', color: 'bg-amber-400'  },
  { id: 'done',        title: 'Done',        color: 'bg-green-500'  },
]

const STATUS_ORDER: Record<Task['status'], number> = {
  todo: 0,
  in_progress: 1,
  done: 2,
}

function canMoveForward(from: Task['status'], to: Task['status']) {
  return STATUS_ORDER[to] >= STATUS_ORDER[from]
}

export function KanbanBoard() {
  const { data: tasks = [], isLoading } = useTasks()
  const updateTask = useUpdateTask()

  const [activeTask, setActiveTask] = useState<Task | null>(null)
  const [localTasks, setLocalTasks] = useState<Task[] | null>(null)

  const displayTasks = localTasks ?? tasks

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    })
  )

  const getColumn = (taskId: string) =>
    displayTasks.find((t) => t._id === taskId)?.status

  const handleDragStart = (event: DragStartEvent) => {
    const task = displayTasks.find((t) => t._id === event.active.id)
    setActiveTask(task ?? null)
    setLocalTasks([...displayTasks])
  }

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event
    if (!over || !localTasks) return

    const activeId = active.id as string
    const overId   = over.id   as string

    const activeColumn = getColumn(activeId)
    const overColumn   = COLUMNS.find((c) => c.id === overId)?.id
      ?? getColumn(overId)

    if (!activeColumn || !overColumn || activeColumn === overColumn) return
    if (!canMoveForward(activeColumn, overColumn)) return

    setLocalTasks((prev) => {
      if (!prev) return prev
      return prev.map((t) =>
        t._id === activeId ? { ...t, status: overColumn } : t
      )
    })
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveTask(null)

    if (!over || !localTasks) {
      setLocalTasks(null)
      return
    }

    const activeId = active.id as string
    const overId   = over.id   as string

    const task        = localTasks.find((t) => t._id === activeId)
    const originalTask = tasks.find((t) => t._id === activeId)
    const overColumn  = COLUMNS.find((c) => c.id === overId)?.id
      ?? localTasks.find((t) => t._id === overId)?.status

    if (!task || !originalTask || !overColumn) {
      setLocalTasks(null)
      return
    }

    if (!canMoveForward(originalTask.status, overColumn)) {
      toast.error('Task status can only move forward')
      setLocalTasks(null)
      return
    }

    // Persist status change to server
    if (originalTask.status !== overColumn) {
      updateTask.mutate({ id: activeId, data: { status: overColumn } })
    }

    setLocalTasks(null)
  }

  if (isLoading) {
    return (
      <div className="text-center py-12 text-sm text-gray-400">
        Loading board...
      </div>
    )
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 h-full">
        {COLUMNS.map((col) => (
          <KanbanColumn
            key={col.id}
            id={col.id}
            title={col.title}
            color={col.color}
            tasks={displayTasks.filter((t) => t.status === col.id)}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask && <KanbanCard task={activeTask} />}
      </DragOverlay>
    </DndContext>
  )
}