import { Schema, model, Document, Types } from 'mongoose'

export type TaskStatus   = 'todo' | 'in_progress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface ISubtask {
  _id?: string
  title: string
  completed: boolean
  aiGenerated: boolean
}

export interface ITask extends Document {
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  dueDate?: Date
  labels: string[]
  subtasks: ISubtask[]
  order: number
  project?: Types.ObjectId
  owner: Types.ObjectId
  assignees: Types.ObjectId[]
  completedAt?: Date
  pomodoroCount: number
  createdAt: Date
  updatedAt: Date
}

const subtaskSchema = new Schema<ISubtask>({
  title:       { type: String, required: true },
  completed:   { type: Boolean, default: false },
  aiGenerated: { type: Boolean, default: false },
})

const taskSchema = new Schema<ITask>({
  title:         { type: String, required: true, trim: true, maxlength: 500 },
  description:   { type: String, maxlength: 5000 },
  status:        { type: String, enum: ['todo', 'in_progress', 'done'], default: 'todo' },
  priority:      { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  dueDate:       { type: Date },
  labels:        [{ type: String, trim: true }],
  subtasks:      [subtaskSchema],
  order:         { type: Number, default: 0 },
  project:       { type: Schema.Types.ObjectId, ref: 'Project' },
  owner:         { type: Schema.Types.ObjectId, ref: 'User', required: true },
  assignees:     [{ type: Schema.Types.ObjectId, ref: 'User' }],
  completedAt:   { type: Date },
  pomodoroCount: { type: Number, default: 0 },
}, { timestamps: true })

taskSchema.index({ owner: 1, status: 1 })
taskSchema.index({ owner: 1, dueDate: 1 })
taskSchema.index({ owner: 1, order: 1 })

export const Task = model<ITask>('Task', taskSchema)