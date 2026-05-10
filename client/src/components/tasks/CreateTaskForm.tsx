import { useState } from 'react'
import { isAxiosError } from 'axios'
import { useCreateTask } from '../../hooks/useTasks'
import { aiApi } from '../../api/tasks'

interface Subtask {
  title: string
  accepted: boolean
}

export function CreateTaskForm() {
  const [open, setOpen]             = useState(false)
  const [title, setTitle]           = useState('')
  const [description, setDesc]      = useState('')
  const [priority, setPriority]     = useState<'low' | 'medium' | 'high'>('medium')
  const [subtasks, setSubtasks]     = useState<Subtask[]>([])
  const [aiLoading, setAiLoading]   = useState(false)
  const [aiError, setAiError]       = useState('')

  const createTask = useCreateTask()

  const handleGenerate = async () => {
    if (!title.trim()) return
    setAiLoading(true)
    setAiError('')
    setSubtasks([])

    try {
      const res = await aiApi.generateSubtasks(title, description)
      setSubtasks(res.data.subtasks.map((t) => ({ title: t, accepted: true })))
    } catch (error: unknown) {
      if (isAxiosError<{ message?: string }>(error)) {
        const status = error.response?.status
        const serverMessage = error.response?.data?.message

        if (status === 429) {
          setAiError(serverMessage || 'AI service is busy. Please retry in a few seconds.')
        } else {
          setAiError(serverMessage || 'AI generation failed — check your API key')
        }
      } else {
        setAiError('AI generation failed — check your API key')
      }
    } finally {
      setAiLoading(false)
    }
  }

  const toggleSubtask = (i: number) => {
    setSubtasks((prev) =>
      prev.map((s, idx) => idx === i ? { ...s, accepted: !s.accepted } : s)
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    const accepted = subtasks
      .filter((s) => s.accepted)
      .map((s) => ({ title: s.title, completed: false, aiGenerated: true }))

    await createTask.mutateAsync({
      title,
      description: description || undefined,
      priority,
      subtasks: accepted as any,
    })

    // Reset
    setTitle('')
    setDesc('')
    setPriority('medium')
    setSubtasks([])
    setOpen(false)
  }

  const handleClose = () => {
    setOpen(false)
    setTitle('')
    setDesc('')
    setPriority('medium')
    setSubtasks([])
    setAiError('')
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full py-3 border-2 border-dashed border-gray-200 rounded-xl text-sm text-gray-400 hover:border-indigo-300 hover:text-indigo-500 transition-colors"
      >
        + Add a task
      </button>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-gray-200 rounded-xl p-4 space-y-3 shadow-sm"
    >
      {/* Title */}
      <input
        autoFocus
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Task title..."
        className="w-full text-sm text-gray-900 placeholder-gray-400 border-none outline-none font-medium"
      />

      {/* Description */}
      <textarea
        value={description}
        onChange={(e) => setDesc(e.target.value)}
        placeholder="Add a description (optional — helps AI generate better subtasks)"
        rows={2}
        className="w-full text-sm text-gray-600 placeholder-gray-400 border-none outline-none resize-none"
      />

      {/* AI generate button */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={!title.trim() || aiLoading}
          className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-lg transition-colors disabled:opacity-50"
        >
          {aiLoading ? (
            <>
              <span className="animate-spin">⟳</span>
              Generating...
            </>
          ) : (
            <>
              ✦ Generate subtasks with AI
            </>
          )}
        </button>

        {subtasks.length > 0 && (
          <span className="text-xs text-gray-400">
            {subtasks.filter((s) => s.accepted).length} of {subtasks.length} selected
          </span>
        )}
      </div>

      {/* AI error */}
      {aiError && (
        <p className="text-xs text-red-500">{aiError}</p>
      )}

      {/* Subtask suggestions */}
      {subtasks.length > 0 && (
        <div className="bg-purple-50 border border-purple-100 rounded-lg p-3 space-y-2">
          <p className="text-xs font-medium text-purple-700 mb-2">
            AI suggested subtasks — click to toggle:
          </p>
          {subtasks.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => toggleSubtask(i)}
              className={`w-full text-left flex items-center gap-2 text-xs px-2 py-1.5 rounded-lg transition-colors ${
                s.accepted
                  ? 'bg-white border border-purple-200 text-gray-700'
                  : 'bg-transparent text-gray-400 line-through'
              }`}
            >
              <span className={`w-3.5 h-3.5 rounded-full border flex-shrink-0 flex items-center justify-center text-white text-xs ${
                s.accepted ? 'bg-purple-600 border-purple-600' : 'border-gray-300'
              }`}>
                {s.accepted && '✓'}
              </span>
              {s.title}
            </button>
          ))}
        </div>
      )}

      {/* Bottom bar */}
      <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as any)}
          className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 text-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="low">Low priority</option>
          <option value="medium">Medium priority</option>
          <option value="high">High priority</option>
        </select>

        <div className="flex gap-2 ml-auto">
          <button
            type="button"
            onClick={handleClose}
            className="px-3 py-1.5 text-xs text-gray-500 hover:text-gray-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!title.trim() || createTask.isPending}
            className="px-3 py-1.5 text-xs bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
          >
            {createTask.isPending ? 'Adding...' : 'Add task'}
          </button>
        </div>
      </div>
    </form>
  )
}