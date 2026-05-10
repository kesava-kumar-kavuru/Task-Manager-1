import { Router } from 'express'
import { authenticate } from '../middleware/authenticate'
import { generateSubtasks } from '../controllers/aiController'
import { aiLimiter } from '../middleware/rateLimiter'

export const aiRouter = Router()

type ModelsResponse = {
  models?: Array<{ name: string }>
}

function isModelsResponse(value: unknown): value is ModelsResponse {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const candidate = value as { models?: unknown }
  if (candidate.models === undefined) {
    return true
  }

  return (
    Array.isArray(candidate.models) &&
    candidate.models.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        'name' in item &&
        typeof (item as { name: unknown }).name === 'string'
    )
  )
}

aiRouter.use(authenticate)

aiRouter.post('/subtasks', aiLimiter, generateSubtasks)

aiRouter.get('/models', async (_req, res) => {
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`
    )
    const data: unknown = await response.json()

    if (!isModelsResponse(data)) {
      res.status(502).json({ error: 'Unexpected response from Gemini models API' })
      return
    }

    const names = data.models?.map((m) => m.name) ?? []
    res.json(names)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    res.status(500).json({ error: message })
  }
})