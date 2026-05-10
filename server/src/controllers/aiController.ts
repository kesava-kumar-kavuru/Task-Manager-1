import { Response } from 'express'
import { GoogleGenerativeAI } from '@google/generative-ai'
import type { AuthRequest } from '../middleware/authenticate'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

const AI_MAX_RETRIES = 2
const AI_INITIAL_BACKOFF_MS = 1000

type GeminiLikeError = {
  status?: number
  code?: number
  message?: string
}

function isRetryableAiError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false
  }

  const err = error as GeminiLikeError
  const message = (err.message || '').toLowerCase()
  const statusCode = err.status ?? err.code

  return (
    statusCode === 429 ||
    statusCode === 503 ||
    message.includes('429') ||
    message.includes('too many requests') ||
    message.includes('rate limit') ||
    message.includes('overloaded')
  )
}

function isQuotaExhaustedError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false
  }

  const err = error as GeminiLikeError
  const message = (err.message || '').toLowerCase()

  return (
    message.includes('resource has been exhausted') ||
    message.includes('quota') ||
    message.includes('daily limit') ||
    message.includes('billing') ||
    message.includes('insufficient_quota')
  )
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function parseSubtasksFromRaw(raw: string): string[] {
  const cleaned = raw
    .replace(/^```json\n?/, '')
    .replace(/^```\n?/, '')
    .replace(/\n?```$/, '')
    .trim()

  const tryParseArray = (value: string): string[] | null => {
    try {
      const parsed: unknown = JSON.parse(value)
      if (Array.isArray(parsed) && parsed.every((item) => typeof item === 'string')) {
        return parsed
      }
      return null
    } catch {
      return null
    }
  }

  const direct = tryParseArray(cleaned)
  if (direct) {
    return direct
  }

  const bracketMatch = cleaned.match(/\[[\s\S]*\]/)
  if (bracketMatch) {
    const fromBracket = tryParseArray(bracketMatch[0])
    if (fromBracket) {
      return fromBracket
    }
  }

  const fallback = cleaned
    .split('\n')
    .map((line) => line.replace(/^[-*\d.)\s]+/, '').trim())
    .filter(Boolean)

  if (fallback.length > 0) {
    return fallback.slice(0, 5)
  }

  throw new Error('Could not parse subtasks from AI response')
}

export async function generateSubtasks(req: AuthRequest, res: Response) {
  const { title, description } = req.body

  if (!title) {
    return res.status(400).json({ message: 'Task title is required' })
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' })

    const prompt = `You are a productivity assistant. Break down this task into 3-5 clear, actionable subtasks.

Task title: ${title}
${description ? `Task description: ${description}` : ''}

Respond with ONLY a JSON array of strings, no explanation, no markdown, no code blocks. Example:
["Research competitors", "Create wireframes", "Write copy"]`

    let raw = ''
    for (let attempt = 0; attempt <= AI_MAX_RETRIES; attempt++) {
      try {
        const result = await model.generateContent(prompt)
        raw = result.response.text().trim()
        break
      } catch (err: unknown) {
        if (isQuotaExhaustedError(err)) {
          throw err
        }

        const isRetryable = isRetryableAiError(err)
        const isFinalAttempt = attempt === AI_MAX_RETRIES

        if (!isRetryable || isFinalAttempt) {
          throw err
        }

        const backoffMs = AI_INITIAL_BACKOFF_MS * Math.pow(2, attempt)
        console.warn(
          `Gemini temporarily rate-limited or overloaded. Retrying in ${backoffMs}ms (attempt ${attempt + 1}/${AI_MAX_RETRIES}).`
        )
        await wait(backoffMs)
      }
    }

    console.log('Gemini raw response:', raw)   // ← shows exactly what Gemini returned

    const subtasks = parseSubtasksFromRaw(raw)

    if (!Array.isArray(subtasks)) {
      throw new Error('Response was not an array')
    }

    res.json({ subtasks })
  } catch (err: unknown) {
    const errorMessage =
      typeof err === 'object' && err !== null && 'message' in err
        ? String((err as { message: unknown }).message)
        : 'Unknown error'

    const retryable = isRetryableAiError(err)
    const quotaExhausted = isQuotaExhaustedError(err)
    console.error('AI generation failed — full error:', errorMessage)

    if (quotaExhausted) {
      res.status(429).json({
        message: 'AI quota exceeded for the current API key. Please check Gemini quota/billing or retry after reset.',
        detail: errorMessage,
      })
      return
    }

    if (retryable) {
      res.status(429).json({
        message: 'AI service is busy. Please retry in a few seconds.',
        detail: errorMessage,
      })
      return
    }

    res.status(500).json({
      message: 'AI generation failed',
      detail: errorMessage,
    })
  }
}