import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { authApi } from '../api/auth'
import { useTasks } from '../hooks/useTasks'
import { TaskCard } from '../components/tasks/TaskCard'
import { CreateTaskForm } from '../components/tasks/CreateTaskForm'
import { FilterBar } from '../components/tasks/FilterBar'
import { KanbanBoard } from '../components/tasks/KanbanBoard'

type View = 'list' | 'board'

export function DashboardPage() {
  const { user, logout } = useAuthStore()
  const navigate         = useNavigate()
  const [view, setView]  = useState<View>('list')

  const [filters, setFilters] = useState({
    status: '', priority: '', search: '',
  })

  const activeFilters = Object.fromEntries(
    Object.entries(filters).filter(([_, v]) => v !== '')
  )

  const { data: tasks = [], isLoading } = useTasks(
    Object.keys(activeFilters).length ? activeFilters : undefined
  )

  const handleLogout = async () => {
    await authApi.logout()
    logout()
    navigate('/login')
  }

  const counts = {
    todo:        tasks.filter((t) => t.status === 'todo').length,
    in_progress: tasks.filter((t) => t.status === 'in_progress').length,
    done:        tasks.filter((t) => t.status === 'done').length,
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">TaskFlow</h1>
            <p className="text-xs text-gray-400">Welcome back, {user?.name}</p>
          </div>

          {/* View toggle */}
          <div className="flex items-center gap-2">
            <div className="flex border border-gray-200 rounded-lg overflow-hidden text-sm">
              <button
                onClick={() => setView('list')}
                className={`px-3 py-1.5 transition-colors ${
                  view === 'list'
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-500 hover:bg-gray-50'
                }`}
              >
                List
              </button>
              <button
                onClick={() => setView('board')}
                className={`px-3 py-1.5 transition-colors ${
                  view === 'board'
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-500 hover:bg-gray-50'
                }`}
              >
                Board
              </button>
            </div>

            <button
              onClick={handleLogout}
              className="text-sm text-gray-500 hover:text-gray-700 border border-gray-200 rounded-lg px-3 py-1.5 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className={`mx-auto px-6 py-8 ${view === 'board' ? 'max-w-6xl' : 'max-w-3xl'}`}>
        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'To do',       count: counts.todo,        color: 'text-gray-700'  },
            { label: 'In progress', count: counts.in_progress, color: 'text-amber-600' },
            { label: 'Done',        count: counts.done,        color: 'text-green-600' },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4">
              <p className="text-xs text-gray-400 mb-1">{s.label}</p>
              <p className={`text-2xl font-semibold ${s.color}`}>{s.count}</p>
            </div>
          ))}
        </div>

        {view === 'list' ? (
          <>
            <div className="mb-4">
              <FilterBar filters={filters} onChange={setFilters} />
            </div>
            <div className="space-y-2 mb-4">
              {isLoading ? (
                <div className="text-center py-12 text-sm text-gray-400">Loading...</div>
              ) : tasks.length === 0 ? (
                <div className="text-center py-12 text-sm text-gray-400">No tasks yet</div>
              ) : (
                tasks.map((task) => <TaskCard key={task._id} task={task} />)
              )}
            </div>
            <CreateTaskForm />
          </>
        ) : (
          <>
            <KanbanBoard />
            <div className="mt-6">
              <CreateTaskForm />
            </div>
          </>
        )}
      </main>
    </div>
  )
}